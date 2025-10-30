"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { financialApi, type Account, type Transaction, type Category, type Budget, type PaginationQuery, type CreateAccountRequest, type UpdateAccountRequest, type CreateTransactionRequest, type UpdateTransactionRequest, type CreateCategoryRequest, type UpdateCategoryRequest } from "@/lib/api/financial"

// Query keys for better cache management
export const financialKeys = {
  all: ["financial"] as const,
  accounts: () => [...financialKeys.all, "accounts"] as const,
  account: (id: string) => [...financialKeys.accounts(), id] as const,
  accountsByType: (type: string) => [...financialKeys.accounts(), "type", type] as const,
  transactions: () => [...financialKeys.all, "transactions"] as const,
  transaction: (id: string) => [...financialKeys.transactions(), id] as const,
  accountTransactions: (accountId: string) => [...financialKeys.accounts(), accountId, "transactions"] as const,
  categories: () => [...financialKeys.all, "categories"] as const,
  category: (id: string) => [...financialKeys.categories(), id] as const,
  categoriesByType: (type: string) => [...financialKeys.categories(), "type", type] as const,
  budgets: () => [...financialKeys.all, "budgets"] as const,
  budget: (id: string) => [...financialKeys.budgets(), id] as const,
  budgetItems: (budgetId: string) => [...financialKeys.budgets(), budgetId, "items"] as const,
  reports: () => [...financialKeys.all, "reports"] as const,
  incomeStatement: (startDate: string, endDate: string) => [...financialKeys.reports(), "income-statement", startDate, endDate] as const,
  balanceSheet: (date: string) => [...financialKeys.reports(), "balance-sheet", date] as const,
  cashFlow: (startDate: string, endDate: string) => [...financialKeys.reports(), "cash-flow", startDate, endDate] as const,
  expensesByCategory: (startDate: string, endDate: string) => [...financialKeys.reports(), "expenses-by-category", startDate, endDate] as const,
}

// Account hooks
export function useAccounts(params?: PaginationQuery & { type?: string }) {
  return useQuery({
    queryKey: [...financialKeys.accounts(), params],
    queryFn: () => financialApi.getAccounts(params),
    staleTime: 5 * 60 * 1000, // 5 minutes
  })
}

export function useAccount(id: string) {
  return useQuery({
    queryKey: financialKeys.account(id),
    queryFn: () => financialApi.getAccount(id),
    enabled: !!id,
    staleTime: 5 * 60 * 1000,
  })
}

export function useAccountsByType(type: 'ASSET' | 'LIABILITY' | 'EQUITY' | 'REVENUE' | 'EXPENSE') {
  return useQuery({
    queryKey: financialKeys.accountsByType(type),
    queryFn: () => financialApi.getAccountsByType(type),
    staleTime: 5 * 60 * 1000,
  })
}

export function useCreateAccount() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: CreateAccountRequest) => financialApi.createAccount(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: financialKeys.accounts() })
    },
  })
}

export function useUpdateAccount() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateAccountRequest }) => 
      financialApi.updateAccount(id, data),
    onSuccess: (updatedAccount) => {
      queryClient.invalidateQueries({ queryKey: financialKeys.accounts() })
      queryClient.setQueryData(financialKeys.account(updatedAccount.id), updatedAccount)
    },
  })
}

export function useDeleteAccount() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => financialApi.deleteAccount(id),
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: financialKeys.accounts() })
      queryClient.removeQueries({ queryKey: financialKeys.account(id) })
    },
  })
}

// Transaction hooks
export function useTransactions(params?: PaginationQuery & { 
  startDate?: string
  endDate?: string
  accountId?: string
  categoryId?: string
}) {
  return useQuery({
    queryKey: [...financialKeys.transactions(), params],
    queryFn: () => financialApi.getTransactions(params),
    staleTime: 2 * 60 * 1000, // 2 minutes
  })
}

export function useTransaction(id: string) {
  return useQuery({
    queryKey: financialKeys.transaction(id),
    queryFn: () => financialApi.getTransaction(id),
    enabled: !!id,
    staleTime: 5 * 60 * 1000,
  })
}

export function useAccountTransactions(accountId: string, params?: PaginationQuery) {
  return useQuery({
    queryKey: [...financialKeys.accountTransactions(accountId), params],
    queryFn: () => financialApi.getAccountTransactions(accountId, params),
    enabled: !!accountId,
    staleTime: 2 * 60 * 1000,
  })
}

export function useCreateTransaction() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: CreateTransactionRequest) => financialApi.createTransaction(data),
    onSuccess: (newTransaction) => {
      queryClient.invalidateQueries({ queryKey: financialKeys.transactions() })
      queryClient.invalidateQueries({ queryKey: financialKeys.accounts() })
      queryClient.invalidateQueries({ queryKey: financialKeys.accountTransactions(newTransaction.accountId) })
    },
  })
}

export function useUpdateTransaction() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateTransactionRequest }) => 
      financialApi.updateTransaction(id, data),
    onSuccess: (updatedTransaction) => {
      queryClient.invalidateQueries({ queryKey: financialKeys.transactions() })
      queryClient.invalidateQueries({ queryKey: financialKeys.accounts() })
      queryClient.setQueryData(financialKeys.transaction(updatedTransaction.id), updatedTransaction)
    },
  })
}

export function useDeleteTransaction() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => financialApi.deleteTransaction(id),
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: financialKeys.transactions() })
      queryClient.invalidateQueries({ queryKey: financialKeys.accounts() })
      queryClient.removeQueries({ queryKey: financialKeys.transaction(id) })
    },
  })
}

// Category hooks
export function useCategories(params?: PaginationQuery & { type?: 'INCOME' | 'EXPENSE' }) {
  return useQuery({
    queryKey: [...financialKeys.categories(), params],
    queryFn: () => financialApi.getCategories(params),
    staleTime: 10 * 60 * 1000, // 10 minutes - categories change less frequently
  })
}

export function useCategory(id: string) {
  return useQuery({
    queryKey: financialKeys.category(id),
    queryFn: () => financialApi.getCategory(id),
    enabled: !!id,
    staleTime: 10 * 60 * 1000,
  })
}

export function useCategoriesByType(type: 'INCOME' | 'EXPENSE') {
  return useQuery({
    queryKey: financialKeys.categoriesByType(type),
    queryFn: () => financialApi.getCategoriesByType(type),
    staleTime: 10 * 60 * 1000,
  })
}

export function useCreateCategory() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: CreateCategoryRequest) => financialApi.createCategory(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: financialKeys.categories() })
    },
  })
}

export function useUpdateCategory() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateCategoryRequest }) => 
      financialApi.updateCategory(id, data),
    onSuccess: (updatedCategory) => {
      queryClient.invalidateQueries({ queryKey: financialKeys.categories() })
      queryClient.setQueryData(financialKeys.category(updatedCategory.id), updatedCategory)
    },
  })
}

export function useDeleteCategory() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => financialApi.deleteCategory(id),
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: financialKeys.categories() })
      queryClient.removeQueries({ queryKey: financialKeys.category(id) })
    },
  })
}

// Budget hooks
export function useBudgets(params?: PaginationQuery & { status?: string }) {
  return useQuery({
    queryKey: [...financialKeys.budgets(), params],
    queryFn: () => financialApi.getBudgets(params),
    staleTime: 5 * 60 * 1000,
  })
}

export function useBudget(id: string) {
  return useQuery({
    queryKey: financialKeys.budget(id),
    queryFn: () => financialApi.getBudget(id),
    enabled: !!id,
    staleTime: 5 * 60 * 1000,
  })
}

export function useBudgetItems(budgetId: string) {
  return useQuery({
    queryKey: financialKeys.budgetItems(budgetId),
    queryFn: () => financialApi.getBudgetItems(budgetId),
    enabled: !!budgetId,
    staleTime: 5 * 60 * 1000,
  })
}

export function useCreateBudget() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: {
      name: string
      description?: string
      startDate: string
      endDate: string
      totalBudget: number
    }) => financialApi.createBudget(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: financialKeys.budgets() })
    },
  })
}

export function useUpdateBudget() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, data }: { 
      id: string; 
      data: {
        name?: string
        description?: string
        startDate?: string
        endDate?: string
        totalBudget?: number
        status?: 'DRAFT' | 'ACTIVE' | 'COMPLETED' | 'CANCELLED'
      }
    }) => financialApi.updateBudget(id, data),
    onSuccess: (updatedBudget) => {
      queryClient.invalidateQueries({ queryKey: financialKeys.budgets() })
      queryClient.setQueryData(financialKeys.budget(updatedBudget.id), updatedBudget)
    },
  })
}

export function useDeleteBudget() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => financialApi.deleteBudget(id),
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: financialKeys.budgets() })
      queryClient.removeQueries({ queryKey: financialKeys.budget(id) })
    },
  })
}

// Financial Reports hooks
export function useIncomeStatement(startDate: string, endDate: string) {
  return useQuery({
    queryKey: financialKeys.incomeStatement(startDate, endDate),
    queryFn: () => financialApi.getIncomeStatement(startDate, endDate),
    enabled: !!startDate && !!endDate,
    staleTime: 30 * 60 * 1000, // 30 minutes - reports can be cached longer
  })
}

export function useBalanceSheet(date: string) {
  return useQuery({
    queryKey: financialKeys.balanceSheet(date),
    queryFn: () => financialApi.getBalanceSheet(date),
    enabled: !!date,
    staleTime: 30 * 60 * 1000,
  })
}

export function useCashFlow(startDate: string, endDate: string) {
  return useQuery({
    queryKey: financialKeys.cashFlow(startDate, endDate),
    queryFn: () => financialApi.getCashFlow(startDate, endDate),
    enabled: !!startDate && !!endDate,
    staleTime: 30 * 60 * 1000,
  })
}

export function useExpensesByCategory(startDate: string, endDate: string) {
  return useQuery({
    queryKey: financialKeys.expensesByCategory(startDate, endDate),
    queryFn: () => financialApi.getExpensesByCategory(startDate, endDate),
    enabled: !!startDate && !!endDate,
    staleTime: 30 * 60 * 1000,
  })
}

// Composite hooks for dashboard
export function useFinancialOverviewData() {
  const accountsQuery = useAccounts({ limit: 100 })
  const transactionsQuery = useTransactions({ limit: 100 }) // Reduced back to reasonable limit
  const categoriesQuery = useCategories({ limit: 100 })

  return {
    accounts: accountsQuery.data?.data || [],
    transactions: transactionsQuery.data?.data || [],
    categories: categoriesQuery.data?.data || [],
    isLoading: accountsQuery.isLoading || transactionsQuery.isLoading || categoriesQuery.isLoading,
    error: accountsQuery.error || transactionsQuery.error || categoriesQuery.error,
    refetch: () => {
      accountsQuery.refetch()
      transactionsQuery.refetch()
      categoriesQuery.refetch()
    }
  }
}