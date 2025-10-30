import axiosClient from "@/lib/axios-client"
import { type AxiosResponse } from "@/lib/axios-client"
import { 
  Account, 
  AccountSchema,
  Transaction,
  TransactionSchema,
  Category,
  CategorySchema,
  Budget,
  BudgetSchema,
  BudgetItem,
  BudgetItemSchema,
  CreateAccountRequest,
  UpdateAccountRequest,
  CreateTransactionRequest,
  UpdateTransactionRequest,
  CreateCategoryRequest,
  UpdateCategoryRequest,
  ApiResponse,
  PaginatedResponse,
  PaginationQuery,
  PaginatedResponseSchema
} from "./schemas"

export class FinancialAPI {
  private static async getAuthHeaders() {
    const token = localStorage.getItem("token")
    return {
      "Content-Type": "application/json",
      ...(token && { Authorization: `Bearer ${token}` }),
    }
  }

  // Account Management
  static async getAccounts(params?: { type?: string }): Promise<Account[]> {
    const searchParams = new URLSearchParams()
    if (params?.type) searchParams.set("type", params.type)

    const response = await fetch(`${API_BASE_URL}/v1/accounts?${searchParams}`, {
      headers: await this.getAuthHeaders(),
    })

    if (!response.ok) throw new Error("Failed to fetch accounts")
    return response.json()
  }

  static async getAccount(id: string): Promise<Account> {
    const response = await fetch(`${API_BASE_URL}/v1/accounts/${id}`, {
      headers: await this.getAuthHeaders(),
    })

    if (!response.ok) throw new Error("Failed to fetch account")
    return response.json()
  }

  static async createAccount(account: Omit<Account, "id" | "createdAt" | "updatedAt">): Promise<Account> {
    const response = await fetch(`${API_BASE_URL}/v1/accounts`, {
      method: "POST",
      headers: await this.getAuthHeaders(),
      body: JSON.stringify(account),
    })

    if (!response.ok) throw new Error("Failed to create account")
    return response.json()
  }

  static async updateAccount(id: string, account: Partial<Account>): Promise<Account> {
    const response = await fetch(`${API_BASE_URL}/v1/accounts/${id}`, {
      method: "PATCH",
      headers: await this.getAuthHeaders(),
      body: JSON.stringify(account),
    })

    if (!response.ok) throw new Error("Failed to update account")
    return response.json()
  }

  // Transaction Management
  static async getTransactions(params?: {
    accountId?: string
    categoryId?: string
    startDate?: string
    endDate?: string
    page?: number
    limit?: number
  }): Promise<{ transactions: Transaction[]; total: number }> {
    const searchParams = new URLSearchParams()
    if (params?.accountId) searchParams.set("accountId", params.accountId)
    if (params?.categoryId) searchParams.set("categoryId", params.categoryId)
    if (params?.startDate) searchParams.set("startDate", params.startDate)
    if (params?.endDate) searchParams.set("endDate", params.endDate)
    if (params?.page) searchParams.set("page", params.page.toString())
    if (params?.limit) searchParams.set("limit", params.limit.toString())

    const response = await fetch(`${API_BASE_URL}/v1/transactions?${searchParams}`, {
      headers: await this.getAuthHeaders(),
    })

    if (!response.ok) throw new Error("Failed to fetch transactions")
    return response.json()
  }

  static async getTransaction(id: string): Promise<Transaction> {
    const response = await fetch(`${API_BASE_URL}/v1/transactions/${id}`, {
      headers: await this.getAuthHeaders(),
    })

    if (!response.ok) throw new Error("Failed to fetch transaction")
    return response.json()
  }

  static async createTransaction(
    transaction: Omit<Transaction, "id" | "createdAt" | "updatedAt">,
  ): Promise<Transaction> {
    const response = await fetch(`${API_BASE_URL}/v1/transactions`, {
      method: "POST",
      headers: await this.getAuthHeaders(),
      body: JSON.stringify(transaction),
    })

    if (!response.ok) throw new Error("Failed to create transaction")
    return response.json()
  }

  static async updateTransaction(id: string, transaction: Partial<Transaction>): Promise<Transaction> {
    const response = await fetch(`${API_BASE_URL}/v1/transactions/${id}`, {
      method: "PATCH",
      headers: await this.getAuthHeaders(),
      body: JSON.stringify(transaction),
    })

    if (!response.ok) throw new Error("Failed to update transaction")
    return response.json()
  }

  // Category Management
  static async getCategories(params?: { type?: "income" | "expense" }): Promise<Category[]> {
    const searchParams = new URLSearchParams()
    if (params?.type) searchParams.set("type", params.type)

    const response = await fetch(`${API_BASE_URL}/v1/categories?${searchParams}`, {
      headers: await this.getAuthHeaders(),
    })

    if (!response.ok) throw new Error("Failed to fetch categories")
    return response.json()
  }

  static async createCategory(category: Omit<Category, "id" | "createdAt">): Promise<Category> {
    const response = await fetch(`${API_BASE_URL}/v1/categories`, {
      method: "POST",
      headers: await this.getAuthHeaders(),
      body: JSON.stringify(category),
    })

    if (!response.ok) throw new Error("Failed to create category")
    return response.json()
  }

  // Financial Reports
  static async getBalanceSheet(params: { startDate: string; endDate: string }): Promise<FinancialReport> {
    const searchParams = new URLSearchParams(params)
    const response = await fetch(`${API_BASE_URL}/v1/reports/balance-sheet?${searchParams}`, {
      headers: await this.getAuthHeaders(),
    })

    if (!response.ok) throw new Error("Failed to generate balance sheet")
    return response.json()
  }

  static async getIncomeStatement(params: { startDate: string; endDate: string }): Promise<FinancialReport> {
    const searchParams = new URLSearchParams(params)
    const response = await fetch(`${API_BASE_URL}/v1/reports/income-statement?${searchParams}`, {
      headers: await this.getAuthHeaders(),
    })

    if (!response.ok) throw new Error("Failed to generate income statement")
    return response.json()
  }

  static async getCashFlow(params: { startDate: string; endDate: string }): Promise<FinancialReport> {
    const searchParams = new URLSearchParams(params)
    const response = await fetch(`${API_BASE_URL}/v1/reports/cash-flow?${searchParams}`, {
      headers: await this.getAuthHeaders(),
    })

    if (!response.ok) throw new Error("Failed to generate cash flow statement")
    return response.json()
  }

  static async getProfitLoss(params: { startDate: string; endDate: string }): Promise<FinancialReport> {
    const searchParams = new URLSearchParams(params)
    const response = await fetch(`${API_BASE_URL}/v1/reports/profit-loss?${searchParams}`, {
      headers: await this.getAuthHeaders(),
    })

    if (!response.ok) throw new Error("Failed to generate profit & loss report")
    return response.json()
  }
}

export type { Account, Transaction, Category, FinancialReport }
