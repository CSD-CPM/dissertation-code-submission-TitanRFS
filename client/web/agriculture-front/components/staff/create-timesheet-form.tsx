"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Loader2, Plus, Timer } from "lucide-react"
import { StaffAPI, type StaffDisplay } from "@/lib/api/staff"

interface CreateTimesheetFormProps {
  staff: StaffDisplay[]
  onSuccess?: () => void
  defaultStaffId?: string
  defaultDate?: string
}

export function CreateTimesheetForm({ staff, onSuccess, defaultStaffId, defaultDate }: CreateTimesheetFormProps) {
  const [open, setOpen] = useState(false)
  const [formData, setFormData] = useState({
    staffId: defaultStaffId || "",
    date: defaultDate || new Date().toISOString().split('T')[0],
    startTime: "09:00",
    endTime: "17:00",
    breakDuration: "60",
    description: "",
    notes: "",
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")

  const calculateTotalHours = () => {
    if (!formData.startTime || !formData.endTime) return 0
    
    const start = new Date(`${formData.date}T${formData.startTime}:00`)
    const end = new Date(`${formData.date}T${formData.endTime}:00`)
    const breakMinutes = parseInt(formData.breakDuration) || 0
    
    const totalMinutes = (end.getTime() - start.getTime()) / (1000 * 60) - breakMinutes
    return Math.max(0, totalMinutes / 60)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setLoading(true)

    try {
      // Combine date and time into datetime strings
      const startDateTime = new Date(`${formData.date}T${formData.startTime}:00`).toISOString()
      const endDateTime = new Date(`${formData.date}T${formData.endTime}:00`).toISOString()
      const totalHours = calculateTotalHours()

      await StaffAPI.createTimesheet({
        staffId: formData.staffId,
        date: new Date(formData.date).toISOString(),
        startTime: startDateTime,
        endTime: endDateTime,
        breakDuration: parseInt(formData.breakDuration) || 0,
        totalHours,
        status: "draft",
        description: formData.description || undefined,
        notes: formData.notes || undefined,
      })

      setOpen(false)
      setFormData({
        staffId: defaultStaffId || "",
        date: defaultDate || new Date().toISOString().split('T')[0],
        startTime: "09:00",
        endTime: "17:00",
        breakDuration: "60",
        description: "",
        notes: "",
      })
      onSuccess?.()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create timesheet")
    } finally {
      setLoading(false)
    }
  }

  const handleInputChange = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
  }

  const totalHours = calculateTotalHours()

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <Timer className="mr-2 h-4 w-4" />
          Log Hours
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Log Work Hours</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <div className="space-y-2">
            <Label htmlFor="staffId">Staff Member *</Label>
            <Select value={formData.staffId} onValueChange={(value) => handleInputChange("staffId", value)}>
              <SelectTrigger>
                <SelectValue placeholder="Select staff member" />
              </SelectTrigger>
              <SelectContent>
                {staff.map((member) => (
                  <SelectItem key={member.id} value={member.id}>
                    {member.name} ({member.position || "No position"})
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

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="startTime">Start Time *</Label>
              <Input
                id="startTime"
                type="time"
                value={formData.startTime}
                onChange={(e) => handleInputChange("startTime", e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="endTime">End Time *</Label>
              <Input
                id="endTime"
                type="time"
                value={formData.endTime}
                onChange={(e) => handleInputChange("endTime", e.target.value)}
                required
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="breakDuration">Break Duration (minutes)</Label>
            <Input
              id="breakDuration"
              type="number"
              min="0"
              value={formData.breakDuration}
              onChange={(e) => handleInputChange("breakDuration", e.target.value)}
              placeholder="e.g., 60"
            />
          </div>

          {totalHours > 0 && (
            <div className="p-3 bg-muted rounded-md">
              <p className="text-sm font-medium">
                Total Hours: {totalHours.toFixed(2)}h
              </p>
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="description">Work Description</Label>
            <Textarea
              id="description"
              value={formData.description}
              onChange={(e) => handleInputChange("description", e.target.value)}
              placeholder="What work was performed..."
              rows={2}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="notes">Notes</Label>
            <Textarea
              id="notes"
              value={formData.notes}
              onChange={(e) => handleInputChange("notes", e.target.value)}
              placeholder="Additional notes..."
              rows={2}
            />
          </div>

          <div className="flex gap-2 pt-4">
            <Button type="submit" disabled={loading || !formData.staffId || totalHours <= 0} className="flex-1">
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Log Hours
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

