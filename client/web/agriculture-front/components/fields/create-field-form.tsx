"use client"

import type React from "react"

import { useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { FieldsAPI } from "@/lib/api/fields"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { ArrowLeft, Loader2 } from "lucide-react"

const soilTypes = ["Clay", "Sandy", "Loam", "Silt", "Peat", "Chalk", "Mixed"]

export function CreateFieldForm() {
  const [formData, setFormData] = useState({
    name: "",
    soilType: "",
    coordinates: "",
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const router = useRouter()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setLoading(true)

    try {
      // Parse coordinates (simplified - in real app would use map picker)
      const coords = formData.coordinates.split(",").map((c) => Number.parseFloat(c.trim()))
      if (coords.length !== 4 || coords.some(isNaN)) {
        throw new Error("Invalid coordinates format. Please provide exactly 4 coordinates: minLng, minLat, maxLng, maxLat")
      }

      // Validate coordinate ranges
      const [minLng, minLat, maxLng, maxLat] = coords
      if (minLng >= maxLng || minLat >= maxLat) {
        throw new Error("Invalid coordinate ranges. Minimum values must be less than maximum values.")
      }
      if (minLng < -180 || maxLng > 180 || minLat < -90 || maxLat > 90) {
        throw new Error("Coordinates out of valid range. Longitude: -180 to 180, Latitude: -90 to 90")
      }

      // Create polygon coordinates (simplified rectangular field)
      const location = {
        type: "Polygon" as const,
        coordinates: [
          [
            [minLng, minLat],
            [maxLng, minLat],
            [maxLng, maxLat],
            [minLng, maxLat],
            [minLng, minLat],
          ],
        ],
      }

      await FieldsAPI.createField({
        name: formData.name,
        geometry: location,
        soilType: formData.soilType || undefined,
      })

      router.push("/fields")
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create field")
    } finally {
      setLoading(false)
    }
  }

  const handleInputChange = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="outline" size="icon" asChild>
          <Link href="/fields">
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Add New Field</h2>
          <p className="text-muted-foreground">Create a new field for your agricultural operations</p>
        </div>
      </div>

      <Card className="max-w-2xl">
        <CardHeader>
          <CardTitle>Field Information</CardTitle>
          <CardDescription>Enter the details for your new field</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <Alert variant="destructive">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            <div className="space-y-2">
              <Label htmlFor="name">Field Name *</Label>
              <Input
                id="name"
                placeholder="e.g., North Field, Field A"
                value={formData.name}
                onChange={(e) => handleInputChange("name", e.target.value)}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="soilType">Soil Type</Label>
              <Select value={formData.soilType} onValueChange={(value) => handleInputChange("soilType", value)}>
                <SelectTrigger>
                  <SelectValue placeholder="Select soil type" />
                </SelectTrigger>
                <SelectContent>
                  {soilTypes.map((type) => (
                    <SelectItem key={type} value={type}>
                      {type}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="coordinates">Field Boundaries *</Label>
              <Input
                id="coordinates"
                placeholder="-74.259, 40.477, -73.700, 40.917"
                value={formData.coordinates}
                onChange={(e) => handleInputChange("coordinates", e.target.value)}
                required
              />
              <p className="text-xs text-muted-foreground">
                Enter coordinates as: minimum longitude, minimum latitude, maximum longitude, maximum latitude
              </p>
            </div>

            <div className="flex gap-4 pt-4">
              <Button type="submit" disabled={loading}>
                {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Create Field
              </Button>
              <Button type="button" variant="outline" asChild>
                <Link href="/fields">Cancel</Link>
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
