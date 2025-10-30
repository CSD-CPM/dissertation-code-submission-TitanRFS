import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Transaction, TransactionType } from '../entities/transaction.entity';
import { Account } from '../entities/account.entity';
import { Category } from '../entities/category.entity';
import { CreateTransactionRequest, UpdateTransactionRequest, TransactionQuery, PaginatedResponse } from '../schemas/financial.schemas';
import { PaginationQuery } from '../schemas/common.schemas';
import { AccountService } from './account.service';

@Injectable()
export class TransactionService {
    constructor(
        @InjectRepository(Transaction)
        private readonly transactionRepository: Repository<Transaction>,
        @InjectRepository(Account)
        private readonly accountRepository: Repository<Account>,
        @InjectRepository(Category)
        private readonly categoryRepository: Repository<Category>,
        private readonly accountService: AccountService,
    ) { }

    async createTransaction(
        createTransactionDto: CreateTransactionRequest,
        tenantId: string,
    ): Promise<Transaction> {
        // Validate account exists
        const account = await this.accountRepository.findOne({
            where: { id: createTransactionDto.accountId, tenantId },
        });

        if (!account) {
            throw new BadRequestException('Account not found');
        }

        // Validate category if provided
        if (createTransactionDto.categoryId) {
            const category = await this.categoryRepository.findOne({
                where: { id: createTransactionDto.categoryId, tenantId },
            });

            if (!category) {
                throw new BadRequestException('Category not found');
            }

            // Validate category type matches transaction type
            if (
                (createTransactionDto.type === TransactionType.INCOME && category.type !== 'INCOME') ||
                (createTransactionDto.type === TransactionType.EXPENSE && category.type !== 'EXPENSE')
            ) {
                throw new BadRequestException('Category type does not match transaction type');
            }
        }

        // Validate account balance for expense transactions
        if (createTransactionDto.type === TransactionType.EXPENSE) {
            if (createTransactionDto.amount > account.balance) {
                throw new BadRequestException(
                    `Insufficient balance. Available: $${account.balance.toLocaleString()}, Required: $${createTransactionDto.amount.toLocaleString()}`
                );
            }
        }

        // Create transaction
        const transaction = this.transactionRepository.create({
            ...createTransactionDto,
            tenantId,
        } as any);

        const savedTransaction = await this.transactionRepository.save(transaction) as unknown as Transaction;

        // Update account balance
        const balanceChange = createTransactionDto.type === TransactionType.INCOME
            ? createTransactionDto.amount
            : -createTransactionDto.amount;

        await this.accountService.updateAccountBalance(
            createTransactionDto.accountId,
            balanceChange,
            tenantId,
        );

        return savedTransaction;
    }

    async findAllTransactions(
        tenantId: string,
        query: TransactionQuery,
        pagination: PaginationQuery,
    ): Promise<PaginatedResponse<Transaction>> {
        const queryBuilder = this.transactionRepository
            .createQueryBuilder('transaction')
            .leftJoinAndSelect('transaction.account', 'account')
            .leftJoinAndSelect('transaction.category', 'category')
            .where('transaction.tenantId = :tenantId', { tenantId });

        // Apply filters
        if (query.accountId) {
            queryBuilder.andWhere('transaction.accountId = :accountId', { accountId: query.accountId });
        }

        if (query.categoryId) {
            queryBuilder.andWhere('transaction.categoryId = :categoryId', { categoryId: query.categoryId });
        }

        if (query.type) {
            queryBuilder.andWhere('transaction.type = :type', { type: query.type });
        }

        if (query.status) {
            queryBuilder.andWhere('transaction.status = :status', { status: query.status });
        }

        if (query.startDate) {
            queryBuilder.andWhere('transaction.date >= :startDate', { startDate: query.startDate });
        }

        if (query.endDate) {
            queryBuilder.andWhere('transaction.date <= :endDate', { endDate: query.endDate });
        }

        if (query.referenceType) {
            queryBuilder.andWhere('transaction.referenceType = :referenceType', {
                referenceType: query.referenceType
            });
        }

        if (query.referenceId) {
            queryBuilder.andWhere('transaction.referenceId = :referenceId', {
                referenceId: query.referenceId
            });
        }

        // Get total count
        const total = await queryBuilder.getCount();

        // Get paginated results
        const data = await queryBuilder
            .orderBy('transaction.date', 'DESC')
            .addOrderBy('transaction.createdAt', 'DESC')
            .skip(pagination.offset)
            .take(pagination.limit)
            .getMany();

        return {
            data,
            total,
            limit: pagination.limit,
            offset: pagination.offset,
            hasMore: pagination.offset + pagination.limit < total,
        };
    }

    async findTransactionById(id: string, tenantId: string): Promise<Transaction> {
        const transaction = await this.transactionRepository.findOne({
            where: { id, tenantId },
            relations: ['account', 'category'],
        });

        if (!transaction) {
            throw new NotFoundException(`Transaction with ID ${id} not found`);
        }

        return transaction;
    }

    async updateTransaction(
        id: string,
        updateTransactionDto: UpdateTransactionRequest,
        tenantId: string,
    ): Promise<Transaction> {
        const transaction = await this.findTransactionById(id, tenantId);
        const originalAmount = Number(transaction.amount);
        const originalType = transaction.type;

        // Validate category if being updated
        if (updateTransactionDto.categoryId) {
            const category = await this.categoryRepository.findOne({
                where: { id: updateTransactionDto.categoryId, tenantId },
            });

            if (!category) {
                throw new BadRequestException('Category not found');
            }

            const transactionType = updateTransactionDto.type || transaction.type;
            if (
                (transactionType === TransactionType.INCOME && category.type !== 'INCOME') ||
                (transactionType === TransactionType.EXPENSE && category.type !== 'EXPENSE')
            ) {
                throw new BadRequestException('Category type does not match transaction type');
            }
        }

        // Calculate balance adjustment
        let balanceAdjustment = 0;

        if (updateTransactionDto.amount !== undefined || updateTransactionDto.type !== undefined) {
            const newAmount = updateTransactionDto.amount || originalAmount;
            const newType = updateTransactionDto.type || originalType;

            // Reverse original transaction effect
            const originalBalanceChange = originalType === TransactionType.INCOME
                ? originalAmount
                : -originalAmount;

            // Apply new transaction effect
            const newBalanceChange = newType === TransactionType.INCOME
                ? newAmount
                : -newAmount;

            balanceAdjustment = newBalanceChange - originalBalanceChange;
        }

        // Update transaction
        Object.assign(transaction, updateTransactionDto);
        const savedTransaction = await this.transactionRepository.save(transaction);

        // Update account balance if needed
        if (balanceAdjustment !== 0) {
            await this.accountService.updateAccountBalance(
                transaction.accountId,
                balanceAdjustment,
                tenantId,
            );
        }

        return savedTransaction;
    }

    async deleteTransaction(id: string, tenantId: string): Promise<void> {
        const transaction = await this.findTransactionById(id, tenantId);

        // Reverse the transaction's effect on account balance
        const balanceChange = transaction.type === TransactionType.INCOME
            ? -Number(transaction.amount)
            : Number(transaction.amount);

        await this.accountService.updateAccountBalance(
            transaction.accountId,
            balanceChange,
            tenantId,
        );

        await this.transactionRepository.remove(transaction);
    }

    async getTransactionsByReference(
        referenceType: string,
        referenceId: string,
        tenantId: string,
    ): Promise<Transaction[]> {
        return this.transactionRepository.find({
            where: { referenceType, referenceId, tenantId },
            relations: ['account', 'category'],
            order: { createdAt: 'DESC' },
        });
    }
}