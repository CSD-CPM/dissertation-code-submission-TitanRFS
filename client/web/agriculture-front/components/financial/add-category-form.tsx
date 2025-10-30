"use client"

import { useState, useEffect } from "react"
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
import { 
  financialApi, 
  type CreateCategoryRequest, 
  type Category 
} from "@/lib/api/financial"
import { useCreateCategory } from "@/lib/hooks/use-financial"
import { Loader2 } from "lucide-react"

const categoryFormSchema = z.object({
  name: z.string().min(1, "Category name is required").max(100, "Name must be less than 100 characters"),
  type: z.enum(["INCOME", "EXPENSE"], {
    required_error: "Please select a category type"
  }),
  description: z.string().max(500, "Description must be less than 500 characters").optional(),
  parentId: z.string().optional(),
})

type CategoryFormValues = z.infer<typeof categoryFormSchema>

interface AddCategoryFormProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess?: () => void
}

export function AddCategoryForm({ open, onOpenChange, onSuccess }: AddCategoryFormProps) {
  const createCategoryMutation = useCreateCategory()
  const [parentCategories, setParentCategories] = useState<Category[]>([])
  const [loadingParents, setLoadingParents] = useState(false)

  const form = useForm<CategoryFormValues>({
    resolver: zodResolver(categoryFormSchema),
    defaultValues: {
      name: "",
      type: "EXPENSE",
      description: "",
      parentId: "none",
    },
  })

  const selectedType = form.watch("type")

  useEffect(() => {
    if (open) {
      loadParentCategories()
    }
  }, [open, selectedType])

  const loadParentCategories = async () => {
    try {
      setLoadingParents(true)
      const categoriesData = await financialApi.getCategories({ 
        limit: 100,
        type: selectedType 
      })
      setParentCategories(categoriesData.data.filter((cat: any) => !cat.parentId)) // Only root categories
    } catch (error) {
      console.error("Failed to load parent categories:", error)
    } finally {
      setLoadingParents(false)
    }
  }

  // Reload parent categories when type changes
  useEffect(() => {
    if (selectedType) {
      loadParentCategories()
      form.setValue("parentId", "none") // Reset parent selection when type changes
    }
  }, [selectedType])

  const onSubmit = async (values: CategoryFormValues) => {
    const createData: CreateCategoryRequest = {
      name: values.name,
      type: values.type,
      description: values.description || undefined,
      parentId: values.parentId === "none" ? undefined : values.parentId,
    }

    createCategoryMutation.mutate(createData, {
      onSuccess: () => {
        form.reset({
          name: "",
          type: "EXPENSE",
          description: "",
          parentId: "none",
        })
        onOpenChange(false)
        onSuccess?.()
      },
      onError: (error) => {
        console.error("Failed to create category:", error)
        // TODO: Add toast notification for error
      }
    })
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Add New Category</DialogTitle>
          <DialogDescription>
            Create a new category to organize your financial transactions.
          </DialogDescription>
        </DialogHeader>
        
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }: { field: any }) => (
                <FormItem>
                  <FormLabel>Category Name</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g., Seeds & Planting, Equipment Maintenance" {...field} />
                  </FormControl>
                  <FormDescription>
                    Choose a descriptive name for this category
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
                  <FormLabel>Category Type</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select category type" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="INCOME">
                        <div className="flex flex-col">
                          <span className="font-medium text-green-600">Income</span>
                          <span className="text-xs text-muted-foreground">Revenue, sales, grants, etc.</span>
                        </div>
                      </SelectItem>
                      <SelectItem value="EXPENSE">
                        <div className="flex flex-col">
                          <span className="font-medium text-red-600">Expense</span>
                          <span className="text-xs text-muted-foreground">Costs, purchases, fees, etc.</span>
                        </div>
                      </SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="parentId"
              render={({ field }: { field: any }) => (
                <FormItem>
                  <FormLabel>Parent Category (Optional)</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value} disabled={loadingParents}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder={
                          loadingParents 
                            ? "Loading categories..." 
                            : parentCategories.length === 0 
                              ? "No parent categories available"
                              : "Select parent category"
                        } />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="none">No Parent (Root Category)</SelectItem>
                      {parentCategories.map((category) => (
                        <SelectItem key={category.id} value={category.id}>
                          <div className="flex flex-col">
                            <span className="font-medium">{category.name}</span>
                            {category.description && (
                              <span className="text-xs text-muted-foreground">{category.description}</span>
                            )}
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormDescription>
                    Create a subcategory under an existing category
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
                  <FormLabel>Description (Optional)</FormLabel>
                  <FormControl>
                    <Textarea 
                      placeholder="Additional details about this category..."
                      className="resize-none"
                      {...field}
                    />
                  </FormControl>
                  <FormDescription>
                    Help others understand what this category is for
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={createCategoryMutation.isPending}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={createCategoryMutation.isPending}>
                {createCategoryMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Create Category
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
