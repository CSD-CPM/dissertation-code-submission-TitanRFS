"use client"

import { useState } from "react"
import Link from "next/link"
import { financialApi, type Account, type Transaction } from "@/lib/api/financial"
import { useAccount, useAccountTransactions } from "@/lib/hooks/use-financial"
import { AddTransactionForm } from "./add-transaction-form"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import {
  ArrowLeft,
  DollarSign,
  TrendingUp,
  TrendingDown,
  Calendar,
  Edit,
  Plus,
  ArrowUpRight,
  ArrowDownRight,
} from "lucide-react"

interface AccountDetailsProps {
  accountId: string
}

export function AccountDetails({ accountId }: AccountDetailsProps) {
  const [showAddTransaction, setShowAddTransaction] = useState(false)
  const [showEditAccount, setShowEditAccount] = useState(false)
  
  const { 
    data: account, 
    isLoading: accountLoading, 
    error: accountError,
    refetch: refetchAccount
  } = useAccount(accountId)
  
  const { 
    data: transactionsData, 
    isLoading: transactionsLoading, 
    error: transactionsError,
    refetch: refetchTransactions
  } = useAccountTransactions(accountId, { limit: 50 })

  const transactions = transactionsData?.data || []
  const loading = accountLoading || transactionsLoading
  const error = accountError || transactionsError

  const handleTransactionSuccess = () => {
    refetchTransactions()
    refetchAccount() // Refresh account to update balance
  }

  const getAccountTypeColor = (type: string) => {
    switch (type) {
      case "asset":
        return "bg-green-100 text-green-800"
      case "liability":
        return "bg-red-100 text-red-800"
      case "income":
        return "bg-blue-100 text-blue-800"
      case "expense":
        return "bg-orange-100 text-orange-800"
      case "equity":
        return "bg-purple-100 text-purple-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <Skeleton className="h-10 w-10" />
          <div>
            <Skeleton className="h-8 w-48" />
            <Skeleton className="h-4 w-64 mt-2" />
          </div>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Card key={i}>
              <CardHeader>
                <Skeleton className="h-6 w-32" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-20 w-full" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    )
  }

  if (error || !account) {
    return (
      <div className="text-center py-12">
        <DollarSign className="mx-auto h-12 w-12 text-muted-foreground" />
        <h3 className="mt-4 text-lg font-semibold">Error loading account</h3>
        <p className="text-muted-foreground">
          {error 
            ? (error instanceof Error ? error.message : String(error))
            : "Account not found"
          }
        </p>
        <Button asChild className="mt-4">
          <Link href="/financial">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Financial
          </Link>
        </Button>
      </div>
    )
  }

  const thisMonthTransactions = transactions.filter((t) => {
    const transactionDate = new Date(t.date)
    const now = new Date()
    return transactionDate.getMonth() === now.getMonth() && transactionDate.getFullYear() === now.getFullYear()
  })

  const totalCredits = transactions.filter((t) => t.type === "INCOME").reduce((sum, t) => sum + t.amount, 0)
  const totalDebits = transactions.filter((t) => t.type === "EXPENSE").reduce((sum, t) => sum + t.amount, 0)

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button variant="outline" size="icon" asChild>
          <Link href="/financial">
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <div className="flex-1">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold tracking-tight">{account.name}</h2>
              <p className="text-muted-foreground">{account.description || "No description provided"}</p>
              <div className="flex gap-2 mt-2">
                <Badge className={getAccountTypeColor(account.type)}>{account.type}</Badge>
                <Badge variant={account.isActive ? "default" : "secondary"}>
                  {account.isActive ? "Active" : "Inactive"}
                </Badge>
              </div>
            </div>
            <Button size="sm">
              <Edit className="mr-2 h-4 w-4" />
              Edit Account
            </Button>
          </div>
        </div>
      </div>

      {/* Account Overview */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Current Balance</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              ${account.balance.toLocaleString()} {account.currency}
            </div>
            <p className="text-xs text-muted-foreground">account balance</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Credits</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">${totalCredits.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">all time</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Debits</CardTitle>
            <TrendingDown className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">${totalDebits.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">all time</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">This Month</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{thisMonthTransactions.length}</div>
            <p className="text-xs text-muted-foreground">transactions</p>
          </CardContent>
        </Card>
      </div>

      {/* Account Information */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Account Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="font-medium">Account Type:</span>
                <p className="capitalize">{account.type}</p>
              </div>
              {account.subtype && (
                <div>
                  <span className="font-medium">Subtype:</span>
                  <p>{account.subtype}</p>
                </div>
              )}
              <div>
                <span className="font-medium">Currency:</span>
                <p>{account.currency}</p>
              </div>
              <div>
                <span className="font-medium">Status:</span>
                <p>{account.isActive ? "Active" : "Inactive"}</p>
              </div>
              <div>
                <span className="font-medium">Created:</span>
                <p>{new Date(account.createdAt).toLocaleDateString()}</p>
              </div>
              <div>
                <span className="font-medium">Last Updated:</span>
                <p>{new Date(account.updatedAt).toLocaleDateString()}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <Button className="w-full justify-start bg-transparent" variant="outline">
              <Plus className="mr-2 h-4 w-4" />
              Add Transaction
            </Button>
            <Button className="w-full justify-start bg-transparent" variant="outline">
              <TrendingUp className="mr-2 h-4 w-4" />
              View Reports
            </Button>
            <Button className="w-full justify-start bg-transparent" variant="outline">
              <Calendar className="mr-2 h-4 w-4" />
              Transaction History
            </Button>
            <Button 
              className="w-full justify-start bg-transparent" 
              variant="outline"
              onClick={() => setShowEditAccount(true)}
            >
              <Edit className="mr-2 h-4 w-4" />
              Edit Account
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Recent Transactions */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Recent Transactions</CardTitle>
              <CardDescription>Latest transactions for this account</CardDescription>
            </div>
            <Button size="sm" onClick={() => setShowAddTransaction(true)}>
              <Plus className="mr-2 h-4 w-4" />
              Add Transaction
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {transactions.length === 0 ? (
            <div className="text-center py-8">
              <DollarSign className="mx-auto h-12 w-12 text-muted-foreground" />
              <h3 className="mt-4 text-lg font-semibold">No transactions</h3>
              <p className="text-muted-foreground">No transactions have been recorded for this account.</p>
              <Button className="mt-4" onClick={() => setShowAddTransaction(true)}>
                <Plus className="mr-2 h-4 w-4" />
                Add Transaction
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              {transactions.slice(0, 10).map((transaction) => (
                <div key={transaction.id} className="flex items-center justify-between border-b pb-4 last:border-b-0">
                  <div className="flex items-center gap-3">
                    {transaction.type === "INCOME" ? (
                      <ArrowUpRight className="h-4 w-4 text-green-600" />
                    ) : transaction.type === "EXPENSE" ? (
                      <ArrowDownRight className="h-4 w-4 text-red-600" />
                    ) : (
                      <ArrowUpRight className="h-4 w-4 text-blue-600" />
                    )}
                    <div>
                      <h4 className="font-medium">{transaction.description}</h4>
                      <div className="flex items-center gap-4 text-sm text-muted-foreground">
                        <span>{new Date(transaction.date).toLocaleDateString()}</span>
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div
                      className={`text-lg font-bold ${
                        transaction.type === "INCOME" ? "text-green-600" : transaction.type === "EXPENSE" ? "text-red-600" : "text-blue-600"
                      }`}
                    >
                      {transaction.type === "INCOME" ? "+" : transaction.type === "EXPENSE" ? "-" : ""}${transaction.amount.toLocaleString()}
                    </div>
                    <Badge variant="outline" className="text-xs">
                      {transaction.type}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Transaction Form */}
      <AddTransactionForm
        open={showAddTransaction}
        onOpenChange={setShowAddTransaction}
        onSuccess={handleTransactionSuccess}
        defaultAccountId={accountId}
      />

      {/* TODO: Add EditAccountForm when created */}
      {showEditAccount && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-background p-6 rounded-lg max-w-md w-full mx-4">
            <h3 className="text-lg font-semibold mb-4">Edit Account</h3>
            <p className="text-muted-foreground mb-4">
              Edit account functionality coming soon!
            </p>
            <Button onClick={() => setShowEditAccount(false)}>Close</Button>
          </div>
        </div>
      )}
    </div>
  )
}
