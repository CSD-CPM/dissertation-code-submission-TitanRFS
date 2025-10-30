"use client"

import React, { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Loader2, Plus, TrendingUp, TrendingDown, RotateCcw } from "lucide-react"
import { EquipmentAPI, type StockMovement, type InventoryItem } from "@/lib/api/equipment"
import { AuthService } from "@/lib/auth"

interface CreateStockMovementFormProps {
  itemId?: string
  onSuccess?: () => void
}

export function CreateStockMovementForm({ itemId, onSuccess }: CreateStockMovementFormProps) {
  const [open, setOpen] = useState(false)
  const [inventoryItems, setInventoryItems] = useState<InventoryItem[]>([])
  const [currentUser, setCurrentUser] = useState(AuthService.getStoredUser())
  const [formData, setFormData] = useState({
    itemId: itemId || "",
    type: "",
    quantity: "",
    reason: "",
    reference: "",
    performedBy: currentUser?.name || "",
    date: new Date().toISOString().split('T')[0], // Today's date
    notes: "",
  })
  const [loading, setLoading] = useState(false)
  const [itemsLoading, setItemsLoading] = useState(false)
  const [error, setError] = useState("")

  useEffect(() => {
    if (open && !itemId) {
      loadInventoryItems()
    }
  }, [open, itemId])

  const loadInventoryItems = async () => {
    try {
      setItemsLoading(true)
      const items = await EquipmentAPI.getInventory()
      setInventoryItems(items)
    } catch (err) {
      console.error("Failed to load inventory items:", err)
      setError("Failed to load inventory items")
    } finally {
      setItemsLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setLoading(true)

    try {
      const movementData: Omit<StockMovement, "id" | "createdAt"> = {
        itemId: formData.itemId,
        type: formData.type as StockMovement["type"],
        quantity: parseFloat(formData.quantity),
        reason: formData.reason, // Already lowercase from the dropdown
        reference: formData.reference || undefined,
        performedBy: currentUser?.id || "00000000-0000-0000-0000-000000000001", // Use current user's UUID
        date: formData.date,
        notes: formData.notes || undefined,
      }

      await EquipmentAPI.createStockMovement(movementData)

      setOpen(false)
      setFormData({
        itemId: itemId || "",
        type: "",
        quantity: "",
        reason: "",
        reference: "",
        performedBy: currentUser?.name || "",
        date: new Date().toISOString().split('T')[0],
        notes: "",
      })
      onSuccess?.()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create stock movement")
    } finally {
      setLoading(false)
    }
  }

  const handleInputChange = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
  }

  const selectedItem = inventoryItems.find(item => item.id === formData.itemId)

  const getReasonsForType = (type: string) => {
    switch (type) {
      case "in":
        return [
          "purchase",
          "return",
          "other"
        ]
      case "out":
        return [
          "sale",
          "use",
          "consumption",
          "expired",
          "damaged",
          "lost",
          "other"
        ]
      case "adjustment":
        return [
          "adjustment",
          "other"
        ]
      default:
        return []
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline">
          <Plus className="mr-2 h-4 w-4" />
          Record Movement
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {formData.type === "in" ? (
              <TrendingUp className="h-5 w-5" />
            ) : formData.type === "out" ? (
              <TrendingDown className="h-5 w-5" />
            ) : (
              <RotateCcw className="h-5 w-5" />
            )}
            Record Stock Movement
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {!itemId && (
            <div className="space-y-2">
              <Label htmlFor="itemId">Inventory Item *</Label>
              <Select 
                value={formData.itemId} 
                onValueChange={(value) => handleInputChange("itemId", value)} 
                required
                disabled={itemsLoading}
              >
                <SelectTrigger>
                  <SelectValue placeholder={itemsLoading ? "Loading items..." : "Select inventory item"} />
                </SelectTrigger>
                <SelectContent>
                  {inventoryItems.map((item) => (
                    <SelectItem key={item.id} value={item.id}>
                      {item.name} - {item.currentStock} {item.unit}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {itemId && selectedItem && (
            <div className="p-3 bg-muted rounded-md">
              <p className="text-sm font-medium">Item: {selectedItem.name}</p>
              <p className="text-xs text-muted-foreground">
                Current Stock: {selectedItem.currentStock} {selectedItem.unit}
              </p>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="type">Movement Type *</Label>
              <Select 
                value={formData.type} 
                onValueChange={(value) => {
                  handleInputChange("type", value)
                  handleInputChange("reason", "") // Reset reason when type changes
                }} 
                required
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select movement type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="in">
                    <div className="flex items-center gap-2">
                      <TrendingUp className="h-4 w-4 text-green-600" />
                      Stock In (Add)
                    </div>
                  </SelectItem>
                  <SelectItem value="out">
                    <div className="flex items-center gap-2">
                      <TrendingDown className="h-4 w-4 text-red-600" />
                      Stock Out (Remove)
                    </div>
                  </SelectItem>
                  <SelectItem value="adjustment">
                    <div className="flex items-center gap-2">
                      <RotateCcw className="h-4 w-4 text-blue-600" />
                      Adjustment (Correct)
                    </div>
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="quantity">
                Quantity *
                {selectedItem && (
                  <span className="text-xs text-muted-foreground ml-1">
                    ({selectedItem.unit})
                  </span>
                )}
              </Label>
              <Input
                id="quantity"
                type="number"
                min="0.1"
                step="0.1"
                value={formData.quantity}
                onChange={(e) => handleInputChange("quantity", e.target.value)}
                placeholder="e.g., 50 or 0.5"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="reason">Reason *</Label>
              <Select 
                value={formData.reason} 
                onValueChange={(value) => handleInputChange("reason", value)} 
                required
                disabled={!formData.type}
              >
                <SelectTrigger>
                  <SelectValue placeholder={!formData.type ? "Select type first" : "Select reason"} />
                </SelectTrigger>
                <SelectContent>
                  {getReasonsForType(formData.type).map((reason) => (
                    <SelectItem key={reason} value={reason}>
                      {reason}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="date">Date *</Label>
              <Input
                id="date"
                type="date"
                value={formData.date}
                onChange={(e) => handleInputChange("date", e.target.value)}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="reference">Reference #</Label>
              <Input
                id="reference"
                value={formData.reference}
                onChange={(e) => handleInputChange("reference", e.target.value)}
                placeholder="e.g., PO-12345, Invoice-67890"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="performedBy">Performed By</Label>
              <Input
                id="performedBy"
                value={formData.performedBy}
                readOnly
                className="bg-muted"
                placeholder="Current user"
              />
              <p className="text-xs text-muted-foreground">
                Automatically set to current user
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="notes">Notes</Label>
            <Textarea
              id="notes"
              value={formData.notes}
              onChange={(e) => handleInputChange("notes", e.target.value)}
              placeholder="Additional information about this stock movement..."
              rows={3}
            />
          </div>

          {selectedItem && formData.quantity && formData.type && !isNaN(parseFloat(formData.quantity)) && (
            <div className="p-3 bg-muted rounded-md">
              <p className="text-sm font-medium text-center">
                {formData.type === "in" && (
                  <span className="text-green-700">
                    ✓ Stock will increase from {selectedItem.currentStock} to {(parseFloat(selectedItem.currentStock?.toString() || '0') + parseFloat(formData.quantity)).toFixed(1)} {selectedItem.unit}
                  </span>
                )}
                {formData.type === "out" && (
                  <span className="text-red-700">
                    ⚠ Stock will decrease from {selectedItem.currentStock} to {(parseFloat(selectedItem.currentStock?.toString() || '0') - parseFloat(formData.quantity)).toFixed(1)} {selectedItem.unit}
                  </span>
                )}
                {formData.type === "adjustment" && (
                  <span className="text-blue-700">
                    ⟲ Stock will be adjusted by {parseFloat(formData.quantity).toFixed(1)} {selectedItem.unit}
                  </span>
                )}
              </p>
            </div>
          )}

          <div className="flex gap-2 pt-4">
            <Button type="submit" disabled={loading || !formData.itemId} className="flex-1">
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Record Movement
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