import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Account } from '../entities/account.entity';
import { Transaction } from '../entities/transaction.entity';
import { CreateAccountRequest, UpdateAccountRequest, AccountQuery, PaginatedResponse } from '../schemas/financial.schemas';
import { PaginationQuery } from '../schemas/common.schemas';

@Injectable()
export class AccountService {
    constructor(
        @InjectRepository(Account)
        private readonly accountRepository: Repository<Account>,
        @InjectRepository(Transaction)
        private readonly transactionRepository: Repository<Transaction>,
    ) { }

    async createAccount(
        createAccountDto: CreateAccountRequest,
        tenantId: string,
    ): Promise<Account> {
        // Extract initial balance from metadata if provided
        const initialBalance = createAccountDto.metadata?.initialBalance || 0;
        
        const account = this.accountRepository.create({
            ...createAccountDto,
            tenantId,
            balance: initialBalance,
        } as any);

        return await this.accountRepository.save(account) as unknown as Account;
    }

    async findAllAccounts(
        tenantId: string,
        query: AccountQuery,
        pagination: PaginationQuery,
    ): Promise<PaginatedResponse<Account>> {
        const queryBuilder = this.accountRepository
            .createQueryBuilder('account')
            .where('account.tenantId = :tenantId', { tenantId });

        // Apply filters
        if (query.type) {
            queryBuilder.andWhere('account.type = :type', { type: query.type });
        }

        if (query.isActive !== undefined) {
            queryBuilder.andWhere('account.isActive = :isActive', { isActive: query.isActive });
        }

        // Get total count
        const total = await queryBuilder.getCount();

        // Get paginated results
        const data = await queryBuilder
            .orderBy('account.name', 'ASC')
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

    async findAccountById(id: string, tenantId: string): Promise<Account> {
        const account = await this.accountRepository.findOne({
            where: { id, tenantId },
            relations: ['transactions'],
        });

        if (!account) {
            throw new NotFoundException(`Account with ID ${id} not found`);
        }

        return account;
    }

    async updateAccount(
        id: string,
        updateAccountDto: UpdateAccountRequest,
        tenantId: string,
    ): Promise<Account> {
        const account = await this.findAccountById(id, tenantId);

        Object.assign(account, updateAccountDto);

        return this.accountRepository.save(account);
    }

    async deleteAccount(id: string, tenantId: string): Promise<void> {
        const account = await this.findAccountById(id, tenantId);

        // Check if account has transactions
        const transactionCount = await this.transactionRepository
            .createQueryBuilder('transaction')
            .where('transaction.accountId = :accountId', { accountId: id })
            .andWhere('transaction.tenantId = :tenantId', { tenantId })
            .getCount();

        if (transactionCount > 0) {
            throw new BadRequestException('Cannot delete account with existing transactions');
        }

        await this.accountRepository.remove(account);
    }

    async updateAccountBalance(
        accountId: string,
        amount: number,
        tenantId: string,
    ): Promise<Account> {
        const account = await this.findAccountById(accountId, tenantId);

        account.balance = Number(account.balance) + amount;

        return this.accountRepository.save(account);
    }

    async getAccountBalance(accountId: string, tenantId: string): Promise<number> {
        const account = await this.findAccountById(accountId, tenantId);
        return Number(account.balance);
    }
}