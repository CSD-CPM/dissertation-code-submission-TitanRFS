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
  async getAccounts(params?: PaginationQuery): Promise<PaginatedResponse<Account>> {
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
    parentAccountId?: string
  }): Promise<Account> {
    const response: AxiosResponse<Account> = await axiosClient.post("/v1/accounts", data)
    
    const validatedAccount = AccountSchema.parse(response.data)
    return validatedAccount
  }

  async updateAccount(id: string, data: {
    name?: string
    code?: string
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

  // Financial reports
  async getBalanceSheet(params?: { asOfDate?: string }): Promise<{
    assets: Account[]
    liabilities: Account[]
    equity: Account[]
    totalAssets: number
    totalLiabilities: number
    totalEquity: number
  }> {
    const response = await axiosClient.get("/v1/reports/balance-sheet", { params })
    return response.data
  }

  async getProfitAndLoss(params?: { startDate?: string; endDate?: string }): Promise<{
    revenue: Account[]
    expenses: Account[]
    totalRevenue: number
    totalExpenses: number
    netIncome: number
  }> {
    const response = await axiosClient.get("/v1/reports/profit-loss", { params })
    return response.data
  }

  async getCashFlow(params?: { startDate?: string; endDate?: string }): Promise<{
    operating: Transaction[]
    investing: Transaction[]
    financing: Transaction[]
    netCashFlow: number
  }> {
    const response = await axiosClient.get("/v1/reports/cash-flow", { params })
    return response.data
  }

  // Budget vs Actual
  async getBudgetComparison(params?: { period?: string }): Promise<{
    accounts: Array<{
      account: Account
      budgeted: number
      actual: number
      variance: number
      variancePercent: number
    }>
  }> {
    const response = await axiosClient.get("/v1/reports/budget-comparison", { params })
    return response.data
  }
}

export const financialApi = new FinancialApiService()
