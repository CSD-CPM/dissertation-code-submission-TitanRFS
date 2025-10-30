import axiosClient from "@/lib/axios-client"
import type { AxiosResponse } from "@/lib/axios-client"

// Base types
export interface PaginationQuery {
  page?: number
  limit?: number
  search?: string
  sortBy?: string
  sortOrder?: "ASC" | "DESC"
}

export interface PaginatedResponse<T> {
  data: T[]
  total: number
  limit: number
  offset: number
  hasMore: boolean
}

// Financial entities
export interface Account {
  id: string
  name: string
  type: "CASH" | "BANK" | "EXPENSE" | "REVENUE" | "ASSET" | "LIABILITY" | "EQUITY"
  subtype?: string
  balance: number
  currency: string
  description?: string
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export interface Transaction {
  id: string
  accountId: string
  categoryId?: string
  type: "INCOME" | "EXPENSE" | "TRANSFER"
  amount: number
  description: string
  referenceType?: string
  referenceId?: string
  receipt?: string
  date: string
  metadata?: Record<string, any>
  createdAt: string
  updatedAt: string
}

export interface Category {
  id: string
  name: string
  type: "INCOME" | "EXPENSE"
  description?: string
  parentId?: string
  isActive: boolean
  createdAt: string
}

export interface Budget {
  id: string
  name: string
  description?: string
  startDate: string
  endDate: string
  totalBudget: number
  status: "DRAFT" | "ACTIVE" | "COMPLETED" | "CANCELLED"
  createdAt: string
  updatedAt: string
}

export interface BudgetItem {
  id: string
  budgetId: string
  categoryId: string
  allocatedAmount: number
  spentAmount: number
  description?: string
  createdAt: string
}

// Request types
export interface CreateAccountRequest {
  name: string
  type: "CASH" | "BANK" | "EXPENSE" | "REVENUE" | "ASSET" | "LIABILITY" | "EQUITY"
  description?: string
  currency?: string
  metadata?: Record<string, any>
}

export interface UpdateAccountRequest {
  name?: string
  type?: "CASH" | "BANK" | "EXPENSE" | "REVENUE" | "ASSET" | "LIABILITY" | "EQUITY"
  subtype?: string
  description?: string
  isActive?: boolean
}

export interface CreateTransactionRequest {
  accountId: string
  categoryId?: string
  type: "INCOME" | "EXPENSE" | "TRANSFER"
  amount: number
  description: string
  referenceType?: string
  referenceId?: string
  receipt?: string
  date: string
  metadata?: Record<string, any>
}

export interface UpdateTransactionRequest {
  accountId?: string
  categoryId?: string
  type?: "INCOME" | "EXPENSE" | "TRANSFER"
  amount?: number
  description?: string
  referenceType?: string
  referenceId?: string
  receipt?: string
  date?: string
  metadata?: Record<string, any>
}

export interface CreateCategoryRequest {
  name: string
  type: "INCOME" | "EXPENSE"
  description?: string
  parentId?: string
}

export interface UpdateCategoryRequest {
  name?: string
  description?: string
  parentId?: string
  isActive?: boolean
}

export interface FinancialReport {
  type: "balance-sheet" | "income-statement" | "cash-flow" | "profit-loss"
  period: {
    startDate: string
    endDate: string
  }
  data: Record<string, any>
  generatedAt: string
}

class FinancialApiService {
  // Accounts API
  async getAccounts(params?: PaginationQuery & { type?: string }): Promise<PaginatedResponse<Account>> {
    const response: AxiosResponse<PaginatedResponse<Account>> = await axiosClient.get("/v1/financial/accounts", {
      params
    })
    return response.data
  }

  async getAccount(id: string): Promise<Account> {
    const response: AxiosResponse<Account> = await axiosClient.get(`/v1/financial/accounts/${id}`)
    return response.data
  }

  async createAccount(data: CreateAccountRequest): Promise<Account> {
    const response: AxiosResponse<Account> = await axiosClient.post("/v1/financial/accounts", data)
    return response.data
  }

  async updateAccount(id: string, data: UpdateAccountRequest): Promise<Account> {
    const response: AxiosResponse<Account> = await axiosClient.patch(`/v1/financial/accounts/${id}`, data)
    return response.data
  }

  async deleteAccount(id: string): Promise<void> {
    await axiosClient.delete(`/v1/financial/accounts/${id}`)
  }

  async getAccountsByType(type: 'ASSET' | 'LIABILITY' | 'EQUITY' | 'REVENUE' | 'EXPENSE'): Promise<Account[]> {
    const response: AxiosResponse<Account[]> = await axiosClient.get(`/v1/financial/accounts/type/${type}`)
    return response.data
  }

  // Transactions API
  async getTransactions(params?: PaginationQuery & { 
    startDate?: string
    endDate?: string
    accountId?: string
    categoryId?: string
  }): Promise<PaginatedResponse<Transaction>> {
    const response: AxiosResponse<PaginatedResponse<Transaction>> = await axiosClient.get("/v1/financial/transactions", {
      params
    })
    return response.data
  }

  async getTransaction(id: string): Promise<Transaction> {
    const response: AxiosResponse<Transaction> = await axiosClient.get(`/v1/financial/transactions/${id}`)
    return response.data
  }

  async createTransaction(data: CreateTransactionRequest): Promise<Transaction> {
    const response: AxiosResponse<Transaction> = await axiosClient.post("/v1/financial/transactions", data)
    return response.data
  }

  async updateTransaction(id: string, data: UpdateTransactionRequest): Promise<Transaction> {
    const response: AxiosResponse<Transaction> = await axiosClient.patch(`/v1/financial/transactions/${id}`, data)
    return response.data
  }

  async deleteTransaction(id: string): Promise<void> {
    await axiosClient.delete(`/v1/financial/transactions/${id}`)
  }

  async getAccountTransactions(accountId: string, params?: PaginationQuery): Promise<PaginatedResponse<Transaction>> {
    const response: AxiosResponse<PaginatedResponse<Transaction>> = await axiosClient.get("/v1/financial/transactions", {
      params: {
        ...params,
        accountId
      }
    })
    return response.data
  }

  // Categories API
  async getCategories(params?: PaginationQuery & { type?: 'INCOME' | 'EXPENSE' }): Promise<PaginatedResponse<Category>> {
    const response: AxiosResponse<PaginatedResponse<Category>> = await axiosClient.get("/v1/financial/categories", {
      params
    })
    return response.data
  }

  async getCategory(id: string): Promise<Category> {
    const response: AxiosResponse<Category> = await axiosClient.get(`/v1/financial/categories/${id}`)
    return response.data
  }

  async createCategory(data: CreateCategoryRequest): Promise<Category> {
    const response: AxiosResponse<Category> = await axiosClient.post("/v1/financial/categories", data)
    return response.data
  }

  async updateCategory(id: string, data: UpdateCategoryRequest): Promise<Category> {
    const response: AxiosResponse<Category> = await axiosClient.patch(`/v1/financial/categories/${id}`, data)
    return response.data
  }

  async deleteCategory(id: string): Promise<void> {
    await axiosClient.delete(`/v1/financial/categories/${id}`)
  }

  async getCategoriesByType(type: 'INCOME' | 'EXPENSE'): Promise<Category[]> {
    const response: AxiosResponse<Category[]> = await axiosClient.get(`/v1/financial/categories/type/${type}`)
    return response.data
  }

  // Budgets API
  async getBudgets(params?: PaginationQuery & { status?: string }): Promise<PaginatedResponse<Budget>> {
    const response: AxiosResponse<PaginatedResponse<Budget>> = await axiosClient.get("/v1/financial/budgets", {
      params
    })
    return response.data
  }

  async getBudget(id: string): Promise<Budget> {
    const response: AxiosResponse<Budget> = await axiosClient.get(`/v1/financial/budgets/${id}`)
    return response.data
  }

  async createBudget(data: {
    name: string
    description?: string
    startDate: string
    endDate: string
    totalBudget: number
  }): Promise<Budget> {
    const response: AxiosResponse<Budget> = await axiosClient.post("/v1/financial/budgets", data)
    return response.data
  }

  async updateBudget(id: string, data: {
    name?: string
    description?: string
    startDate?: string
    endDate?: string
    totalBudget?: number
    status?: 'DRAFT' | 'ACTIVE' | 'COMPLETED' | 'CANCELLED'
  }): Promise<Budget> {
    const response: AxiosResponse<Budget> = await axiosClient.patch(`/v1/financial/budgets/${id}`, data)
    return response.data
  }

  async deleteBudget(id: string): Promise<void> {
    await axiosClient.delete(`/v1/financial/budgets/${id}`)
  }

  async getBudgetItems(budgetId: string): Promise<BudgetItem[]> {
    const response: AxiosResponse<BudgetItem[]> = await axiosClient.get(`/v1/financial/budgets/${budgetId}/items`)
    return response.data
  }

  // Financial Reports
  async getIncomeStatement(startDate: string, endDate: string): Promise<{
    revenue: { [key: string]: number }
    expenses: { [key: string]: number }
    netIncome: number
  }> {
    const response: AxiosResponse<{
      revenue: { [key: string]: number }
      expenses: { [key: string]: number }
      netIncome: number
    }> = await axiosClient.get("/v1/financial/reports/income-statement", {
      params: { startDate, endDate }
    })
    return response.data
  }

  async getBalanceSheet(date: string): Promise<{
    assets: { [key: string]: number }
    liabilities: { [key: string]: number }
    equity: { [key: string]: number }
    totalAssets: number
    totalLiabilities: number
    totalEquity: number
  }> {
    const response: AxiosResponse<{
      assets: { [key: string]: number }
      liabilities: { [key: string]: number }
      equity: { [key: string]: number }
      totalAssets: number
      totalLiabilities: number
      totalEquity: number
    }> = await axiosClient.get("/v1/financial/reports/balance-sheet", {
      params: { date }
    })
    return response.data
  }

  async getCashFlow(startDate: string, endDate: string): Promise<{
    operating: { [key: string]: number }
    investing: { [key: string]: number }
    financing: { [key: string]: number }
    netCashFlow: number
  }> {
    const response: AxiosResponse<{
      operating: { [key: string]: number }
      investing: { [key: string]: number }
      financing: { [key: string]: number }
      netCashFlow: number
    }> = await axiosClient.get("/v1/financial/reports/cash-flow", {
      params: { startDate, endDate }
    })
    return response.data
  }

  async getExpensesByCategory(startDate: string, endDate: string): Promise<{
    [categoryName: string]: {
      amount: number
      percentage: number
      transactions: number
    }
  }> {
    const response: AxiosResponse<{
      [categoryName: string]: {
        amount: number
        percentage: number
        transactions: number
      }
    }> = await axiosClient.get("/v1/financial/reports/expenses-by-category", {
      params: { startDate, endDate }
    })
    return response.data
  }
}

export const financialApi = new FinancialApiService()
