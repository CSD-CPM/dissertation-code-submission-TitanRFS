import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Account } from '../entities/account.entity';
import { Transaction } from '../entities/transaction.entity';
import { Category } from '../entities/category.entity';

@Injectable()
export class ReportsService {
    constructor(
        @InjectRepository(Account)
        private accountRepository: Repository<Account>,
        @InjectRepository(Transaction)
        private transactionRepository: Repository<Transaction>,
        @InjectRepository(Category)
        private categoryRepository: Repository<Category>,
    ) {}

    async generateBalanceSheet(date: string) {
        const asOfDate = new Date(date);
        
        // Get all accounts with their balances as of the specified date
        const accounts = await this.accountRepository.find({
            where: { isActive: true }
        });

        // Calculate balances as of the specified date
        const balancePromises = accounts.map(async (account) => {
            const transactions = await this.transactionRepository
                .createQueryBuilder('transaction')
                .where('transaction.accountId = :accountId', { accountId: account.id })
                .andWhere('transaction.date <= :date', { date: asOfDate })
                .getMany();

            const balance = transactions.reduce((sum, transaction) => {
                return sum + (transaction.type === 'INCOME' ? transaction.amount : -transaction.amount);
            }, 0);

            return { ...account, calculatedBalance: balance };
        });

        const accountsWithBalances = await Promise.all(balancePromises);

        // Categorize accounts
        const assets = accountsWithBalances
            .filter(account => account.type === 'ASSET')
            .reduce((acc, account) => {
                acc[account.name] = account.calculatedBalance;
                return acc;
            }, {} as Record<string, number>);

        const liabilities = accountsWithBalances
            .filter(account => account.type === 'LIABILITY')
            .reduce((acc, account) => {
                acc[account.name] = account.calculatedBalance;
                return acc;
            }, {} as Record<string, number>);

        const equity = accountsWithBalances
            .filter(account => account.type === 'EQUITY')
            .reduce((acc, account) => {
                acc[account.name] = account.calculatedBalance;
                return acc;
            }, {} as Record<string, number>);

        const totalAssets = Object.values(assets).reduce((sum, balance) => sum + balance, 0);
        const totalLiabilities = Object.values(liabilities).reduce((sum, balance) => sum + balance, 0);
        const totalEquity = Object.values(equity).reduce((sum, balance) => sum + balance, 0);

        return {
            assets,
            liabilities,
            equity,
            totalAssets,
            totalLiabilities,
            totalEquity,
            generatedAt: new Date().toISOString(),
            asOfDate: date
        };
    }

    async generateIncomeStatement(startDate: string, endDate: string) {
        const start = new Date(startDate);
        const end = new Date(endDate);

        // Get all transactions in the date range
        const transactions = await this.transactionRepository
            .createQueryBuilder('transaction')
            .leftJoinAndSelect('transaction.category', 'category')
            .where('transaction.date >= :startDate', { startDate: start })
            .andWhere('transaction.date <= :endDate', { endDate: end })
            .getMany();

        // Categorize revenue and expenses
        const revenue: Record<string, number> = {};
        const expenses: Record<string, number> = {};

        for (const transaction of transactions) {
            const categoryName = transaction.category?.name || 'Uncategorized';
            
            if (transaction.type === 'INCOME') {
                revenue[categoryName] = (revenue[categoryName] || 0) + transaction.amount;
            } else if (transaction.type === 'EXPENSE') {
                expenses[categoryName] = (expenses[categoryName] || 0) + transaction.amount;
            }
        }

        const totalRevenue = Object.values(revenue).reduce((sum, amount) => sum + amount, 0);
        const totalExpenses = Object.values(expenses).reduce((sum, amount) => sum + amount, 0);
        const netIncome = totalRevenue - totalExpenses;

        return {
            revenue,
            expenses,
            totalRevenue,
            totalExpenses,
            netIncome,
            period: { startDate, endDate },
            generatedAt: new Date().toISOString()
        };
    }

    async generateCashFlow(startDate: string, endDate: string) {
        const start = new Date(startDate);
        const end = new Date(endDate);

        // Get all transactions in the date range
        const transactions = await this.transactionRepository
            .createQueryBuilder('transaction')
            .leftJoinAndSelect('transaction.account', 'account')
            .where('transaction.date >= :startDate', { startDate: start })
            .andWhere('transaction.date <= :endDate', { endDate: end })
            .getMany();

        // Categorize cash flows
        const operating: Record<string, number> = {};
        const investing: Record<string, number> = {};
        const financing: Record<string, number> = {};

        for (const transaction of transactions) {
            const accountType = transaction.account?.type;
            const amount = transaction.type === 'INCOME' ? transaction.amount : -transaction.amount;
            
            // Simplified cash flow categorization
            if (['REVENUE', 'EXPENSE'].includes(accountType)) {
                operating[transaction.description] = (operating[transaction.description] || 0) + amount;
            } else if (accountType === 'ASSET') {
                investing[transaction.description] = (investing[transaction.description] || 0) + amount;
            } else {
                financing[transaction.description] = (financing[transaction.description] || 0) + amount;
            }
        }

        const operatingCashFlow = Object.values(operating).reduce((sum, amount) => sum + amount, 0);
        const investingCashFlow = Object.values(investing).reduce((sum, amount) => sum + amount, 0);
        const financingCashFlow = Object.values(financing).reduce((sum, amount) => sum + amount, 0);
        const netCashFlow = operatingCashFlow + investingCashFlow + financingCashFlow;

        return {
            operating,
            investing,
            financing,
            operatingCashFlow,
            investingCashFlow,
            financingCashFlow,
            netCashFlow,
            period: { startDate, endDate },
            generatedAt: new Date().toISOString()
        };
    }

    async generateExpensesByCategory(startDate: string, endDate: string) {
        const start = new Date(startDate);
        const end = new Date(endDate);

        // Get all expense transactions in the date range
        const transactions = await this.transactionRepository
            .createQueryBuilder('transaction')
            .leftJoinAndSelect('transaction.category', 'category')
            .where('transaction.date >= :startDate', { startDate: start })
            .andWhere('transaction.date <= :endDate', { endDate: end })
            .andWhere('transaction.type = :type', { type: 'EXPENSE' })
            .getMany();

        // Group by category
        const categoryExpenses: Record<string, { amount: number; transactions: number }> = {};

        for (const transaction of transactions) {
            const categoryName = transaction.category?.name || 'Uncategorized';
            
            if (!categoryExpenses[categoryName]) {
                categoryExpenses[categoryName] = { amount: 0, transactions: 0 };
            }
            
            categoryExpenses[categoryName].amount += transaction.amount;
            categoryExpenses[categoryName].transactions++;
        }

        // Calculate percentages
        const totalExpenses = Object.values(categoryExpenses).reduce((sum, cat) => sum + cat.amount, 0);
        
        const result: Record<string, { amount: number; percentage: number; transactions: number }> = {};
        
        for (const [categoryName, data] of Object.entries(categoryExpenses)) {
            result[categoryName] = {
                amount: data.amount,
                percentage: totalExpenses > 0 ? (data.amount / totalExpenses) * 100 : 0,
                transactions: data.transactions
            };
        }

        return result;
    }
}
