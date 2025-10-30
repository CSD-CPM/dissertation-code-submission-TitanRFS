import axiosClient from "@/lib/axios-client"
import { type AxiosResponse } from "@/lib/axios-client"
import { 
  Account, 
  AccountSchema, 
  Transaction, 
  TransactionSchema,
  PaginatedResponse,
  PaginationQuery,
  PaginatedResponseSchema
} from "./schemas"

class FinancialApiService {
  // Accounts API
  async getAccounts(params?: PaginationQuery & {
    type?: 'ASSET' | 'LIABILITY' | 'EQUITY' | 'REVENUE' | 'EXPENSE'
    parentAccountId?: string
  }): Promise<PaginatedResponse<Account>> {
    const response: AxiosResponse<PaginatedResponse<Account>> = await axiosClient.get("/v1/accounts", {
      params
    })
    
    const validatedResponse = PaginatedResponseSchema(AccountSchema).parse(response.data)
    return validatedResponse
  }

  async getAccount(id: string): Promise<Account> {
    const response: AxiosResponse<Account> = await axiosClient.get(`/v1/accounts/${id}`)
    
    const validatedAccount = AccountSchema.parse(response.data)
    return validatedAccount
  }

  async createAccount(data: {
    name: string
    type: 'ASSET' | 'LIABILITY' | 'EQUITY' | 'REVENUE' | 'EXPENSE'
    code?: string
    balance: number
    parentAccountId?: string
  }): Promise<Account> {
    const response: AxiosResponse<Account> = await axiosClient.post("/v1/accounts", data)
    
    const validatedAccount = AccountSchema.parse(response.data)
    return validatedAccount
  }

  async updateAccount(id: string, data: {
    name?: string
    type?: 'ASSET' | 'LIABILITY' | 'EQUITY' | 'REVENUE' | 'EXPENSE'
    code?: string
    balance?: number
    parentAccountId?: string
  }): Promise<Account> {
    const response: AxiosResponse<Account> = await axiosClient.patch(`/v1/accounts/${id}`, data)
    
    const validatedAccount = AccountSchema.parse(response.data)
    return validatedAccount
  }

  async deleteAccount(id: string): Promise<void> {
    await axiosClient.delete(`/v1/accounts/${id}`)
  }

  // Transactions API
  async getTransactions(params?: PaginationQuery & {
    fromAccountId?: string
    toAccountId?: string
    categoryId?: string
    startDate?: string
    endDate?: string
    minAmount?: number
    maxAmount?: number
  }): Promise<PaginatedResponse<Transaction>> {
    const response: AxiosResponse<PaginatedResponse<Transaction>> = await axiosClient.get("/v1/transactions", {
      params
    })
    
    const validatedResponse = PaginatedResponseSchema(TransactionSchema).parse(response.data)
    return validatedResponse
  }

  async getTransaction(id: string): Promise<Transaction> {
    const response: AxiosResponse<Transaction> = await axiosClient.get(`/v1/transactions/${id}`)
    
    const validatedTransaction = TransactionSchema.parse(response.data)
    return validatedTransaction
  }

  async createTransaction(data: {
    reference?: string
    description: string
    date: string
    amount: number
    fromAccountId: string
    toAccountId: string
    categoryId?: string
  }): Promise<Transaction> {
    const response: AxiosResponse<Transaction> = await axiosClient.post("/v1/transactions", data)
    
    const validatedTransaction = TransactionSchema.parse(response.data)
    return validatedTransaction
  }

  async updateTransaction(id: string, data: {
    reference?: string
    description?: string
    date?: string
    amount?: number
    fromAccountId?: string
    toAccountId?: string
    categoryId?: string
  }): Promise<Transaction> {
    const response: AxiosResponse<Transaction> = await axiosClient.patch(`/v1/transactions/${id}`, data)
    
    const validatedTransaction = TransactionSchema.parse(response.data)
    return validatedTransaction
  }

  async deleteTransaction(id: string): Promise<void> {
    await axiosClient.delete(`/v1/transactions/${id}`)
  }

  // Categories API
  async getCategories(params?: PaginationQuery): Promise<PaginatedResponse<{
    id: string
    name: string
    description?: string
    type: 'INCOME' | 'EXPENSE'
    parentCategoryId?: string
    createdAt: string
    updatedAt: string
  }>> {
    const response = await axiosClient.get("/v1/categories", { params })
    return response.data
  }

  async createCategory(data: {
    name: string
    description?: string
    type: 'INCOME' | 'EXPENSE'
    parentCategoryId?: string
  }): Promise<{
    id: string
    name: string
    description?: string
    type: 'INCOME' | 'EXPENSE'
    parentCategoryId?: string
    createdAt: string
    updatedAt: string
  }> {
    const response = await axiosClient.post("/v1/categories", data)
    return response.data
  }

  async updateCategory(id: string, data: {
    name?: string
    description?: string
    type?: 'INCOME' | 'EXPENSE'
    parentCategoryId?: string
  }): Promise<{
    id: string
    name: string
    description?: string
    type: 'INCOME' | 'EXPENSE'
    parentCategoryId?: string
    createdAt: string
    updatedAt: string
  }> {
    const response = await axiosClient.patch(`/v1/categories/${id}`, data)
    return response.data
  }

  async deleteCategory(id: string): Promise<void> {
    await axiosClient.delete(`/v1/categories/${id}`)
  }

  // Financial Reports
  async getIncomeStatement(params: {
    startDate: string
    endDate: string
  }): Promise<{
    period: {
      startDate: string
      endDate: string
    }
    revenue: {
      total: number
      items: Array<{
        accountName: string
        amount: number
      }>
    }
    expenses: {
      total: number
      items: Array<{
        accountName: string
        amount: number
      }>
    }
    netIncome: number
  }> {
    const response = await axiosClient.get("/v1/reports/income-statement", { params })
    return response.data
  }

  async getBalanceSheet(date?: string): Promise<{
    asOfDate: string
    assets: {
      currentAssets: {
        total: number
        items: Array<{
          accountName: string
          amount: number
        }>
      }
      fixedAssets: {
        total: number
        items: Array<{
          accountName: string
          amount: number
        }>
      }
      totalAssets: number
    }
    liabilities: {
      currentLiabilities: {
        total: number
        items: Array<{
          accountName: string
          amount: number
        }>
      }
      longTermLiabilities: {
        total: number
        items: Array<{
          accountName: string
          amount: number
        }>
      }
      totalLiabilities: number
    }
    equity: {
      total: number
      items: Array<{
        accountName: string
        amount: number
      }>
    }
    totalLiabilitiesAndEquity: number
  }> {
    const response = await axiosClient.get("/v1/reports/balance-sheet", { 
      params: date ? { date } : undefined 
    })
    return response.data
  }

  async getCashFlowStatement(params: {
    startDate: string
    endDate: string
  }): Promise<{
    period: {
      startDate: string
      endDate: string
    }
    operatingActivities: {
      total: number
      items: Array<{
        description: string
        amount: number
      }>
    }
    investingActivities: {
      total: number
      items: Array<{
        description: string
        amount: number
      }>
    }
    financingActivities: {
      total: number
      items: Array<{
        description: string
        amount: number
      }>
    }
    netCashFlow: number
    beginningCash: number
    endingCash: number
  }> {
    const response = await axiosClient.get("/v1/reports/cash-flow", { params })
    return response.data
  }

  // Financial Analytics
  async getFinancialSummary(params?: {
    startDate?: string
    endDate?: string
  }): Promise<{
    totalRevenue: number
    totalExpenses: number
    netIncome: number
    totalAssets: number
    totalLiabilities: number
    equity: number
    cashBalance: number
    profitMargin: number
    returnonAssets: number
  }> {
    const response = await axiosClient.get("/v1/analytics/summary", { params })
    return response.data
  }

  async getExpensesByCategory(params: {
    startDate: string
    endDate: string
  }): Promise<Array<{
    categoryName: string
    amount: number
    percentage: number
    transactionCount: number
  }>> {
    const response = await axiosClient.get("/v1/analytics/expenses-by-category", { params })
    return response.data
  }

  async getRevenueByCategory(params: {
    startDate: string
    endDate: string
  }): Promise<Array<{
    categoryName: string
    amount: number
    percentage: number
    transactionCount: number
  }>> {
    const response = await axiosClient.get("/v1/analytics/revenue-by-category", { params })
    return response.data
  }

  async getMonthlyTrends(params: {
    startDate: string
    endDate: string
  }): Promise<Array<{
    month: string
    revenue: number
    expenses: number
    netIncome: number
  }>> {
    const response = await axiosClient.get("/v1/analytics/monthly-trends", { params })
    return response.data
  }

  // Budgets
  async getBudgets(params?: PaginationQuery): Promise<PaginatedResponse<{
    id: string
    name: string
    period: 'MONTHLY' | 'QUARTERLY' | 'YEARLY'
    startDate: string
    endDate: string
    totalBudget: number
    totalSpent: number
    remainingBudget: number
    status: 'ACTIVE' | 'COMPLETED' | 'EXCEEDED'
    createdAt: string
    updatedAt: string
  }>> {
    const response = await axiosClient.get("/v1/budgets", { params })
    return response.data
  }

  async createBudget(data: {
    name: string
    period: 'MONTHLY' | 'QUARTERLY' | 'YEARLY'
    startDate: string
    endDate: string
    categories: Array<{
      categoryId: string
      budgetAmount: number
    }>
  }): Promise<{
    id: string
    name: string
    period: 'MONTHLY' | 'QUARTERLY' | 'YEARLY'
    startDate: string
    endDate: string
    totalBudget: number
    totalSpent: number
    remainingBudget: number
    status: 'ACTIVE' | 'COMPLETED' | 'EXCEEDED'
    createdAt: string
    updatedAt: string
  }> {
    const response = await axiosClient.post("/v1/budgets", data)
    return response.data
  }
}

export const financialApi = new FinancialApiService()
