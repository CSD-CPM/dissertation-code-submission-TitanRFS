"use client"

import { useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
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
import { financialApi, type CreateAccountRequest } from "@/lib/api/financial"
import { useCreateAccount } from "@/lib/hooks/use-financial"
import { Loader2 } from "lucide-react"

const accountFormSchema = z.object({
  name: z.string().min(1, "Account name is required").max(100, "Name must be less than 100 characters"),
  type: z.enum(["CASH", "BANK", "ASSET", "LIABILITY", "REVENUE", "EXPENSE", "EQUITY"], {
    required_error: "Please select an account type"
  }),
  subtype: z.string().max(50, "Subtype must be less than 50 characters").optional(),
  currency: z.string().min(3, "Currency code is required (e.g., USD)").max(3, "Currency must be 3 characters").optional(),
  description: z.string().max(500, "Description must be less than 500 characters").optional(),
  initialBalance: z.number().min(0, "Initial balance must be positive").optional(),
})

type AccountFormValues = z.infer<typeof accountFormSchema>

interface AddAccountFormProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess?: () => void
}

export function AddAccountForm({ open, onOpenChange, onSuccess }: AddAccountFormProps) {
  const createAccountMutation = useCreateAccount()

  const form = useForm<AccountFormValues>({
    resolver: zodResolver(accountFormSchema),
    defaultValues: {
      name: "",
      type: "CASH",
      subtype: "",
      currency: "USD",
      description: "",
      initialBalance: 0,
    },
  })

  const onSubmit = async (values: AccountFormValues) => {
    // Clean up metadata by removing undefined values
    const metadata: Record<string, any> = {}
    if (values.subtype) metadata.subtype = values.subtype
    if (values.initialBalance !== undefined && values.initialBalance !== 0) {
      metadata.initialBalance = values.initialBalance
    }

    const createData: CreateAccountRequest = {
      name: values.name,
      type: values.type,
      description: values.description || undefined,
      currency: values.currency || undefined,
      ...(Object.keys(metadata).length > 0 && { metadata })
    }

    createAccountMutation.mutate(createData, {
      onSuccess: () => {
        form.reset()
        onOpenChange(false)
        onSuccess?.()
      },
      onError: (error) => {
        console.error("Failed to create account:", error)
        console.error("Error response:", (error as any).response?.data)
        console.error("Full error details:", JSON.stringify((error as any).response?.data, null, 2))
        console.error("Error status:", (error as any).response?.status)
        console.error("Sent data:", createData)
        // TODO: Add toast notification for error
      }
    })
  }

  const accountTypes = [
    { value: "CASH", label: "Cash", description: "Cash on hand, petty cash, etc." },
    { value: "BANK", label: "Bank", description: "Checking accounts, savings accounts, etc." },
    { value: "ASSET", label: "Asset", description: "Inventory, equipment, property, etc." },
    { value: "LIABILITY", label: "Liability", description: "Loans, accounts payable, etc." },
    { value: "REVENUE", label: "Revenue", description: "Sales income, service revenue, etc." },
    { value: "EXPENSE", label: "Expense", description: "Operating costs, supplies, etc." },
    { value: "EQUITY", label: "Equity", description: "Owner's equity, retained earnings, etc." },
  ]

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Add New Account</DialogTitle>
          <DialogDescription>
            Create a new account to track your farm's financial transactions.
          </DialogDescription>
        </DialogHeader>
        
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }: { field: any }) => (
                <FormItem>
                  <FormLabel>Account Name</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g., Main Checking Account" {...field} />
                  </FormControl>
                  <FormDescription>
                    Choose a descriptive name for this account
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="type"
              render={({ field }: { field: any }) => (
                <FormItem>
                  <FormLabel>Account Type</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select account type" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {accountTypes.map((type) => (
                        <SelectItem key={type.value} value={type.value}>
                          <div className="flex flex-col">
                            <span className="font-medium">{type.label}</span>
                            <span className="text-xs text-muted-foreground">{type.description}</span>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="subtype"
              render={({ field }: { field: any }) => (
                <FormItem>
                  <FormLabel>Subtype (Optional)</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g., Checking, Savings, Equipment" {...field} />
                  </FormControl>
                  <FormDescription>
                    Subcategory for more specific classification
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="currency"
                render={({ field }: { field: any }) => (
                  <FormItem>
                    <FormLabel>Currency (Optional)</FormLabel>
                    <FormControl>
                      <Input placeholder="USD" {...field} />
                    </FormControl>
                    <FormDescription>
                      3-letter currency code (e.g., USD, EUR)
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

                              <FormField
                control={form.control}
                name="initialBalance"
                render={({ field }: { field: any }) => (
                  <FormItem>
                    <FormLabel>Initial Balance (Optional)</FormLabel>
                    <FormControl>
                      <Input 
                        type="number" 
                        step="0.01"
                        placeholder="0.00" 
                        {...field}
                        onChange={(e) => field.onChange(e.target.value ? parseFloat(e.target.value) : undefined)}
                      />
                    </FormControl>
                    <FormDescription>
                      Optional initial balance (stored as metadata)
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="description"
              render={({ field }: { field: any }) => (
                <FormItem>
                  <FormLabel>Description (Optional)</FormLabel>
                  <FormControl>
                    <Textarea 
                      placeholder="Additional details about this account..."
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
                disabled={createAccountMutation.isPending}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={createAccountMutation.isPending}>
                {createAccountMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Create Account
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
