"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Loader2, Edit } from "lucide-react"
import { FieldsAPI, type CreateCropScheduleRequest, type Crop, type CropSchedule } from "@/lib/api/fields"

interface EditScheduleFormProps {
  schedule: CropSchedule
  onSuccess?: () => void
}

export function EditScheduleForm({ schedule, onSuccess }: EditScheduleFormProps) {
  const [open, setOpen] = useState(false)
  const [crops, setCrops] = useState<Crop[]>([])
  const [formData, setFormData] = useState({
    cropId: schedule.cropId,
    varietyId: "",
    season: schedule.season,
    plantingDate: schedule.plantingDate.split('T')[0], // Convert ISO to YYYY-MM-DD
    expectedHarvestDate: schedule.expectedHarvestDate.split('T')[0], // Convert ISO to YYYY-MM-DD
    notes: schedule.notes || "",
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")

  useEffect(() => {
    if (open) {
      loadCrops()
    }
  }, [open])

  const loadCrops = async () => {
    try {
      const cropsData = await FieldsAPI.getCrops()
      setCrops(cropsData)
    } catch (err) {
      console.error("Failed to load crops:", err)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setLoading(true)

    try {
      const scheduleData: Partial<CreateCropScheduleRequest> = {
        cropId: formData.cropId,
        varietyId: formData.varietyId || undefined,
        season: formData.season,
        plantingDate: new Date(formData.plantingDate).toISOString(),
        expectedHarvestDate: new Date(formData.expectedHarvestDate).toISOString(),
        notes: formData.notes || undefined,
      }
      
      await FieldsAPI.updateCropSchedule(schedule.id, scheduleData)

      setOpen(false)
      onSuccess?.()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update schedule")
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
        <Button variant="outline" size="sm">
          <Edit className="h-4 w-4" />
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Edit Crop Schedule</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <div className="space-y-2">
            <Label htmlFor="cropId">Crop *</Label>
            <Select value={formData.cropId} onValueChange={(value) => handleInputChange("cropId", value)}>
              <SelectTrigger>
                <SelectValue placeholder="Select a crop" />
              </SelectTrigger>
              <SelectContent>
                {crops.map((crop) => (
                  <SelectItem key={crop.id} value={crop.id}>
                    {crop.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="season">Season *</Label>
            <Input
              id="season"
              placeholder="e.g., Spring 2025, Summer 2025"
              value={formData.season}
              onChange={(e) => handleInputChange("season", e.target.value)}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="plantingDate">Planting Date *</Label>
            <Input
              id="plantingDate"
              type="date"
              value={formData.plantingDate}
              onChange={(e) => handleInputChange("plantingDate", e.target.value)}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="expectedHarvestDate">Expected Harvest Date *</Label>
            <Input
              id="expectedHarvestDate"
              type="date"
              value={formData.expectedHarvestDate}
              onChange={(e) => handleInputChange("expectedHarvestDate", e.target.value)}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="notes">Notes</Label>
            <Textarea
              id="notes"
              placeholder="Additional notes about this schedule..."
              value={formData.notes}
              onChange={(e) => handleInputChange("notes", e.target.value)}
            />
          </div>

          <div className="flex gap-2 pt-4">
            <Button type="submit" disabled={loading} className="flex-1">
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Update Schedule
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

