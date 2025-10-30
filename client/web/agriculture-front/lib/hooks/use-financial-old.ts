"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { authFetch } from "@/lib/api/auth"

export interface Account {
  id: string
  name: string
  type: "asset" | "liability" | "income" | "expense" | "equity"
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
  type: "debit" | "credit"
  amount: number
  description: string
  reference?: string
  date: string
  attachments?: string[]
  notes?: string
  createdAt: string
  updatedAt: string
}

export interface Category {
  id: string
  name: string
  type: "income" | "expense"
  description?: string
  parentId?: string
  isActive: boolean
  createdAt: string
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

export const financialKeys = {
  all: ["financial"] as const,
  accounts: () => [...financialKeys.all, "accounts"] as const,
  accountsList: (params?: { type?: string }) => [...financialKeys.accounts(), params] as const,
  account: (id: string) => [...financialKeys.accounts(), id] as const,
  transactions: () => [...financialKeys.all, "transactions"] as const,
  transactionsList: (params?: {
    accountId?: string
    categoryId?: string
    startDate?: string
    endDate?: string
    page?: number
    limit?: number
  }) => [...financialKeys.transactions(), params] as const,
  transaction: (id: string) => [...financialKeys.transactions(), id] as const,
  categories: () => [...financialKeys.all, "categories"] as const,
  categoriesList: (params?: { type?: "income" | "expense" }) => [...financialKeys.categories(), params] as const,
  reports: () => [...financialKeys.all, "reports"] as const,
  balanceSheet: (params: { startDate: string; endDate: string }) =>
    [...financialKeys.reports(), "balance-sheet", params] as const,
  incomeStatement: (params: { startDate: string; endDate: string }) =>
    [...financialKeys.reports(), "income-statement", params] as const,
  cashFlow: (params: { startDate: string; endDate: string }) =>
    [...financialKeys.reports(), "cash-flow", params] as const,
  profitLoss: (params: { startDate: string; endDate: string }) =>
    [...financialKeys.reports(), "profit-loss", params] as const,
}

const financialApi = {
  getAccounts: async (params?: { type?: string }): Promise<Account[]> => {
    const searchParams = new URLSearchParams()
    if (params?.type) searchParams.set("type", params.type)

    const response = await authFetch(`/v1/accounts?${searchParams}`)
    if (!response.ok) throw new Error("Failed to fetch accounts")
    return response.json()
  },

  getAccount: async (id: string): Promise<Account> => {
    const response = await authFetch(`/v1/accounts/${id}`)
    if (!response.ok) throw new Error("Failed to fetch account")
    return response.json()
  },

  createAccount: async (account: Omit<Account, "id" | "createdAt" | "updatedAt">): Promise<Account> => {
    const response = await authFetch(`/v1/accounts`, {
      method: "POST",
      body: JSON.stringify(account),
    })
    if (!response.ok) throw new Error("Failed to create account")
    return response.json()
  },

  updateAccount: async (id: string, account: Partial<Account>): Promise<Account> => {
    const response = await authFetch(`/v1/accounts/${id}`, {
      method: "PATCH",
      body: JSON.stringify(account),
    })
    if (!response.ok) throw new Error("Failed to update account")
    return response.json()
  },

  getTransactions: async (params?: {
    accountId?: string
    categoryId?: string
    startDate?: string
    endDate?: string
    page?: number
    limit?: number
  }): Promise<{ transactions: Transaction[]; total: number }> => {
    const searchParams = new URLSearchParams()
    if (params?.accountId) searchParams.set("accountId", params.accountId)
    if (params?.categoryId) searchParams.set("categoryId", params.categoryId)
    if (params?.startDate) searchParams.set("startDate", params.startDate)
    if (params?.endDate) searchParams.set("endDate", params.endDate)
    if (params?.page) searchParams.set("page", params.page.toString())
    if (params?.limit) searchParams.set("limit", params.limit.toString())

    const response = await authFetch(`/v1/transactions?${searchParams}`)
    if (!response.ok) throw new Error("Failed to fetch transactions")
    return response.json()
  },

  getTransaction: async (id: string): Promise<Transaction> => {
    const response = await authFetch(`/v1/transactions/${id}`)
    if (!response.ok) throw new Error("Failed to fetch transaction")
    return response.json()
  },

  createTransaction: async (transaction: Omit<Transaction, "id" | "createdAt" | "updatedAt">): Promise<Transaction> => {
    const response = await authFetch(`/v1/transactions`, {
      method: "POST",
      body: JSON.stringify(transaction),
    })
    if (!response.ok) throw new Error("Failed to create transaction")
    return response.json()
  },

  updateTransaction: async (id: string, transaction: Partial<Transaction>): Promise<Transaction> => {
    const response = await authFetch(`/v1/transactions/${id}`, {
      method: "PATCH",
      body: JSON.stringify(transaction),
    })
    if (!response.ok) throw new Error("Failed to update transaction")
    return response.json()
  },

  getCategories: async (params?: { type?: "income" | "expense" }): Promise<Category[]> => {
    const searchParams = new URLSearchParams()
    if (params?.type) searchParams.set("type", params.type)

    const response = await authFetch(`/v1/categories?${searchParams}`)
    if (!response.ok) throw new Error("Failed to fetch categories")
    return response.json()
  },

  createCategory: async (category: Omit<Category, "id" | "createdAt">): Promise<Category> => {
    const response = await authFetch(`/v1/categories`, {
      method: "POST",
      body: JSON.stringify(category),
    })
    if (!response.ok) throw new Error("Failed to create category")
    return response.json()
  },

  getBalanceSheet: async (params: { startDate: string; endDate: string }): Promise<FinancialReport> => {
    const searchParams = new URLSearchParams(params)
    const response = await authFetch(`/v1/reports/balance-sheet?${searchParams}`)
    if (!response.ok) throw new Error("Failed to generate balance sheet")
    return response.json()
  },

  getIncomeStatement: async (params: { startDate: string; endDate: string }): Promise<FinancialReport> => {
    const searchParams = new URLSearchParams(params)
    const response = await authFetch(`/v1/reports/income-statement?${searchParams}`)
    if (!response.ok) throw new Error("Failed to generate income statement")
    return response.json()
  },

  getCashFlow: async (params: { startDate: string; endDate: string }): Promise<FinancialReport> => {
    const searchParams = new URLSearchParams(params)
    const response = await authFetch(`/v1/reports/cash-flow?${searchParams}`)
    if (!response.ok) throw new Error("Failed to generate cash flow statement")
    return response.json()
  },

  getProfitLoss: async (params: { startDate: string; endDate: string }): Promise<FinancialReport> => {
    const searchParams = new URLSearchParams(params)
    const response = await authFetch(`/v1/reports/profit-loss?${searchParams}`)
    if (!response.ok) throw new Error("Failed to generate profit & loss report")
    return response.json()
  },
}

// Account hooks
export function useAccounts(params?: { type?: string }) {
  return useQuery({
    queryKey: financialKeys.accountsList(params),
    queryFn: () => financialApi.getAccounts(params),
  })
}

export function useAccount(id: string) {
  return useQuery({
    queryKey: financialKeys.account(id),
    queryFn: () => financialApi.getAccount(id),
    enabled: !!id,
  })
}

export function useCreateAccount() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: financialApi.createAccount,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: financialKeys.accounts() })
    },
  })
}

export function useUpdateAccount() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, account }: { id: string; account: Partial<Account> }) => financialApi.updateAccount(id, account),
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: financialKeys.account(id) })
      queryClient.invalidateQueries({ queryKey: financialKeys.accounts() })
    },
  })
}

// Transaction hooks
export function useTransactions(params?: {
  accountId?: string
  categoryId?: string
  startDate?: string
  endDate?: string
  page?: number
  limit?: number
}) {
  return useQuery({
    queryKey: financialKeys.transactionsList(params),
    queryFn: () => financialApi.getTransactions(params),
  })
}

export function useTransaction(id: string) {
  return useQuery({
    queryKey: financialKeys.transaction(id),
    queryFn: () => financialApi.getTransaction(id),
    enabled: !!id,
  })
}

export function useCreateTransaction() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: financialApi.createTransaction,
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: financialKeys.transactions() })
      queryClient.invalidateQueries({ queryKey: financialKeys.account(variables.accountId) })
      queryClient.invalidateQueries({ queryKey: financialKeys.accounts() })
    },
  })
}

export function useUpdateTransaction() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, transaction }: { id: string; transaction: Partial<Transaction> }) =>
      financialApi.updateTransaction(id, transaction),
    onSuccess: (_, { id, transaction }) => {
      queryClient.invalidateQueries({ queryKey: financialKeys.transaction(id) })
      queryClient.invalidateQueries({ queryKey: financialKeys.transactions() })
      if (transaction.accountId) {
        queryClient.invalidateQueries({ queryKey: financialKeys.account(transaction.accountId) })
        queryClient.invalidateQueries({ queryKey: financialKeys.accounts() })
      }
    },
  })
}

// Category hooks
export function useCategories(params?: { type?: "income" | "expense" }) {
  return useQuery({
    queryKey: financialKeys.categoriesList(params),
    queryFn: () => financialApi.getCategories(params),
  })
}

export function useCreateCategory() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: financialApi.createCategory,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: financialKeys.categories() })
    },
  })
}

// Report hooks
export function useBalanceSheet(params: { startDate: string; endDate: string }) {
  return useQuery({
    queryKey: financialKeys.balanceSheet(params),
    queryFn: () => financialApi.getBalanceSheet(params),
    enabled: !!params.startDate && !!params.endDate,
  })
}

export function useIncomeStatement(params: { startDate: string; endDate: string }) {
  return useQuery({
    queryKey: financialKeys.incomeStatement(params),
    queryFn: () => financialApi.getIncomeStatement(params),
    enabled: !!params.startDate && !!params.endDate,
  })
}

export function useCashFlow(params: { startDate: string; endDate: string }) {
  return useQuery({
    queryKey: financialKeys.cashFlow(params),
    queryFn: () => financialApi.getCashFlow(params),
    enabled: !!params.startDate && !!params.endDate,
  })
}

export function useProfitLoss(params: { startDate: string; endDate: string }) {
  return useQuery({
    queryKey: financialKeys.profitLoss(params),
    queryFn: () => financialApi.getProfitLoss(params),
    enabled: !!params.startDate && !!params.endDate,
  })
}
