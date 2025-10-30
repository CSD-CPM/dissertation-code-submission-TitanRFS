"use client"

import React, { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Loader2, Plus, Settings } from "lucide-react"
import { EquipmentAPI, type MaintenanceRecord, type Equipment } from "@/lib/api/equipment"

interface CreateMaintenanceFormProps {
  equipmentId?: string
  onSuccess?: () => void
}

export function CreateMaintenanceForm({ equipmentId, onSuccess }: CreateMaintenanceFormProps) {
  const [open, setOpen] = useState(false)
  const [equipment, setEquipment] = useState<Equipment[]>([])
  const [formData, setFormData] = useState({
    equipmentId: equipmentId || "",
    type: "",
    title: "",
    description: "",
    scheduledDate: "",
    cost: "",
    performedBy: "",
    status: "scheduled",
    notes: "",
    nextServiceDate: "",
  })
  const [loading, setLoading] = useState(false)
  const [equipmentLoading, setEquipmentLoading] = useState(false)
  const [error, setError] = useState("")

  useEffect(() => {
    if (open && !equipmentId) {
      loadEquipment()
    }
  }, [open, equipmentId])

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
      const maintenanceData: Omit<MaintenanceRecord, "id" | "createdAt"> = {
        equipmentId: formData.equipmentId,
        type: formData.type as MaintenanceRecord["type"],
        title: formData.title,
        description: formData.description,
        scheduledDate: formData.scheduledDate,
        cost: formData.cost ? parseFloat(formData.cost) : undefined,
        performedBy: formData.performedBy || undefined,
        status: formData.status as MaintenanceRecord["status"],
        notes: formData.notes || undefined,
        nextServiceDate: formData.nextServiceDate || undefined,
      }

      await EquipmentAPI.createMaintenanceRecord(maintenanceData)

      setOpen(false)
      setFormData({
        equipmentId: equipmentId || "",
        type: "",
        title: "",
        description: "",
        scheduledDate: "",
        cost: "",
        performedBy: "",
        status: "scheduled",
        notes: "",
        nextServiceDate: "",
      })
      onSuccess?.()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create maintenance record")
    } finally {
      setLoading(false)
    }
  }

  const handleInputChange = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
  }

  const selectedEquipment = equipment.find(eq => eq.id === formData.equipmentId)

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline">
          <Plus className="mr-2 h-4 w-4" />
          Add Maintenance
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Settings className="h-5 w-5" />
            Schedule Maintenance
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {!equipmentId && (
            <div className="space-y-2">
              <Label htmlFor="equipmentId">Equipment *</Label>
              <Select 
                value={formData.equipmentId} 
                onValueChange={(value) => handleInputChange("equipmentId", value)} 
                required
                disabled={equipmentLoading}
              >
                <SelectTrigger>
                  <SelectValue placeholder={equipmentLoading ? "Loading equipment..." : "Select equipment"} />
                </SelectTrigger>
                <SelectContent>
                  {equipment.map((eq) => (
                    <SelectItem key={eq.id} value={eq.id}>
                      {eq.name} - {eq.manufacturer} {eq.model}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {equipmentId && selectedEquipment && (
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
              <Label htmlFor="cost">Estimated Cost (€)</Label>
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
            <Button type="submit" disabled={loading || !formData.equipmentId} className="flex-1">
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Schedule Maintenance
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
