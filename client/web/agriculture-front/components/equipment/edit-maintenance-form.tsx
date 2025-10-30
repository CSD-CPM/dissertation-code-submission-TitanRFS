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
import { EquipmentAPI, type MaintenanceRecord, type Equipment } from "@/lib/api/equipment"

interface EditMaintenanceFormProps {
  record: MaintenanceRecord
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess?: () => void
}

export function EditMaintenanceForm({ record, open, onOpenChange, onSuccess }: EditMaintenanceFormProps) {
  const [equipment, setEquipment] = useState<Equipment[]>([])
  const [formData, setFormData] = useState({
    equipmentId: record.equipmentId,
    type: record.type,
    title: record.title,
    description: record.description || "",
    scheduledDate: record.scheduledDate ? new Date(record.scheduledDate).toISOString().split('T')[0] : "",
    completedDate: record.completedDate ? new Date(record.completedDate).toISOString().split('T')[0] : "",
    cost: record.cost?.toString() || "",
    performedBy: record.performedBy || "",
    status: record.status,
    notes: record.notes || "",
    nextServiceDate: record.nextServiceDate ? new Date(record.nextServiceDate).toISOString().split('T')[0] : "",
  })
  const [loading, setLoading] = useState(false)
  const [equipmentLoading, setEquipmentLoading] = useState(false)
  const [error, setError] = useState("")

  useEffect(() => {
    if (open) {
      // Reset form data when dialog opens
      setFormData({
        equipmentId: record.equipmentId,
        type: record.type,
        title: record.title,
        description: record.description || "",
        scheduledDate: record.scheduledDate ? new Date(record.scheduledDate).toISOString().split('T')[0] : "",
        completedDate: record.completedDate ? new Date(record.completedDate).toISOString().split('T')[0] : "",
        cost: record.cost?.toString() || "",
        performedBy: record.performedBy || "",
        status: record.status,
        notes: record.notes || "",
        nextServiceDate: record.nextServiceDate ? new Date(record.nextServiceDate).toISOString().split('T')[0] : "",
      })
      loadEquipment()
    }
  }, [open, record])

  const loadEquipment = async () => {
    try {
      setEquipmentLoading(true)
      const { equipment: equipmentList } = await EquipmentAPI.getEquipment({ limit: 100 })
      setEquipment(equipmentList.filter(eq => eq.status !== 'retired'))
    } catch (err) {
      console.error("Failed to load equipment:", err)
      setError("Failed to load equipment list")
    } finally {
      setEquipmentLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setLoading(true)

    try {
      const updateData: Partial<MaintenanceRecord> = {
        type: formData.type as MaintenanceRecord["type"],
        title: formData.title,
        description: formData.description || undefined,
        scheduledDate: formData.scheduledDate,
        completedDate: formData.completedDate || undefined,
        cost: formData.cost ? parseFloat(formData.cost) : undefined,
        performedBy: formData.performedBy || undefined,
        status: formData.status as MaintenanceRecord["status"],
        notes: formData.notes || undefined,
        nextServiceDate: formData.nextServiceDate || undefined,
      }

      await EquipmentAPI.updateMaintenanceRecord(record.id, updateData)

      onOpenChange(false)
      onSuccess?.()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update maintenance record")
    } finally {
      setLoading(false)
    }
  }

  const handleInputChange = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
  }

  const selectedEquipment = equipment.find(eq => eq.id === formData.equipmentId)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Edit3 className="h-5 w-5" />
            Edit Maintenance Record
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {selectedEquipment && (
            <div className="p-3 bg-muted rounded-md">
              <p className="text-sm font-medium">Equipment: {selectedEquipment.name}</p>
              <p className="text-xs text-muted-foreground">
                {selectedEquipment.manufacturer} {selectedEquipment.model} - {selectedEquipment.serialNumber}
              </p>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="type">Maintenance Type *</Label>
              <Select value={formData.type} onValueChange={(value) => handleInputChange("type", value)} required>
                <SelectTrigger>
                  <SelectValue placeholder="Select maintenance type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="preventive">Preventive Maintenance</SelectItem>
                  <SelectItem value="corrective">Corrective/Repair</SelectItem>
                  <SelectItem value="emergency">Emergency Repair</SelectItem>
                  <SelectItem value="inspection">Inspection</SelectItem>
                  <SelectItem value="calibration">Calibration</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="status">Status</Label>
              <Select value={formData.status} onValueChange={(value) => handleInputChange("status", value)}>
                <SelectTrigger>
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="scheduled">Scheduled</SelectItem>
                  <SelectItem value="in_progress">In Progress</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                  <SelectItem value="cancelled">Cancelled</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="scheduledDate">Scheduled Date *</Label>
              <Input
                id="scheduledDate"
                type="date"
                value={formData.scheduledDate}
                onChange={(e) => handleInputChange("scheduledDate", e.target.value)}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="completedDate">Completed Date</Label>
              <Input
                id="completedDate"
                type="date"
                value={formData.completedDate}
                onChange={(e) => handleInputChange("completedDate", e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="cost">Cost (€)</Label>
              <Input
                id="cost"
                type="number"
                min="0"
                step="0.01"
                value={formData.cost}
                onChange={(e) => handleInputChange("cost", e.target.value)}
                placeholder="e.g., 250.00"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="performedBy">Performed By</Label>
              <Input
                id="performedBy"
                value={formData.performedBy}
                onChange={(e) => handleInputChange("performedBy", e.target.value)}
                placeholder="e.g., John Smith, ABC Repair Service"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="nextServiceDate">Next Service Date</Label>
              <Input
                id="nextServiceDate"
                type="date"
                value={formData.nextServiceDate}
                onChange={(e) => handleInputChange("nextServiceDate", e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="title">Title *</Label>
            <Input
              id="title"
              value={formData.title}
              onChange={(e) => handleInputChange("title", e.target.value)}
              placeholder="e.g., Oil Change, Hydraulic System Repair"
              required
              maxLength={200}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Description *</Label>
            <Textarea
              id="description"
              value={formData.description}
              onChange={(e) => handleInputChange("description", e.target.value)}
              placeholder="Describe the maintenance work to be performed..."
              rows={3}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="notes">Notes</Label>
            <Textarea
              id="notes"
              value={formData.notes}
              onChange={(e) => handleInputChange("notes", e.target.value)}
              placeholder="Additional notes or instructions..."
              rows={2}
            />
          </div>

          <div className="flex gap-2 pt-4">
            <Button type="submit" disabled={loading} className="flex-1">
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Update Maintenance Record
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

