"use client"

import React, { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Loader2, Edit3 } from "lucide-react"
import { EquipmentAPI, type InventoryItem, type Supplier } from "@/lib/api/equipment"

interface EditInventoryFormProps {
  item: InventoryItem
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess?: () => void
}

export function EditInventoryForm({ item, open, onOpenChange, onSuccess }: EditInventoryFormProps) {
  const [suppliers, setSuppliers] = useState<Supplier[]>([])
  const [formData, setFormData] = useState({
    name: item.name,
    category: item.category,
    description: item.description || "",
    unit: item.unit,
    minimumStock: item.minimumStock?.toString() || "",
    maximumStock: item.maximumStock?.toString() || "",
    unitCost: item.unitCost?.toString() || "",
    supplierId: item.supplierId || "none",
    location: item.location || "",
    expiryDate: item.expiryDate ? new Date(item.expiryDate).toISOString().split('T')[0] : "",
  })
  const [loading, setLoading] = useState(false)
  const [suppliersLoading, setSuppliersLoading] = useState(false)
  const [error, setError] = useState("")

  useEffect(() => {
    if (open) {
      // Reset form data when dialog opens
      setFormData({
        name: item.name,
        category: item.category,
        description: item.description || "",
        unit: item.unit,
        minimumStock: item.minimumStock?.toString() || "",
        maximumStock: item.maximumStock?.toString() || "",
        unitCost: item.unitCost?.toString() || "",
        supplierId: item.supplierId || "none",
        location: item.location || "",
        expiryDate: item.expiryDate ? new Date(item.expiryDate).toISOString().split('T')[0] : "",
      })
      loadSuppliers()
    }
  }, [open, item])

  const loadSuppliers = async () => {
    try {
      setSuppliersLoading(true)
      const suppliersList = await EquipmentAPI.getSuppliers()
      setSuppliers(suppliersList.filter(s => s.status === 'active'))
    } catch (err) {
      console.error("Failed to load suppliers:", err)
    } finally {
      setSuppliersLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setLoading(true)

    try {
      const updateData: Partial<InventoryItem> = {
        name: formData.name,
        category: formData.category as InventoryItem["category"],
        description: formData.description || undefined,
        unit: formData.unit,
        minimumStock: formData.minimumStock ? parseFloat(formData.minimumStock) : 0,
        maximumStock: formData.maximumStock ? parseFloat(formData.maximumStock) : undefined,
        unitCost: formData.unitCost ? parseFloat(formData.unitCost) : 0,
        supplierId: formData.supplierId && formData.supplierId !== "none" ? formData.supplierId : undefined,
        location: formData.location || undefined,
        expiryDate: formData.expiryDate || undefined,
      }

      await EquipmentAPI.updateInventoryItem(item.id, updateData)

      onOpenChange(false)
      onSuccess?.()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update inventory item")
    } finally {
      setLoading(false)
    }
  }

  const handleInputChange = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Edit3 className="h-5 w-5" />
            Edit Inventory Item
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="name">Item Name *</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => handleInputChange("name", e.target.value)}
                placeholder="e.g., Corn Seeds, Fertilizer"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="category">Category *</Label>
              <Select
                value={formData.category}
                onValueChange={(value) => handleInputChange("category", value)}
                required
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="seeds">Seeds</SelectItem>
                  <SelectItem value="fertilizer">Fertilizer</SelectItem>
                  <SelectItem value="pesticide">Pesticide</SelectItem>
                  <SelectItem value="fuel">Fuel</SelectItem>
                  <SelectItem value="parts">Parts</SelectItem>
                  <SelectItem value="tools">Tools</SelectItem>
                  <SelectItem value="supplies">Supplies</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="unit">Unit *</Label>
              <Select
                value={formData.unit}
                onValueChange={(value) => handleInputChange("unit", value)}
                required
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select unit" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="kg">Kilograms (kg)</SelectItem>
                  <SelectItem value="tons">Tons</SelectItem>
                  <SelectItem value="liter">Liters</SelectItem>
                  <SelectItem value="gallons">Gallons</SelectItem>
                  <SelectItem value="pieces">Pieces</SelectItem>
                  <SelectItem value="bags">Bags</SelectItem>
                  <SelectItem value="boxes">Boxes</SelectItem>
                  <SelectItem value="bottles">Bottles</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="unitCost">Unit Cost ($)</Label>
              <Input
                id="unitCost"
                type="number"
                step="0.01"
                min="0"
                value={formData.unitCost}
                onChange={(e) => handleInputChange("unitCost", e.target.value)}
                placeholder="0.00"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="minimumStock">Minimum Stock</Label>
              <Input
                id="minimumStock"
                type="number"
                step="0.1"
                min="0"
                value={formData.minimumStock}
                onChange={(e) => handleInputChange("minimumStock", e.target.value)}
                placeholder="0"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="maximumStock">Maximum Stock</Label>
              <Input
                id="maximumStock"
                type="number"
                step="0.1"
                min="0"
                value={formData.maximumStock}
                onChange={(e) => handleInputChange("maximumStock", e.target.value)}
                placeholder="Optional"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="supplier">Supplier</Label>
              <Select
                value={formData.supplierId}
                onValueChange={(value) => handleInputChange("supplierId", value)}
                disabled={suppliersLoading}
              >
                <SelectTrigger>
                  <SelectValue placeholder={suppliersLoading ? "Loading..." : "Select supplier (optional)"} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">No supplier</SelectItem>
                  {suppliers.map((supplier) => (
                    <SelectItem key={supplier.id} value={supplier.id}>
                      {supplier.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="location">Location</Label>
              <Input
                id="location"
                value={formData.location}
                onChange={(e) => handleInputChange("location", e.target.value)}
                placeholder="e.g., Warehouse A, Shelf 1"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="expiryDate">Expiry Date</Label>
              <Input
                id="expiryDate"
                type="date"
                value={formData.expiryDate}
                onChange={(e) => handleInputChange("expiryDate", e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              value={formData.description}
              onChange={(e) => handleInputChange("description", e.target.value)}
              placeholder="Additional details about this item..."
              rows={3}
            />
          </div>

          <div className="flex gap-2 pt-4">
            <Button type="submit" disabled={loading} className="flex-1">
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Update Item
            </Button>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
