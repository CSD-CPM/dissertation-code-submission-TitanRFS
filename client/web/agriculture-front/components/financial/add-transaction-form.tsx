"use client"

import { useState, useEffect } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
import { format } from "date-fns"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "../ui/form"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Calendar } from "../ui/calendar"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { 
  financialApi, 
  type CreateTransactionRequest, 
  type Account,
  type Category 
} from "@/lib/api/financial"
import { useCreateTransaction } from "@/lib/hooks/use-financial"
import { cn } from "@/lib/utils"
import { CalendarIcon, Loader2 } from "lucide-react"

const createTransactionFormSchema = (accounts: Account[]) => z.object({
  accountId: z.string().min(1, "Please select an account"),
  categoryId: z.string().optional(),
  type: z.enum(["INCOME", "EXPENSE"], {
    required_error: "Please select transaction type"
  }),
  amount: z.number().min(0.01, "Amount must be greater than 0"),
  description: z.string().min(1, "Description is required").max(200, "Description must be less than 200 characters"),
  referenceType: z.string().max(50, "Reference type must be less than 50 characters").optional(),
  referenceId: z.string().max(100, "Reference ID must be less than 100 characters").optional(),
  date: z.date({
    required_error: "Please select a date"
  }),
  receipt: z.string().max(500, "Receipt notes must be less than 500 characters").optional(),
}).superRefine((data, ctx) => {
  // Balance validation for expense transactions
  if (data.type === "EXPENSE" && data.accountId && data.amount) {
    const account = accounts.find(acc => acc.id === data.accountId)
    if (account && data.amount > account.balance) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["amount"],
        message: `Insufficient balance. Available: $${account.balance.toLocaleString()}`,
      })
    }
  }
})

type TransactionFormValues = z.infer<ReturnType<typeof createTransactionFormSchema>>

interface AddTransactionFormProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess?: () => void
  defaultAccountId?: string
}

export function AddTransactionForm({ open, onOpenChange, onSuccess, defaultAccountId }: AddTransactionFormProps) {
  const createTransactionMutation = useCreateTransaction()
  const [accounts, setAccounts] = useState<Account[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [loadingData, setLoadingData] = useState(false)

  const form = useForm<TransactionFormValues>({
    resolver: zodResolver(createTransactionFormSchema(accounts)),
    defaultValues: {
      accountId: defaultAccountId || "",
      categoryId: "",
      type: "INCOME",
      amount: 0,
      description: "",
      referenceType: "",
      referenceId: "",
      date: new Date(),
      receipt: "",
    },
  })

  // Update form resolver when accounts change to enable balance validation
  useEffect(() => {
    form.clearErrors()
    form.trigger() // Re-validate with new account data
  }, [accounts, form])

  // Watch for transaction type changes and clear category if it doesn't match
  const watchedType = form.watch("type")
  const watchedCategoryId = form.watch("categoryId")
  const watchedAccountId = form.watch("accountId")
  const watchedAmount = form.watch("amount")
  
  useEffect(() => {
    if (watchedCategoryId && watchedCategoryId !== "none") {
      const selectedCategory = categories.find(cat => cat.id === watchedCategoryId)
      if (selectedCategory && selectedCategory.type !== watchedType) {
        form.setValue("categoryId", "")
      }
    }
  }, [watchedType, watchedCategoryId, categories, form])

  // Get selected account for balance validation
  const selectedAccount = accounts.find(acc => acc.id === watchedAccountId)
  
  // Check if transaction would cause negative balance
  const wouldCauseNegativeBalance = selectedAccount && watchedType === "EXPENSE" && 
    watchedAmount > selectedAccount.balance

  useEffect(() => {
    if (open) {
      loadData()
    }
  }, [open])

  const loadData = async () => {
    try {
      setLoadingData(true)
      const [accountsData, categoriesData] = await Promise.all([
        financialApi.getAccounts({ limit: 100 }),
        financialApi.getCategories({ limit: 100 })
      ])
      setAccounts(accountsData.data)
      setCategories(categoriesData.data)
    } catch (error) {
      console.error("Failed to load accounts and categories:", error)
    } finally {
      setLoadingData(false)
    }
  }

  const onSubmit = async (values: TransactionFormValues) => {
    const createData: CreateTransactionRequest = {
      accountId: values.accountId,
      type: values.type,
      amount: values.amount,
      description: values.description,
      date: format(values.date, "yyyy-MM-dd"),
    }
    
    // Only add optional fields if they have values
    if (values.categoryId && values.categoryId !== "none") {
      createData.categoryId = values.categoryId
    }
    if (values.referenceType) {
      createData.referenceType = values.referenceType
    }
    if (values.referenceId) {
      createData.referenceId = values.referenceId
    }
    if (values.receipt) {
      createData.receipt = values.receipt
    }

    createTransactionMutation.mutate(createData, {
      onSuccess: () => {
        form.reset({
          accountId: defaultAccountId || "",
          categoryId: "",
          type: "INCOME",
          amount: 0,
          description: "",
          referenceType: "",
          referenceId: "",
          date: new Date(),
          receipt: "",
        })
        onOpenChange(false)
        onSuccess?.()
      },
      onError: (error) => {
        console.error("Failed to create transaction:", error)
        console.error("Error response:", (error as any).response?.data)
        console.error("Full error details:", JSON.stringify((error as any).response?.data, null, 2))
        console.error("Error status:", (error as any).response?.status)
        console.error("Sent data:", createData)
        // TODO: Add toast notification for error
      }
    })
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Add New Transaction</DialogTitle>
          <DialogDescription>
            Record a new financial transaction for your farm.
          </DialogDescription>
        </DialogHeader>
        
        {loadingData ? (
          <div className="flex items-center justify-center py-6">
            <Loader2 className="h-6 w-6 animate-spin" />
            <span className="ml-2">Loading accounts and categories...</span>
          </div>
        ) : (
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="accountId"
                  render={({ field }: { field: any }) => (
                    <FormItem>
                      <FormLabel>Account</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select account" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {accounts.map((account) => (
                            <SelectItem key={account.id} value={account.id}>
                              <div className="flex flex-col">
                                <span className="font-medium">{account.name}</span>
                                <span className="text-xs text-muted-foreground">
                                  {account.type.toLowerCase()} • ${account.balance.toLocaleString()}
                                </span>
                              </div>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      {selectedAccount && (
                        <div className="mt-2">
                          <div className="text-sm text-muted-foreground">
                            Available Balance: <span className="font-medium">${selectedAccount.balance.toLocaleString()}</span>
                          </div>
                          {wouldCauseNegativeBalance && (
                            <div className="text-sm text-red-600 mt-1">
                              ⚠️ This transaction would exceed the available balance
                            </div>
                          )}
                        </div>
                      )}
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="type"
                  render={({ field }: { field: any }) => (
                    <FormItem>
                      <FormLabel>Transaction Type</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select type" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="INCOME">
                            <div className="flex flex-col">
                              <span className="font-medium text-green-600">Income</span>
                              <span className="text-xs text-muted-foreground">Money received</span>
                            </div>
                          </SelectItem>
                          <SelectItem value="EXPENSE">
                            <div className="flex flex-col">
                              <span className="font-medium text-red-600">Expense</span>
                              <span className="text-xs text-muted-foreground">Money spent</span>
                            </div>
                          </SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="categoryId"
                render={({ field }: { field: any }) => (
                  <FormItem>
                    <FormLabel>Category (Optional)</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select category" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="none">No Category</SelectItem>
                        {categories
                          .filter((category) => {
                            const transactionType = form.watch("type")
                            return category.type === transactionType
                          })
                          .map((category) => (
                            <SelectItem key={category.id} value={category.id}>
                              <div className="flex flex-col">
                                <span className="font-medium">{category.name}</span>
                                <span className="text-xs text-muted-foreground">
                                  {category.type.toLowerCase()}
                                </span>
                              </div>
                            </SelectItem>
                          ))}
                      </SelectContent>
                    </Select>
                    <FormDescription>
                      Categories are filtered based on transaction type
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="description"
                render={({ field }: { field: any }) => (
                  <FormItem>
                    <FormLabel>Description</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g., Fertilizer purchase" {...field} />
                    </FormControl>
                    <FormDescription>
                      Brief description of the transaction
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="amount"
                  render={({ field }: { field: any }) => (
                    <FormItem>
                      <FormLabel>Amount</FormLabel>
                      <FormControl>
                        <Input 
                          type="number" 
                          step="0.01"
                          placeholder="0.00" 
                          {...field}
                          onChange={(e) => field.onChange(e.target.value ? parseFloat(e.target.value) : 0)}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="date"
                  render={({ field }: { field: any }) => (
                    <FormItem>
                      <FormLabel>Date</FormLabel>
                      <Popover>
                        <PopoverTrigger asChild>
                          <FormControl>
                            <Button
                              variant={"outline"}
                              className={cn(
                                "w-full pl-3 text-left font-normal",
                                !field.value && "text-muted-foreground"
                              )}
                            >
                              {field.value ? (
                                format(field.value, "PPP")
                              ) : (
                                <span>Pick a date</span>
                              )}
                              <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                            </Button>
                          </FormControl>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0" align="start">
                          <Calendar
                            mode="single"
                            selected={field.value}
                            onSelect={(date) => {
                              if (date) {
                                field.onChange(date)
                              }
                            }}
                            disabled={(date: Date) =>
                              date > new Date() || date < new Date("1900-01-01")
                            }
                            defaultMonth={field.value || new Date()}
                          />
                        </PopoverContent>
                      </Popover>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="referenceType"
                  render={({ field }: { field: any }) => (
                    <FormItem>
                      <FormLabel>Reference Type (Optional)</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g., Invoice, Check, Receipt" {...field} />
                      </FormControl>
                      <FormDescription>
                        Type of reference document
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="referenceId"
                  render={({ field }: { field: any }) => (
                    <FormItem>
                      <FormLabel>Reference ID (Optional)</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g., INV-001, CHK-1234" {...field} />
                      </FormControl>
                      <FormDescription>
                        Reference number or ID
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="receipt"
                render={({ field }: { field: any }) => (
                  <FormItem>
                    <FormLabel>Receipt Notes (Optional)</FormLabel>
                    <FormControl>
                      <Textarea 
                        placeholder="Additional notes about receipt or transaction details..."
                        className="resize-none"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => onOpenChange(false)}
                  disabled={createTransactionMutation.isPending}
                >
                  Cancel
                </Button>
                              <Button type="submit" disabled={createTransactionMutation.isPending}>
                {createTransactionMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Add Transaction
              </Button>
              </DialogFooter>
            </form>
          </Form>
        )}
      </DialogContent>
    </Dialog>
  )
}
