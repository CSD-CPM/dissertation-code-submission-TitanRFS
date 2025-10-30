"use client"

import React, { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Loader2, Plus, Package } from "lucide-react"
import { EquipmentAPI, type InventoryItem, type Supplier } from "@/lib/api/equipment"

interface CreateInventoryFormProps {
  onSuccess?: () => void
}

export function CreateInventoryForm({ onSuccess }: CreateInventoryFormProps) {
  const [open, setOpen] = useState(false)
  const [suppliers, setSuppliers] = useState<Supplier[]>([])
  const [formData, setFormData] = useState({
    name: "",
    category: "",
    description: "",
    unit: "",
    currentStock: "",
    minimumStock: "",
    maximumStock: "",
    unitCost: "",
    supplierId: "",
    location: "",
    expiryDate: "",
  })
  const [loading, setLoading] = useState(false)
  const [suppliersLoading, setSuppliersLoading] = useState(false)
  const [error, setError] = useState("")

  useEffect(() => {
    if (open) {
      loadSuppliers()
    }
  }, [open])

  const loadSuppliers = async () => {
    try {
      setSuppliersLoading(true)
      const suppliersList = await EquipmentAPI.getSuppliers()
      setSuppliers(suppliersList.filter(s => s.status === 'active'))
    } catch (err) {
      console.error("Failed to load suppliers:", err)
      // Continue without suppliers if they fail to load
    } finally {
      setSuppliersLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setLoading(true)

    try {
      const inventoryData: Omit<InventoryItem, "id" | "createdAt" | "updatedAt"> = {
        name: formData.name,
        category: formData.category as InventoryItem["category"],
        description: formData.description || undefined,
        unit: formData.unit,
        currentStock: parseInt(formData.currentStock),
        minimumStock: parseInt(formData.minimumStock),
        maximumStock: formData.maximumStock ? parseInt(formData.maximumStock) : undefined,
        unitCost: parseFloat(formData.unitCost),
        supplierId: formData.supplierId && formData.supplierId !== "none" ? formData.supplierId : undefined,
        location: formData.location || undefined,
        expiryDate: formData.expiryDate || undefined,
      }

      await EquipmentAPI.createInventoryItem(inventoryData)

      setOpen(false)
      setFormData({
        name: "",
        category: "",
        description: "",
        unit: "",
        currentStock: "",
        minimumStock: "",
        maximumStock: "",
        unitCost: "",
        supplierId: "",
        location: "",
        expiryDate: "",
      })
      onSuccess?.()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create inventory item")
    } finally {
      setLoading(false)
    }
  }

  const handleInputChange = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm">
          <Plus className="mr-2 h-4 w-4" />
          Add Inventory Item
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Package className="h-5 w-5" />
            Add Inventory Item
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
                placeholder="e.g., Corn Seeds, Diesel Fuel"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="category">Category *</Label>
              <Select value={formData.category} onValueChange={(value) => handleInputChange("category", value)} required>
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
              <Label htmlFor="unit">Unit of Measurement *</Label>
              <Input
                id="unit"
                value={formData.unit}
                onChange={(e) => handleInputChange("unit", e.target.value)}
                placeholder="e.g., kg, liters, pieces, tons"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="currentStock">Current Stock *</Label>
              <Input
                id="currentStock"
                type="number"
                min="0"
                value={formData.currentStock}
                onChange={(e) => handleInputChange("currentStock", e.target.value)}
                placeholder="e.g., 500"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="minimumStock">Minimum Stock Level *</Label>
              <Input
                id="minimumStock"
                type="number"
                min="0"
                value={formData.minimumStock}
                onChange={(e) => handleInputChange("minimumStock", e.target.value)}
                placeholder="e.g., 50"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="maximumStock">Maximum Stock Level</Label>
              <Input
                id="maximumStock"
                type="number"
                min="0"
                value={formData.maximumStock}
                onChange={(e) => handleInputChange("maximumStock", e.target.value)}
                placeholder="e.g., 2000"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="unitCost">Unit Cost (€) *</Label>
              <Input
                id="unitCost"
                type="number"
                min="0"
                step="0.01"
                value={formData.unitCost}
                onChange={(e) => handleInputChange("unitCost", e.target.value)}
                placeholder="e.g., 12.50"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="supplierId">Supplier</Label>
              <Select 
                value={formData.supplierId} 
                onValueChange={(value) => handleInputChange("supplierId", value)}
                disabled={suppliersLoading}
              >
                <SelectTrigger>
                  <SelectValue placeholder={suppliersLoading ? "Loading suppliers..." : "Select supplier (optional)"} />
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
              <Label htmlFor="location">Storage Location</Label>
              <Input
                id="location"
                value={formData.location}
                onChange={(e) => handleInputChange("location", e.target.value)}
                placeholder="e.g., Warehouse A, Shed 3, Silo B"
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
              placeholder="Additional details about this inventory item..."
              rows={3}
            />
          </div>

          <div className="flex gap-2 pt-4">
            <Button type="submit" disabled={loading} className="flex-1">
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Add to Inventory
            </Button>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
