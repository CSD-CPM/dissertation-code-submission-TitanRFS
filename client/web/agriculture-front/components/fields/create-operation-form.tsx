"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Loader2, Plus } from "lucide-react"
import { FieldsAPI, type CropSchedule } from "@/lib/api/fields"

interface CreateOperationFormProps {
  scheduleId?: string
  schedules?: CropSchedule[]
  onSuccess?: () => void
}

export function CreateOperationForm({ scheduleId, schedules = [], onSuccess }: CreateOperationFormProps) {
  const [open, setOpen] = useState(false)
  const [formData, setFormData] = useState({
    scheduleId: scheduleId || "",
    type: "",
    description: "",
    scheduledDate: "",
    notes: "",
  })

  const getSelectedSchedule = () => {
    return schedules.find(s => s.id === formData.scheduleId)
  }

  const getMinDate = () => {
    const schedule = getSelectedSchedule()
    if (schedule) {
      return new Date(schedule.plantingDate).toISOString().split('T')[0]
    }
    return ""
  }

  const getMaxDate = () => {
    const schedule = getSelectedSchedule()
    if (schedule) {
      return new Date(schedule.expectedHarvestDate).toISOString().split('T')[0]
    }
    return ""
  }
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setLoading(true)

    // Client-side validation
    const schedule = getSelectedSchedule()
    if (schedule) {
      const operationDate = new Date(formData.scheduledDate)
      const plantingDate = new Date(schedule.plantingDate)
      const harvestDate = new Date(schedule.expectedHarvestDate)
      
      if (operationDate < plantingDate) {
        setError(`Operation date cannot be before planting date (${plantingDate.toLocaleDateString()})`)
        setLoading(false)
        return
      }
      
      if (operationDate > harvestDate) {
        setError(`Operation date cannot be after harvest date (${harvestDate.toLocaleDateString()})`)
        setLoading(false)
        return
      }
    }

    try {
      await FieldsAPI.createFieldOperation({
        scheduleId: formData.scheduleId,
        type: formData.type.toUpperCase() as any,
        date: new Date(formData.scheduledDate).toISOString(),
        notes: formData.description + (formData.notes ? `\n\nNotes: ${formData.notes}` : ''),
      })

      setOpen(false)
      setFormData({
        scheduleId: scheduleId || "",
        type: "",
        description: "",
        scheduledDate: "",
        notes: "",
      })
      onSuccess?.()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create operation")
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
          Add Operation
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Create Field Operation</DialogTitle>
          <CardDescription>Schedule a new field operation</CardDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {!scheduleId && schedules.length > 0 && (
            <div className="space-y-2">
              <Label htmlFor="scheduleId">Crop Schedule *</Label>
              <Select value={formData.scheduleId} onValueChange={(value) => handleInputChange("scheduleId", value)}>
                <SelectTrigger>
                  <SelectValue placeholder="Select crop schedule" />
                </SelectTrigger>
                <SelectContent>
                  {schedules.map((schedule) => (
                    <SelectItem key={schedule.id} value={schedule.id}>
                      {schedule.season} ({new Date(schedule.plantingDate).toLocaleDateString()} - {new Date(schedule.expectedHarvestDate).toLocaleDateString()})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {schedules.length === 0 && (
            <Alert>
              <AlertDescription>
                You need to create a crop schedule first before adding operations. Go to the "Crop Schedules" tab and add a schedule.
              </AlertDescription>
            </Alert>
          )}

          <div className="space-y-2">
            <Label htmlFor="type">Operation Type *</Label>
            <Select value={formData.type} onValueChange={(value) => handleInputChange("type", value)}>
              <SelectTrigger>
                <SelectValue placeholder="Select operation type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="planting">Planting</SelectItem>
                <SelectItem value="irrigation">Irrigation</SelectItem>
                <SelectItem value="fertilization">Fertilization</SelectItem>
                <SelectItem value="pesticide">Pesticide Application</SelectItem>
                <SelectItem value="harvest">Harvest</SelectItem>
                <SelectItem value="other">Other</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Description *</Label>
            <Textarea
              id="description"
              placeholder="Describe the operation..."
              value={formData.description}
              onChange={(e) => handleInputChange("description", e.target.value)}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="scheduledDate">Operation Date *</Label>
            <Input
              id="scheduledDate"
              type="date"
              value={formData.scheduledDate}
              onChange={(e) => handleInputChange("scheduledDate", e.target.value)}
              min={getMinDate()}
              max={getMaxDate()}
              required
            />
            {getSelectedSchedule() && (
              <p className="text-xs text-muted-foreground">
                Valid date range: {new Date(getSelectedSchedule()!.plantingDate).toLocaleDateString()} - {new Date(getSelectedSchedule()!.expectedHarvestDate).toLocaleDateString()}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="notes">Notes</Label>
            <Textarea
              id="notes"
              placeholder="Additional notes about this operation..."
              value={formData.notes}
              onChange={(e) => handleInputChange("notes", e.target.value)}
            />
          </div>

          <div className="flex gap-2 pt-4">
            <Button 
              type="submit" 
              disabled={loading || schedules.length === 0 || (!scheduleId && !formData.scheduleId)} 
              className="flex-1"
            >
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Create Operation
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

