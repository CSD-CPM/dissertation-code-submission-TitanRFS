"use client"

import { useState } from "react"
import Link from "next/link"
import { useFinancialOverviewData, useDeleteAccount, useDeleteCategory, useDeleteTransaction } from "@/lib/hooks/use-financial"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Progress } from "@/components/ui/progress"
import {
  AddAccountForm,
  AddTransactionForm,
  AddCategoryForm,
  CreateBudgetForm,
  GenerateReportForm,
} from "@/components/financial"
import {
  DollarSign,
  Plus,
  TrendingUp,
  TrendingDown,
  CreditCard,
  PiggyBank,
  Receipt,
  BarChart3,
  Calendar,
  ArrowUpRight,
  ArrowDownRight,
  Trash2,
} from "lucide-react"

export function FinancialOverview() {
  const { accounts, transactions, categories, isLoading: loading, error, refetch } = useFinancialOverviewData()
  
  // Delete mutations
  const deleteAccountMutation = useDeleteAccount()
  const deleteCategoryMutation = useDeleteCategory()
  const deleteTransactionMutation = useDeleteTransaction()
  
  // Dialog state management
  const [showAddAccount, setShowAddAccount] = useState(false)
  const [showAddTransaction, setShowAddTransaction] = useState(false)
  const [showAddCategory, setShowAddCategory] = useState(false)
  const [showCreateBudget, setShowCreateBudget] = useState(false)
  const [showGenerateReport, setShowGenerateReport] = useState(false)

  // Handle form success - refresh data
  const handleFormSuccess = () => {
    refetch()
  }

  // Handle report generation
  const handleReportGenerated = (reportData: any, reportType: string) => {
    console.log("Report generated:", reportType, reportData)
    // TODO: Handle report display/download
  }

  // Delete handlers
  const handleDeleteAccount = (accountId: string, accountName: string) => {
    if (window.confirm(`Are you sure you want to delete the account "${accountName}"? This action cannot be undone.\n\nNote: Accounts with transactions cannot be deleted.`)) {
      deleteAccountMutation.mutate(accountId, {
        onSuccess: () => {
          refetch()
        },
        onError: (error) => {
          console.error("Failed to delete account:", error)
          console.error("Error response:", (error as any).response?.data)
          console.error("Full error details:", JSON.stringify((error as any).response?.data, null, 2))
          console.error("Error status:", (error as any).response?.status)
          
          const errorMessage = (error as any).response?.data?.error?.message
          if (errorMessage?.includes('existing transactions')) {
            alert(`Cannot delete account "${accountName}" because it has associated transactions. Please delete all transactions for this account first.`)
          } else {
            alert(`Failed to delete account: ${errorMessage || "Please try again."}`)
          }
        }
      })
    }
  }

  const handleDeleteCategory = (categoryId: string, categoryName: string) => {
    if (window.confirm(`Are you sure you want to delete the category "${categoryName}"? This action cannot be undone.`)) {
      deleteCategoryMutation.mutate(categoryId, {
        onSuccess: () => {
          refetch()
        },
        onError: (error) => {
          console.error("Failed to delete category:", error)
          console.error("Error response:", (error as any).response?.data)
          console.error("Full error details:", JSON.stringify((error as any).response?.data, null, 2))
          console.error("Error status:", (error as any).response?.status)
          const errorMessage = (error as any).response?.data?.error?.message || "Failed to delete category. Please try again."
          alert(`Failed to delete category: ${errorMessage}`)
        }
      })
    }
  }

  const handleDeleteTransaction = (transactionId: string, description: string) => {
    if (window.confirm(`Are you sure you want to delete the transaction "${description}"? This action cannot be undone.`)) {
      deleteTransactionMutation.mutate(transactionId, {
        onSuccess: () => {
          refetch()
        },
        onError: (error) => {
          console.error("Failed to delete transaction:", error)
          console.error("Error response:", (error as any).response?.data)
          console.error("Full error details:", JSON.stringify((error as any).response?.data, null, 2))
          console.error("Error status:", (error as any).response?.status)
          const errorMessage = (error as any).response?.data?.error?.message || "Failed to delete transaction. Please try again."
          alert(`Failed to delete transaction: ${errorMessage}`)
        }
      })
    }
  }

  const getAccountTypeColor = (type: string) => {
    switch (type.toLowerCase()) {
      case "asset":
      case "cash":
      case "bank":
        return "bg-green-100 text-green-800"
      case "liability":
        return "bg-red-100 text-red-800"
      case "income":
      case "revenue":
        return "bg-blue-100 text-blue-800"
      case "expense":
        return "bg-orange-100 text-orange-800"
      case "equity":
        return "bg-purple-100 text-purple-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  const getAccountTypeIcon = (type: string) => {
    switch (type.toLowerCase()) {
      case "asset":
      case "cash":
      case "bank":
        return <PiggyBank className="h-4 w-4" />
      case "liability":
        return <CreditCard className="h-4 w-4" />
      case "income":
      case "revenue":
        return <TrendingUp className="h-4 w-4" />
      case "expense":
        return <TrendingDown className="h-4 w-4" />
      default:
        return <DollarSign className="h-4 w-4" />
    }
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <Skeleton className="h-8 w-48" />
            <Skeleton className="h-4 w-64 mt-2" />
          </div>
          <Skeleton className="h-10 w-32" />
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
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

  const totalAssets = accounts.filter((a) => {
    const type = a.type.toLowerCase()
    return type === "asset" || type === "cash" || type === "bank"
  }).reduce((sum, a) => sum + (Number(a.balance) || 0), 0)
  
  const totalLiabilities = accounts.filter((a) => a.type.toLowerCase() === "liability").reduce((sum, a) => sum + (Number(a.balance) || 0), 0)
  
  const totalIncome = accounts.filter((a) => {
    const type = a.type.toLowerCase()
    return type === "income" || type === "revenue"
  }).reduce((sum, a) => sum + (Number(a.balance) || 0), 0)
  
  const totalExpenses = accounts.filter((a) => a.type.toLowerCase() === "expense").reduce((sum, a) => sum + (Number(a.balance) || 0), 0)
  const netWorth = totalAssets - totalLiabilities
  const netIncome = totalIncome - totalExpenses

  const recentTransactions = transactions.slice(0, 10)
  const thisMonthTransactions = transactions.filter((t) => {
    const transactionDate = new Date(t.date)
    const now = new Date()
    return transactionDate.getMonth() === now.getMonth() && transactionDate.getFullYear() === now.getFullYear()
  })

  // Calculate monthly income and expenses from actual transactions this month
  const monthlyIncome = thisMonthTransactions
    .filter(t => t.type === "INCOME")
    .reduce((sum, t) => sum + (Number(t.amount) || 0), 0)

  const monthlyExpenses = thisMonthTransactions
    .filter(t => t.type === "EXPENSE") 
    .reduce((sum, t) => sum + (Number(t.amount) || 0), 0)

  // Calculate total income and expenses from ALL transactions (for reports)
  const totalTransactionIncome = transactions
    .filter(t => t.type === "INCOME")
    .reduce((sum, t) => sum + (Number(t.amount) || 0), 0)

  const totalTransactionExpenses = transactions
    .filter(t => t.type === "EXPENSE")
    .reduce((sum, t) => sum + (Number(t.amount) || 0), 0)

  // Calculate actual net income from transactions
  const actualNetIncome = totalTransactionIncome - totalTransactionExpenses

  // Calculate operating cash flow (income transactions minus expense transactions)
  const operatingCashFlow = totalTransactionIncome - totalTransactionExpenses

  // Calculate investing cash flow (asset purchases/sales)
  const investingCashFlow = transactions
    .filter(t => t.description && t.description.toLowerCase().includes('asset'))
    .reduce((sum, t) => sum + (t.type === "EXPENSE" ? -(Number(t.amount) || 0) : (Number(t.amount) || 0)), 0)

  // Net cash flow
  const netCashFlow = operatingCashFlow + investingCashFlow

  // Calculate category statistics
  const getCategoryStats = (categoryId: string) => {
    const categoryTransactions = transactions.filter(t => t.categoryId === categoryId)
    const total = categoryTransactions.reduce((sum, t) => sum + (Number(t.amount) || 0), 0)
    const count = categoryTransactions.length
    const thisMonthTotal = thisMonthTransactions
      .filter(t => t.categoryId === categoryId)
      .reduce((sum, t) => sum + (Number(t.amount) || 0), 0)
    
    return { total, count, thisMonthTotal }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Financial Management</h2>
          <p className="text-muted-foreground">Track your farm's financial performance and cash flow</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => setShowAddTransaction(true)}>
            <Receipt className="mr-2 h-4 w-4" />
            Add Transaction
          </Button>
          <Button size="sm" onClick={() => setShowGenerateReport(true)}>
            <BarChart3 className="mr-2 h-4 w-4" />
            Generate Report
          </Button>
        </div>
      </div>

      {error && (
        <div className="rounded-md bg-destructive/15 p-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-destructive">
              {error ? (error instanceof Error ? error.message : String(error)) : "Failed to load financial data"}
            </p>
            <Button variant="outline" size="sm" onClick={() => refetch()}>
              Retry
            </Button>
          </div>
        </div>
      )}

      {/* Financial Overview Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Assets</CardTitle>
            <PiggyBank className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${Number(totalAssets).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
            <p className="text-xs text-muted-foreground">
              {accounts.filter((a) => {
                const type = a.type.toLowerCase()
                return type === "asset" || type === "cash" || type === "bank"
              }).length} accounts
            </p>
            <Progress value={75} className="mt-2" />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Net Worth</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${Number(netWorth).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
            <p className="text-xs text-muted-foreground">
              {netWorth > 0 ? "+" : ""}
              {totalAssets > 0 ? ((netWorth / totalAssets) * 100).toFixed(1) : "0.0"}% of assets
            </p>
            <Progress value={netWorth > 0 ? 85 : 15} className="mt-2" />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Monthly Income</CardTitle>
            <ArrowUpRight className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${Number(monthlyIncome).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
            <p className="text-xs text-muted-foreground">this month</p>
            <Progress value={65} className="mt-2" />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Monthly Expenses</CardTitle>
            <ArrowDownRight className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${Number(monthlyExpenses).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
            <p className="text-xs text-muted-foreground">this month</p>
            <Progress value={45} className="mt-2" />
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="accounts" className="space-y-4">
        <TabsList>
          <TabsTrigger value="accounts">Accounts</TabsTrigger>
          <TabsTrigger value="transactions">Transactions</TabsTrigger>
          <TabsTrigger value="categories">Categories</TabsTrigger>
          <TabsTrigger value="reports">Reports</TabsTrigger>
        </TabsList>

        <TabsContent value="accounts" className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold">Chart of Accounts</h3>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => setShowAddCategory(true)}>
                <Plus className="mr-2 h-4 w-4" />
                Add Category
              </Button>
              <Button size="sm" onClick={() => setShowAddAccount(true)}>
                <Plus className="mr-2 h-4 w-4" />
                Add Account
              </Button>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {accounts.map((account) => (
              <Card key={account.id} className="hover:shadow-md transition-shadow">
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-2">
                      {getAccountTypeIcon(account.type)}
                      <div>
                        <CardTitle className="text-lg">{account.name}</CardTitle>
                        <CardDescription>{account.description || "No description"}</CardDescription>
                      </div>
                    </div>
                    <Badge className={getAccountTypeColor(account.type)}>{account.type.toLowerCase()}</Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-sm font-medium">Balance:</span>
                      <span className="text-lg font-bold">
                        ${Number(account.balance).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} {account.currency}
                      </span>
                    </div>
                    <div className="flex justify-between items-center text-sm text-muted-foreground">
                      <span>Status:</span>
                      <Badge variant={account.isActive ? "default" : "secondary"}>
                        {account.isActive ? "Active" : "Inactive"}
                      </Badge>
                    </div>
                    {account.subtype && (
                      <div className="flex justify-between items-center text-sm text-muted-foreground">
                        <span>Subtype:</span>
                        <span>{account.subtype}</span>
                      </div>
                    )}
                    <div className="pt-2 space-y-2">
                      <Button asChild variant="outline" className="w-full bg-transparent">
                        <Link href={`/financial/accounts/${account.id}`}>View Details</Link>
                      </Button>
                      <Button 
                        variant="destructive" 
                        size="sm" 
                        className="w-full"
                        onClick={() => handleDeleteAccount(account.id, account.name)}
                        disabled={deleteAccountMutation.isPending}
                      >
                        <Trash2 className="mr-2 h-4 w-4" />
                        Delete Account
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {accounts.length === 0 && (
            <div className="text-center py-12">
              <DollarSign className="mx-auto h-12 w-12 text-muted-foreground" />
              <h3 className="mt-4 text-lg font-semibold">No accounts found</h3>
              <p className="text-muted-foreground">Create your first account to start tracking finances.</p>
              <Button className="mt-4" onClick={() => setShowAddAccount(true)}>
                <Plus className="mr-2 h-4 w-4" />
                Add Account
              </Button>
            </div>
          )}
        </TabsContent>

        <TabsContent value="transactions" className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold">Recent Transactions</h3>
            <div className="flex gap-2">
              <Button variant="outline" size="sm">
                <Calendar className="mr-2 h-4 w-4" />
                Filter
              </Button>
              <Button size="sm" onClick={() => setShowAddTransaction(true)}>
                <Plus className="mr-2 h-4 w-4" />
                Add Transaction
              </Button>
            </div>
          </div>

          <div className="space-y-4">
            {recentTransactions.map((transaction) => (
              <Card key={transaction.id}>
                <CardContent className="pt-6">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      {transaction.type === "INCOME" ? (
                        <ArrowUpRight className="h-4 w-4 text-green-600" />
                      ) : (
                        <ArrowDownRight className="h-4 w-4 text-red-600" />
                      )}
                      <div>
                        <h4 className="font-medium">{transaction.description}</h4>
                        <div className="flex items-center gap-4 text-sm text-muted-foreground">
                          <span>{new Date(transaction.date).toLocaleDateString()}</span>
                          <span>Account: {accounts.find(acc => acc.id === transaction.accountId)?.name || 'Unknown'}</span>
                          {transaction.referenceType && <span>Ref: {transaction.referenceType}</span>}
                        </div>
                        {transaction.receipt && <p className="text-sm text-muted-foreground mt-1">{transaction.receipt}</p>}
                      </div>
                    </div>
                    <div className="text-right flex items-center gap-2">
                      <div>
                        <div
                          className={`text-lg font-bold ${
                            transaction.type === "INCOME" ? "text-green-600" : "text-red-600"
                          }`}
                        >
                          {transaction.type === "INCOME" ? "+" : "-"}${Number(transaction.amount).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </div>
                        <Badge variant="outline" className="text-xs">
                          {transaction.type}
                        </Badge>
                      </div>
                      <Button 
                        variant="destructive" 
                        size="sm"
                        onClick={() => handleDeleteTransaction(transaction.id, transaction.description)}
                        disabled={deleteTransactionMutation.isPending}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {recentTransactions.length === 0 && (
            <div className="text-center py-12">
              <Receipt className="mx-auto h-12 w-12 text-muted-foreground" />
              <h3 className="mt-4 text-lg font-semibold">No transactions found</h3>
              <p className="text-muted-foreground">Start recording your financial transactions.</p>
              <Button className="mt-4" onClick={() => setShowAddTransaction(true)}>
                <Plus className="mr-2 h-4 w-4" />
                Add Transaction
              </Button>
            </div>
          )}
        </TabsContent>

        <TabsContent value="categories" className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold">Categories</h3>
            <Button size="sm" onClick={() => setShowAddCategory(true)}>
              <Plus className="mr-2 h-4 w-4" />
              Add Category
            </Button>
          </div>

          {/* Category Summary */}
          {categories.length > 0 && (
            <div className="grid gap-4 md:grid-cols-3">
              <Card>
                <CardContent className="pt-6">
                  <div className="text-center">
                    <div className="text-2xl font-bold text-green-600">
                      ${Number(categories
                        .filter(c => c.type === "INCOME")
                        .reduce((sum, c) => sum + getCategoryStats(c.id).total, 0))
                        .toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </div>
                    <div className="text-sm text-muted-foreground">Total Income by Categories</div>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-6">
                  <div className="text-center">
                    <div className="text-2xl font-bold text-red-600">
                      ${Number(categories
                        .filter(c => c.type === "EXPENSE")
                        .reduce((sum, c) => sum + getCategoryStats(c.id).total, 0))
                        .toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </div>
                    <div className="text-sm text-muted-foreground">Total Expenses by Categories</div>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-6">
                  <div className="text-center">
                    <div className="text-2xl font-bold text-blue-600">
                      {transactions.filter(t => t.categoryId).length}
                    </div>
                    <div className="text-sm text-muted-foreground">Categorized Transactions</div>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {categories.map((category) => {
              const stats = getCategoryStats(category.id)
              return (
                <Card key={category.id} className="hover:shadow-md transition-shadow">
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-2">
                        {category.type === "INCOME" ? (
                          <TrendingUp className="h-4 w-4 text-green-600" />
                        ) : (
                          <TrendingDown className="h-4 w-4 text-red-600" />
                        )}
                        <div>
                          <CardTitle className="text-lg">{category.name}</CardTitle>
                          <CardDescription>{category.description || "No description"}</CardDescription>
                        </div>
                      </div>
                      <Badge className={
                        category.type === "INCOME" 
                          ? "bg-green-100 text-green-800" 
                          : "bg-red-100 text-red-800"
                      }>
                        {category.type.toLowerCase()}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {/* Financial Stats */}
                      <div className="grid grid-cols-2 gap-4">
                        <div className="text-center">
                          <div className="text-lg font-bold text-gray-900">
                            ${Number(stats.total).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </div>
                          <div className="text-xs text-muted-foreground">Total All Time</div>
                        </div>
                        <div className="text-center">
                          <div className="text-lg font-bold text-blue-600">
                            ${Number(stats.thisMonthTotal).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </div>
                          <div className="text-xs text-muted-foreground">This Month</div>
                        </div>
                      </div>
                      
                      <div className="flex justify-between items-center text-sm">
                        <span className="text-muted-foreground">Transactions:</span>
                        <span className="font-medium">{stats.count} total</span>
                      </div>

                      <div className="flex justify-between items-center text-sm text-muted-foreground">
                        <span>Status:</span>
                        <Badge variant={category.isActive ? "default" : "secondary"}>
                          {category.isActive ? "Active" : "Inactive"}
                        </Badge>
                      </div>

                      <div className="pt-2 space-y-2">
                        <Button variant="outline" className="w-full bg-transparent" size="sm">
                          View Details
                        </Button>
                        <Button 
                          variant="destructive" 
                          size="sm" 
                          className="w-full"
                          onClick={() => handleDeleteCategory(category.id, category.name)}
                          disabled={deleteCategoryMutation.isPending}
                        >
                          <Trash2 className="mr-2 h-4 w-4" />
                          Delete Category
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )
            })}
          </div>

          {categories.length === 0 && (
            <div className="text-center py-12">
              <Receipt className="mx-auto h-12 w-12 text-muted-foreground" />
              <h3 className="mt-4 text-lg font-semibold">No categories found</h3>
              <p className="text-muted-foreground">Create your first category to organize your transactions.</p>
              <Button className="mt-4" onClick={() => setShowAddCategory(true)}>
                <Plus className="mr-2 h-4 w-4" />
                Add Category
              </Button>
            </div>
          )}
        </TabsContent>

        <TabsContent value="reports" className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold">Financial Reports</h3>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => setShowCreateBudget(true)}>
                <Plus className="mr-2 h-4 w-4" />
                Create Budget
              </Button>
              <Button size="sm" onClick={() => setShowGenerateReport(true)}>
                <BarChart3 className="mr-2 h-4 w-4" />
                Generate Report
              </Button>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <Card className="hover:shadow-md transition-shadow cursor-pointer">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BarChart3 className="h-5 w-5" />
                  Balance Sheet
                </CardTitle>
                <CardDescription>Assets, liabilities, and equity overview</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Total Assets:</span>
                    <span className="font-medium">${Number(totalAssets).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span>Total Liabilities:</span>
                    <span className="font-medium">${Number(totalLiabilities).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                  </div>
                  <div className="flex justify-between text-sm font-bold border-t pt-2">
                    <span>Net Worth:</span>
                    <span>${Number(netWorth).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="hover:shadow-md transition-shadow cursor-pointer">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="h-5 w-5" />
                  Income Statement
                </CardTitle>
                <CardDescription>Revenue and expenses for the period</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Total Income:</span>
                    <span className="font-medium text-green-600">${Number(totalTransactionIncome).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span>Total Expenses:</span>
                    <span className="font-medium text-red-600">${Number(totalTransactionExpenses).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                  </div>
                  <div className="flex justify-between text-sm font-bold border-t pt-2">
                    <span>Net Income:</span>
                    <span className={actualNetIncome >= 0 ? "text-green-600" : "text-red-600"}>
                      ${Number(actualNetIncome).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="hover:shadow-md transition-shadow cursor-pointer">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <DollarSign className="h-5 w-5" />
                  Cash Flow
                </CardTitle>
                <CardDescription>Cash inflows and outflows</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Operating Cash Flow:</span>
                    <span className="font-medium">${Number(operatingCashFlow).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span>Investing Cash Flow:</span>
                    <span className="font-medium">${Number(investingCashFlow).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                  </div>
                  <div className="flex justify-between text-sm font-bold border-t pt-2">
                    <span>Net Cash Flow:</span>
                    <span>${Number(netCashFlow).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="hover:shadow-md transition-shadow cursor-pointer">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Receipt className="h-5 w-5" />
                  Profit & Loss
                </CardTitle>
                <CardDescription>Detailed profit and loss analysis</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Gross Profit:</span>
                    <span className="font-medium">${Number(totalTransactionIncome).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span>Operating Expenses:</span>
                    <span className="font-medium">${Number(totalTransactionExpenses).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                  </div>
                  <div className="flex justify-between text-sm font-bold border-t pt-2">
                    <span>Net Profit:</span>
                    <span className={actualNetIncome >= 0 ? "text-green-600" : "text-red-600"}>
                      ${Number(actualNetIncome).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>

      {/* Form Dialogs */}
      <AddAccountForm 
        open={showAddAccount} 
        onOpenChange={setShowAddAccount}
        onSuccess={handleFormSuccess}
      />
      
      <AddTransactionForm 
        open={showAddTransaction} 
        onOpenChange={setShowAddTransaction}
        onSuccess={handleFormSuccess}
      />
      
      <AddCategoryForm 
        open={showAddCategory} 
        onOpenChange={setShowAddCategory}
        onSuccess={handleFormSuccess}
      />
      
      <CreateBudgetForm 
        open={showCreateBudget} 
        onOpenChange={setShowCreateBudget}
        onSuccess={handleFormSuccess}
      />
      
      <GenerateReportForm 
        open={showGenerateReport} 
        onOpenChange={setShowGenerateReport}
        onSuccess={handleReportGenerated}
      />
    </div>
  )
}
