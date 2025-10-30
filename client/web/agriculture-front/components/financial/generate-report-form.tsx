"use client"

import { useState } from "react"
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
import { Badge } from "@/components/ui/badge"
import { financialApi } from "@/lib/api/financial"
import { cn } from "@/lib/utils"
import { 
  CalendarIcon, 
  Loader2, 
  BarChart3, 
  TrendingUp, 
  DollarSign, 
  Receipt,
  FileDown 
} from "lucide-react"

const reportFormSchema = z.object({
  type: z.enum(["balance-sheet", "income-statement", "cash-flow", "expenses-by-category"], {
    required_error: "Please select a report type"
  }),
  startDate: z.date({
    required_error: "Please select a start date"
  }).optional(),
  endDate: z.date({
    required_error: "Please select an end date"
  }).optional(),
  date: z.date({
    required_error: "Please select a date"
  }).optional(),
}).refine((data) => {
  // For reports that need date range
  if (["income-statement", "cash-flow", "expenses-by-category"].includes(data.type)) {
    return data.startDate && data.endDate && data.endDate > data.startDate
  }
  // For balance sheet that needs single date
  if (data.type === "balance-sheet") {
    return data.date
  }
  return true
}, {
  message: "Please provide required date(s) for the selected report type",
  path: ["startDate"],
})

type ReportFormValues = z.infer<typeof reportFormSchema>

interface GenerateReportFormProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess?: (reportData: any, reportType: string) => void
}

export function GenerateReportForm({ open, onOpenChange, onSuccess }: GenerateReportFormProps) {
  const [isLoading, setIsLoading] = useState(false)

  const form = useForm<ReportFormValues>({
    resolver: zodResolver(reportFormSchema),
    defaultValues: {
      type: "income-statement",
      startDate: new Date(new Date().setMonth(new Date().getMonth() - 1)),
      endDate: new Date(),
      date: new Date(),
    },
  })

  const selectedType = form.watch("type")

  const reportTypes = [
    {
      value: "balance-sheet",
      label: "Balance Sheet",
      description: "Assets, liabilities, and equity at a specific date",
      icon: <BarChart3 className="h-4 w-4" />,
      needsDateRange: false,
      needsSingleDate: true,
    },
    {
      value: "income-statement",
      label: "Income Statement",
      description: "Revenue and expenses for a period",
      icon: <TrendingUp className="h-4 w-4" />,
      needsDateRange: true,
      needsSingleDate: false,
    },
    {
      value: "cash-flow",
      label: "Cash Flow",
      description: "Cash inflows and outflows for a period",
      icon: <DollarSign className="h-4 w-4" />,
      needsDateRange: true,
      needsSingleDate: false,
    },
    {
      value: "expenses-by-category",
      label: "Expenses by Category",
      description: "Expense breakdown by category for a period",
      icon: <Receipt className="h-4 w-4" />,
      needsDateRange: true,
      needsSingleDate: false,
    },
  ]

  const selectedReportType = reportTypes.find(rt => rt.value === selectedType)

  const onSubmit = async (values: ReportFormValues) => {
    try {
      setIsLoading(true)
      
      let reportData: any

      switch (values.type) {
        case "balance-sheet":
          if (!values.date) throw new Error("Date is required for balance sheet")
          reportData = await financialApi.getBalanceSheet(format(values.date, "yyyy-MM-dd"))
          break
        case "income-statement":
          if (!values.startDate || !values.endDate) throw new Error("Date range is required for income statement")
          reportData = await financialApi.getIncomeStatement(
            format(values.startDate, "yyyy-MM-dd"),
            format(values.endDate, "yyyy-MM-dd")
          )
          break
        case "cash-flow":
          if (!values.startDate || !values.endDate) throw new Error("Date range is required for cash flow")
          reportData = await financialApi.getCashFlow(
            format(values.startDate, "yyyy-MM-dd"),
            format(values.endDate, "yyyy-MM-dd")
          )
          break
        case "expenses-by-category":
          if (!values.startDate || !values.endDate) throw new Error("Date range is required for expenses by category")
          reportData = await financialApi.getExpensesByCategory(
            format(values.startDate, "yyyy-MM-dd"),
            format(values.endDate, "yyyy-MM-dd")
          )
          break
        default:
          throw new Error("Unknown report type")
      }

      onOpenChange(false)
      onSuccess?.(reportData, values.type)
    } catch (error) {
      console.error("Failed to generate report:", error)
      // TODO: Add toast notification for error
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Generate Financial Report</DialogTitle>
          <DialogDescription>
            Create detailed financial reports for analysis and planning.
          </DialogDescription>
        </DialogHeader>
        
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="type"
              render={({ field }: { field: any }) => (
                <FormItem>
                  <FormLabel>Report Type</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select report type" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {reportTypes.map((type) => (
                        <SelectItem key={type.value} value={type.value}>
                          <div className="flex items-center gap-2">
                            {type.icon}
                            <div className="flex flex-col">
                              <span className="font-medium">{type.label}</span>
                              <span className="text-xs text-muted-foreground">{type.description}</span>
                            </div>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Date fields based on report type */}
            {selectedReportType?.needsSingleDate && (
              <FormField
                control={form.control}
                name="date"
                render={({ field }: { field: any }) => (
                  <FormItem>
                    <FormLabel>Report Date</FormLabel>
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
                          disabled={(date) =>
                            date > new Date() || date < new Date("1900-01-01")
                          }
                          defaultMonth={field.value || new Date()}
                        />
                      </PopoverContent>
                    </Popover>
                    <FormDescription>
                      The date for which to generate the balance sheet
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            {selectedReportType?.needsDateRange && (
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="startDate"
                  render={({ field }: { field: any }) => (
                    <FormItem>
                      <FormLabel>Start Date</FormLabel>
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
                                <span>Pick start date</span>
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

                <FormField
                  control={form.control}
                  name="endDate"
                  render={({ field }: { field: any }) => (
                    <FormItem>
                      <FormLabel>End Date</FormLabel>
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
                                <span>Pick end date</span>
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
            )}

            {/* Report Summary */}
            {selectedReportType && (
              <div className="rounded-lg border p-4 bg-muted/50">
                <div className="flex items-center gap-2 mb-2">
                  {selectedReportType.icon}
                  <h4 className="font-medium">{selectedReportType.label}</h4>
                </div>
                <p className="text-sm text-muted-foreground mb-3">
                  {selectedReportType.description}
                </p>
                <div className="flex flex-wrap gap-2">
                  <Badge variant="outline">
                    {selectedReportType.needsDateRange ? "Period Report" : "Point-in-Time Report"}
                  </Badge>
                  {selectedReportType.needsDateRange && form.watch("startDate") && form.watch("endDate") && (
                    <Badge variant="outline">
                      {Math.ceil((form.watch("endDate")!.getTime() - form.watch("startDate")!.getTime()) / (1000 * 60 * 60 * 24))} days
                    </Badge>
                  )}
                </div>
              </div>
            )}

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={isLoading}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isLoading}>
                {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                <FileDown className="mr-2 h-4 w-4" />
                Generate Report
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
