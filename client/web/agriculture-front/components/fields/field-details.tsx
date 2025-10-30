"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { FieldsAPI, type Field, type CropSchedule, type FieldOperation, type Crop } from "@/lib/api/fields"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Label } from "@/components/ui/label"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Skeleton } from "@/components/ui/skeleton"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { ArrowLeft, MapPin, Ruler, Calendar, Plus, CheckCircle, Clock, AlertCircle, Edit, Trash2, Leaf, Wrench } from "lucide-react"
import { CreateScheduleForm } from "./create-schedule-form"
import { CreateOperationForm } from "./create-operation-form"
import { EditScheduleForm } from "./edit-schedule-form"
import { FieldMap } from "./field-map"
import { toast } from "sonner"

interface FieldDetailsProps {
  fieldId: string
}

export function FieldDetails({ fieldId }: FieldDetailsProps) {
  const router = useRouter()
  const [field, setField] = useState<Field | null>(null)
  const [schedules, setSchedules] = useState<CropSchedule[]>([])
  const [operations, setOperations] = useState<FieldOperation[]>([])
  const [crops, setCrops] = useState<Crop[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [scheduleToDelete, setScheduleToDelete] = useState<string | null>(null)
  const [deleteFieldDialogOpen, setDeleteFieldDialogOpen] = useState(false)
  const [deletingField, setDeletingField] = useState(false)

  useEffect(() => {
    loadFieldData()
  }, [fieldId])

  const loadFieldData = async () => {
    try {
      setLoading(true)
      const [fieldData, schedulesData, cropsData] = await Promise.all([
        FieldsAPI.getField(fieldId),
        FieldsAPI.getCropSchedules(fieldId),
        FieldsAPI.getCrops(),
      ])

      setField(fieldData)
      setSchedules(schedulesData)
      setCrops(cropsData)

      // Load all field operations
      try {
        const operationsData = await FieldsAPI.getFieldOperations()
        setOperations(Array.isArray(operationsData) ? operationsData : [])
      } catch (operationsErr) {
        console.error("Failed to load operations:", operationsErr)
        setOperations([]) // Set empty array on error
      }
    } catch (err) {
      setError("Failed to load field data")
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "completed":
        return <CheckCircle className="h-4 w-4 text-green-600" />
      case "in_progress":
      case "active":
        return <Clock className="h-4 w-4 text-blue-600" />
      case "scheduled":
      case "planned":
        return <Calendar className="h-4 w-4 text-orange-600" />
      default:
        return <AlertCircle className="h-4 w-4 text-gray-600" />
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "completed":
        return "bg-green-100 text-green-800"
      case "in_progress":
      case "active":
        return "bg-blue-100 text-blue-800"
      case "scheduled":
      case "planned":
        return "bg-orange-100 text-orange-800"
      case "cancelled":
        return "bg-red-100 text-red-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  const getCropInfo = (cropId: string) => {
    return crops.find(crop => crop.id === cropId)
  }

  const handleDeleteSchedule = async () => {
    if (!scheduleToDelete) return
    
    try {
      await FieldsAPI.deleteCropSchedule(scheduleToDelete)
      loadFieldData() // Reload data after deletion
      setDeleteDialogOpen(false)
      setScheduleToDelete(null)
    } catch (err) {
      console.error("Failed to delete schedule:", err)
      setError("Failed to delete schedule")
    }
  }

  const openDeleteDialog = (scheduleId: string) => {
    setScheduleToDelete(scheduleId)
    setDeleteDialogOpen(true)
  }

  const handleDeleteField = async () => {
    if (!field) return
    
    try {
      setDeletingField(true)
      await FieldsAPI.deleteField(field.id)
      toast.success("Field deleted successfully")
      router.push("/fields")
    } catch (err: any) {
      console.error("Failed to delete field:", err)
      const errorMessage = err?.message || "Failed to delete field"
      toast.error(errorMessage)
      setDeleteFieldDialogOpen(false)
    } finally {
      setDeletingField(false)
    }
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <Skeleton className="h-10 w-10" />
          <div>
            <Skeleton className="h-8 w-48" />
            <Skeleton className="h-4 w-64 mt-2" />
          </div>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Card key={i}>
              <CardHeader>
                <Skeleton className="h-6 w-32" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-20 w-full" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    )
  }

  if (error || !field) {
    return (
      <div className="text-center py-12">
        <AlertCircle className="mx-auto h-12 w-12 text-muted-foreground" />
        <h3 className="mt-4 text-lg font-semibold">Error loading field</h3>
        <p className="text-muted-foreground">{error || "Field not found"}</p>
        <Button asChild className="mt-4">
          <Link href="/fields">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Fields
          </Link>
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Button variant="outline" size="icon" asChild>
            <Link href="/fields">
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </Button>
          <div>
            <h2 className="text-2xl font-bold tracking-tight">{field.name}</h2>
            <p className="text-muted-foreground">{field.soilType || "No soil type specified"}</p>
          </div>
        </div>
        <Button 
          variant="destructive" 
          onClick={() => setDeleteFieldDialogOpen(true)}
          disabled={deletingField}
        >
          <Trash2 className="h-4 w-4 mr-2" />
          Delete Field
        </Button>
      </div>

      {/* Field Overview */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Field Area</CardTitle>
            <Ruler className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{field.areaHa}</div>
            <p className="text-xs text-muted-foreground">hectares</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Soil Type</CardTitle>
            <MapPin className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{field.soilType || "Unknown"}</div>
            <p className="text-xs text-muted-foreground">soil classification</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Schedules</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{schedules.filter((s) => s.status === "active").length}</div>
            <p className="text-xs text-muted-foreground">crop schedules</p>
          </CardContent>
        </Card>
      </div>

      {/* Detailed Information */}
      <Tabs defaultValue="schedules" className="space-y-4">
        <TabsList>
          <TabsTrigger value="schedules">Crop Schedules</TabsTrigger>
          <TabsTrigger value="operations">Field Operations</TabsTrigger>
          <TabsTrigger value="map">Field Map</TabsTrigger>
        </TabsList>

        <TabsContent value="schedules" className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold">Crop Schedules</h3>
            <CreateScheduleForm fieldId={fieldId} onSuccess={loadFieldData} />
          </div>

          {schedules.length === 0 ? (
            <Card>
              <CardContent className="pt-6">
                <div className="text-center py-8">
                  <Calendar className="mx-auto h-12 w-12 text-muted-foreground" />
                  <h3 className="mt-4 text-lg font-semibold">No crop schedules</h3>
                  <p className="text-muted-foreground">Create your first crop schedule for this field.</p>
                  <CreateScheduleForm fieldId={fieldId} onSuccess={loadFieldData} />
                </div>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4">
              {schedules.map((schedule) => {
                const crop = getCropInfo(schedule.cropId)
                return (
                  <Card key={schedule.id}>
                    <CardHeader>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Leaf className="h-5 w-5 text-green-600" />
                          <CardTitle className="text-lg">
                            {crop?.name || "Unknown Crop"} - {schedule.season}
                          </CardTitle>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge className={getStatusColor(schedule.status)}>{schedule.status}</Badge>
                          <div className="flex gap-1">
                            <EditScheduleForm schedule={schedule} onSuccess={loadFieldData} />
                            <Button 
                              variant="outline" 
                              size="sm" 
                              onClick={() => openDeleteDialog(schedule.id)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      </div>
                      <CardDescription>
                        <div className="space-y-1">
                          <div>
                            Planting: {new Date(schedule.plantingDate).toLocaleDateString()} - Harvest:{" "}
                            {new Date(schedule.expectedHarvestDate).toLocaleDateString()}
                          </div>
                          {crop && (
                            <div className="text-xs text-muted-foreground">
                              Category: {crop.category}
                              {crop.description && ` • ${crop.description}`}
                            </div>
                          )}
                        </div>
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      {schedule.notes && (
                        <div className="bg-muted/50 p-3 rounded-md">
                          <p className="text-sm text-muted-foreground">{schedule.notes}</p>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          )}
        </TabsContent>

        <TabsContent value="operations" className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold">Field Operations</h3>
            <CreateOperationForm schedules={schedules} onSuccess={loadFieldData} />
          </div>

          {!Array.isArray(operations) || operations.length === 0 ? (
            <Card>
              <CardContent className="pt-6">
                <div className="text-center py-8">
                  <CheckCircle className="mx-auto h-12 w-12 text-muted-foreground" />
                  <h3 className="mt-4 text-lg font-semibold">No operations recorded</h3>
                  <p className="text-muted-foreground">Track field operations and activities here.</p>
                  <CreateOperationForm schedules={schedules} onSuccess={loadFieldData} />
                </div>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {(operations || []).map((operation) => {
                const relatedSchedule = schedules.find(s => s.id === operation.scheduleId)
                const relatedCrop = relatedSchedule ? getCropInfo(relatedSchedule.cropId) : null
                
                return (
                  <Card key={operation.id}>
                    <CardContent className="pt-6">
                      <div className="flex items-start gap-3">
                        <Wrench className="h-4 w-4 text-blue-600 mt-1" />
                        <div className="flex-1">
                          <div className="flex items-center justify-between">
                            <div>
                              <h4 className="font-medium capitalize">{operation.type.toLowerCase().replace('_', ' ')}</h4>
                              {relatedSchedule && relatedCrop && (
                                <p className="text-xs text-muted-foreground">
                                  {relatedCrop.name} - {relatedSchedule.season}
                                </p>
                              )}
                            </div>
                            <Badge variant="outline" className="bg-blue-100 text-blue-800">
                              Operation
                            </Badge>
                          </div>
                          <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
                            <span>Date: {new Date(operation.date).toLocaleDateString()}</span>
                            {operation.cost && (
                              <span>Cost: ${operation.cost}</span>
                            )}
                            {operation.duration && (
                              <span>Duration: {operation.duration}h</span>
                            )}
                          </div>
                          {operation.notes && (
                            <div className="bg-muted/50 p-2 rounded-md mt-2">
                              <p className="text-sm text-muted-foreground">{operation.notes}</p>
                            </div>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          )}
        </TabsContent>

        <TabsContent value="map" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Field Location</CardTitle>
              <CardDescription>Geographic boundaries and location data for {field.name}</CardDescription>
            </CardHeader>
            <CardContent>
              {field ? (
                <FieldMap field={field} />
              ) : (
                <div className="aspect-video bg-muted rounded-lg flex items-center justify-center">
                  <div className="text-center">
                    <MapPin className="mx-auto h-12 w-12 text-muted-foreground" />
                    <h3 className="mt-4 text-lg font-semibold">Loading Map</h3>
                    <p className="text-muted-foreground">Please wait while the map loads...</p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
          
          {/* Field Information Card */}
          <Card>
            <CardHeader>
              <CardTitle>Field Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-sm font-medium text-muted-foreground">Area</Label>
                  <p className="text-lg font-semibold">{field?.areaHa} hectares</p>
                </div>
                <div>
                  <Label className="text-sm font-medium text-muted-foreground">Soil Type</Label>
                  <p className="text-lg font-semibold">{field?.soilType || "Not specified"}</p>
                </div>
              </div>
              {field?.geom && (
                <div>
                  <Label className="text-sm font-medium text-muted-foreground">Coordinates</Label>
                  <p className="text-sm text-muted-foreground font-mono">
                    {field.geom.coordinates[0]?.length} boundary points defined
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Delete confirmation dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Crop Schedule</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Are you sure you want to delete this crop schedule? This action cannot be undone.
            </p>
            <div className="flex gap-2 justify-end">
              <Button variant="outline" onClick={() => setDeleteDialogOpen(false)}>
                Cancel
              </Button>
              <Button variant="destructive" onClick={handleDeleteSchedule}>
                Delete
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete field confirmation dialog */}
      <Dialog open={deleteFieldDialogOpen} onOpenChange={setDeleteFieldDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Field</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Are you sure you want to delete <strong>{field?.name}</strong>? This action cannot be undone.
            </p>
            {schedules.filter(s => s.status === "active").length > 0 && (
              <div className="bg-yellow-50 border border-yellow-200 rounded-md p-3">
                <p className="text-sm text-yellow-800">
                  <AlertCircle className="h-4 w-4 inline mr-1" />
                  Warning: This field has {schedules.filter(s => s.status === "active").length} active crop schedule(s). 
                  The server may prevent deletion if there are active schedules.
                </p>
              </div>
            )}
            <div className="flex gap-2 justify-end">
              <Button 
                variant="outline" 
                onClick={() => setDeleteFieldDialogOpen(false)}
                disabled={deletingField}
              >
                Cancel
              </Button>
              <Button 
                variant="destructive" 
                onClick={handleDeleteField}
                disabled={deletingField}
              >
                {deletingField ? "Deleting..." : "Delete Field"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
