"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { financialApi } from "@/lib/api/financial-complete"
import type { Account, Transaction, PaginationQuery } from "@/lib/api/schemas"

// Query keys
export const financialKeys = {
  all: ["financial"] as const,
  accounts: () => [...financialKeys.all, "accounts"] as const,
  account: (id: string) => [...financialKeys.accounts(), id] as const,
  transactions: () => [...financialKeys.all, "transactions"] as const,
  transaction: (id: string) => [...financialKeys.transactions(), id] as const,
  categories: () => [...financialKeys.all, "categories"] as const,
  category: (id: string) => [...financialKeys.categories(), id] as const,
  reports: () => [...financialKeys.all, "reports"] as const,
  incomeStatement: (params: { startDate: string; endDate: string }) => 
    [...financialKeys.reports(), "incomeStatement", params],
  balanceSheet: (date?: string) => [...financialKeys.reports(), "balanceSheet", date],
  cashFlow: (params: { startDate: string; endDate: string }) => 
    [...financialKeys.reports(), "cashFlow", params],
  analytics: () => [...financialKeys.all, "analytics"] as const,
  summary: () => [...financialKeys.analytics(), "summary"] as const,
  expensesByCategory: (params: { startDate: string; endDate: string }) => 
    [...financialKeys.analytics(), "expensesByCategory", params],
  revenueByCategory: (params: { startDate: string; endDate: string }) => 
    [...financialKeys.analytics(), "revenueByCategory", params],
  monthlyTrends: (params: { startDate: string; endDate: string }) => 
    [...financialKeys.analytics(), "monthlyTrends", params],
  budgets: () => [...financialKeys.all, "budgets"] as const,
  budget: (id: string) => [...financialKeys.budgets(), id] as const,
}

// Account hooks
export function useAccounts(params?: PaginationQuery & {
  type?: 'ASSET' | 'LIABILITY' | 'EQUITY' | 'REVENUE' | 'EXPENSE'
  parentAccountId?: string
}) {
  return useQuery({
    queryKey: [...financialKeys.accounts(), params],
    queryFn: () => financialApi.getAccounts(params),
    staleTime: 10 * 60 * 1000, // 10 minutes
  })
}

export function useAccount(id: string) {
  return useQuery({
    queryKey: financialKeys.account(id),
    queryFn: () => financialApi.getAccount(id),
    enabled: !!id,
    staleTime: 10 * 60 * 1000,
  })
}

export function useCreateAccount() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: {
      name: string
      type: 'ASSET' | 'LIABILITY' | 'EQUITY' | 'REVENUE' | 'EXPENSE'
      code?: string
      balance: number
      parentAccountId?: string
    }) => financialApi.createAccount(data),
    onSuccess: (newAccount) => {
      queryClient.invalidateQueries({ queryKey: financialKeys.accounts() })
      queryClient.setQueryData(financialKeys.account(newAccount.id), newAccount)
      queryClient.invalidateQueries({ queryKey: financialKeys.summary() })
    },
    onError: (error) => {
      console.error("Failed to create account:", error)
    },
  })
}

export function useUpdateAccount() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, data }: {
      id: string
      data: {
        name?: string
        type?: 'ASSET' | 'LIABILITY' | 'EQUITY' | 'REVENUE' | 'EXPENSE'
        code?: string
        balance?: number
        parentAccountId?: string
      }
    }) => financialApi.updateAccount(id, data),
    onSuccess: (updatedAccount, { id }) => {
      queryClient.setQueryData(financialKeys.account(id), updatedAccount)
      queryClient.invalidateQueries({ queryKey: financialKeys.accounts() })
      queryClient.invalidateQueries({ queryKey: financialKeys.summary() })
      queryClient.invalidateQueries({ queryKey: financialKeys.reports() })
    },
    onError: (error) => {
      console.error("Failed to update account:", error)
    },
  })
}

export function useDeleteAccount() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => financialApi.deleteAccount(id),
    onSuccess: (_, id) => {
      queryClient.removeQueries({ queryKey: financialKeys.account(id) })
      queryClient.invalidateQueries({ queryKey: financialKeys.accounts() })
      queryClient.invalidateQueries({ queryKey: financialKeys.summary() })
      queryClient.invalidateQueries({ queryKey: financialKeys.reports() })
    },
    onError: (error) => {
      console.error("Failed to delete account:", error)
    },
  })
}

// Transaction hooks
export function useTransactions(params?: PaginationQuery & {
  fromAccountId?: string
  toAccountId?: string
  categoryId?: string
  startDate?: string
  endDate?: string
  minAmount?: number
  maxAmount?: number
}) {
  return useQuery({
    queryKey: [...financialKeys.transactions(), params],
    queryFn: () => financialApi.getTransactions(params),
    staleTime: 5 * 60 * 1000, // 5 minutes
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

export function useCreateTransaction() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: {
      reference?: string
      description: string
      date: string
      amount: number
      fromAccountId: string
      toAccountId: string
      categoryId?: string
    }) => financialApi.createTransaction(data),
    onSuccess: (newTransaction) => {
      queryClient.invalidateQueries({ queryKey: financialKeys.transactions() })
      queryClient.setQueryData(financialKeys.transaction(newTransaction.id), newTransaction)
      // Invalidate related account data
      queryClient.invalidateQueries({ queryKey: financialKeys.account(newTransaction.fromAccountId) })
      queryClient.invalidateQueries({ queryKey: financialKeys.account(newTransaction.toAccountId) })
      // Invalidate financial reports and analytics
      queryClient.invalidateQueries({ queryKey: financialKeys.summary() })
      queryClient.invalidateQueries({ queryKey: financialKeys.analytics() })
    },
    onError: (error) => {
      console.error("Failed to create transaction:", error)
    },
  })
}

export function useUpdateTransaction() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, data }: {
      id: string
      data: {
        reference?: string
        description?: string
        date?: string
        amount?: number
        fromAccountId?: string
        toAccountId?: string
        categoryId?: string
      }
    }) => financialApi.updateTransaction(id, data),
    onSuccess: (updatedTransaction, { id }) => {
      queryClient.setQueryData(financialKeys.transaction(id), updatedTransaction)
      queryClient.invalidateQueries({ queryKey: financialKeys.transactions() })
      // Invalidate related accounts
      queryClient.invalidateQueries({ queryKey: financialKeys.accounts() })
      // Invalidate financial reports and analytics
      queryClient.invalidateQueries({ queryKey: financialKeys.summary() })
      queryClient.invalidateQueries({ queryKey: financialKeys.analytics() })
    },
    onError: (error) => {
      console.error("Failed to update transaction:", error)
    },
  })
}

export function useDeleteTransaction() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => financialApi.deleteTransaction(id),
    onSuccess: (_, id) => {
      queryClient.removeQueries({ queryKey: financialKeys.transaction(id) })
      queryClient.invalidateQueries({ queryKey: financialKeys.transactions() })
      // Invalidate related data
      queryClient.invalidateQueries({ queryKey: financialKeys.accounts() })
      queryClient.invalidateQueries({ queryKey: financialKeys.summary() })
      queryClient.invalidateQueries({ queryKey: financialKeys.analytics() })
    },
    onError: (error) => {
      console.error("Failed to delete transaction:", error)
    },
  })
}

// Category hooks
export function useCategories(params?: PaginationQuery) {
  return useQuery({
    queryKey: [...financialKeys.categories(), params],
    queryFn: () => financialApi.getCategories(params),
    staleTime: 30 * 60 * 1000, // 30 minutes - categories don't change often
  })
}

export function useCreateCategory() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: {
      name: string
      description?: string
      type: 'INCOME' | 'EXPENSE'
      parentCategoryId?: string
    }) => financialApi.createCategory(data),
    onSuccess: (newCategory) => {
      queryClient.invalidateQueries({ queryKey: financialKeys.categories() })
      queryClient.setQueryData(financialKeys.category(newCategory.id), newCategory)
    },
    onError: (error) => {
      console.error("Failed to create category:", error)
    },
  })
}

// Financial reports hooks
export function useIncomeStatement(params: { startDate: string; endDate: string }) {
  return useQuery({
    queryKey: financialKeys.incomeStatement(params),
    queryFn: () => financialApi.getIncomeStatement(params),
    enabled: !!params.startDate && !!params.endDate,
    staleTime: 15 * 60 * 1000, // 15 minutes
  })
}

export function useBalanceSheet(date?: string) {
  return useQuery({
    queryKey: financialKeys.balanceSheet(date),
    queryFn: () => financialApi.getBalanceSheet(date),
    staleTime: 15 * 60 * 1000,
  })
}

export function useCashFlowStatement(params: { startDate: string; endDate: string }) {
  return useQuery({
    queryKey: financialKeys.cashFlow(params),
    queryFn: () => financialApi.getCashFlowStatement(params),
    enabled: !!params.startDate && !!params.endDate,
    staleTime: 15 * 60 * 1000,
  })
}

// Financial analytics hooks
export function useFinancialSummary(params?: {
  startDate?: string
  endDate?: string
}) {
  return useQuery({
    queryKey: [...financialKeys.summary(), params],
    queryFn: () => financialApi.getFinancialSummary(params),
    staleTime: 10 * 60 * 1000,
  })
}

export function useExpensesByCategory(params: { startDate: string; endDate: string }) {
  return useQuery({
    queryKey: financialKeys.expensesByCategory(params),
    queryFn: () => financialApi.getExpensesByCategory(params),
    enabled: !!params.startDate && !!params.endDate,
    staleTime: 15 * 60 * 1000,
  })
}

export function useRevenueByCategory(params: { startDate: string; endDate: string }) {
  return useQuery({
    queryKey: financialKeys.revenueByCategory(params),
    queryFn: () => financialApi.getRevenueByCategory(params),
    enabled: !!params.startDate && !!params.endDate,
    staleTime: 15 * 60 * 1000,
  })
}

export function useMonthlyTrends(params: { startDate: string; endDate: string }) {
  return useQuery({
    queryKey: financialKeys.monthlyTrends(params),
    queryFn: () => financialApi.getMonthlyTrends(params),
    enabled: !!params.startDate && !!params.endDate,
    staleTime: 15 * 60 * 1000,
  })
}

// Budget hooks
export function useBudgets(params?: PaginationQuery) {
  return useQuery({
    queryKey: [...financialKeys.budgets(), params],
    queryFn: () => financialApi.getBudgets(params),
    staleTime: 10 * 60 * 1000,
  })
}

export function useCreateBudget() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: {
      name: string
      period: 'MONTHLY' | 'QUARTERLY' | 'YEARLY'
      startDate: string
      endDate: string
      categories: Array<{
        categoryId: string
        budgetAmount: number
      }>
    }) => financialApi.createBudget(data),
    onSuccess: (newBudget) => {
      queryClient.invalidateQueries({ queryKey: financialKeys.budgets() })
      queryClient.setQueryData(financialKeys.budget(newBudget.id), newBudget)
    },
    onError: (error) => {
      console.error("Failed to create budget:", error)
    },
  })
}
