"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Loader2, Plus } from "lucide-react"
import { FieldsAPI, type CreateCropScheduleRequest, type Crop } from "@/lib/api/fields"

interface CreateScheduleFormProps {
  fieldId: string
  onSuccess?: () => void
}

export function CreateScheduleForm({ fieldId, onSuccess }: CreateScheduleFormProps) {
  const [open, setOpen] = useState(false)
  const [crops, setCrops] = useState<Crop[]>([])
  const [formData, setFormData] = useState({
    cropId: "",
    varietyId: "",
    season: "",
    plantingDate: "",
    expectedHarvestDate: "",
    notes: "",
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
      const scheduleData: CreateCropScheduleRequest = {
        fieldId,
        cropId: formData.cropId,
        varietyId: formData.varietyId || undefined,
        season: formData.season,
        plantingDate: new Date(formData.plantingDate).toISOString(),
        expectedHarvestDate: new Date(formData.expectedHarvestDate).toISOString(),
        notes: formData.notes || undefined,
      }
      
      await FieldsAPI.createCropSchedule(scheduleData)

      setOpen(false)
      setFormData({
        cropId: "",
        varietyId: "",
        season: "",
        plantingDate: "",
        expectedHarvestDate: "",
        notes: "",
      })
      onSuccess?.()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create schedule")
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
          Add Schedule
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Create Crop Schedule</DialogTitle>
          <CardDescription>Schedule a new crop for this field</CardDescription>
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
              Create Schedule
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

