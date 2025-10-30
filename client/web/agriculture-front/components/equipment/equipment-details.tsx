"use client"

import { useState, useEffect, useRef } from "react"
import Link from "next/link"
import { EquipmentAPI, type Equipment, type MaintenanceRecord } from "@/lib/api/equipment"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Skeleton } from "@/components/ui/skeleton"
import { ArrowLeft, Wrench, Calendar, DollarSign, Clock, Plus, CheckCircle, AlertTriangle, Edit, MoreHorizontal, Trash2 } from "lucide-react"
import { CreateMaintenanceForm, EditMaintenanceForm, DeleteMaintenanceDialog, EditEquipmentForm } from "./index"
import { MaintenanceCalendar } from "./maintenance-calendar"

interface EquipmentDetailsProps {
  equipmentId: string
}

export function EquipmentDetails({ equipmentId }: EquipmentDetailsProps) {
  const [equipment, setEquipment] = useState<Equipment | null>(null)
  const [maintenance, setMaintenance] = useState<MaintenanceRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [editingRecord, setEditingRecord] = useState<MaintenanceRecord | null>(null)
  const [deletingRecord, setDeletingRecord] = useState<MaintenanceRecord | null>(null)
  const [highlightedRecordId, setHighlightedRecordId] = useState<string | null>(null)
  const [editingEquipment, setEditingEquipment] = useState(false)

  useEffect(() => {
    loadEquipmentData()
  }, [equipmentId])

  const loadEquipmentData = async () => {
    try {
      setLoading(true)
      const [equipmentData, maintenanceData] = await Promise.all([
        EquipmentAPI.getEquipmentItem(equipmentId),
        EquipmentAPI.getMaintenanceRecords(equipmentId),
      ])

      setEquipment(equipmentData)
      setMaintenance(maintenanceData)
    } catch (err) {
      setError("Failed to load equipment data")
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const handleMaintenanceClick = (maintenanceId: string) => {
    // Switch to maintenance tab by finding and clicking it
    const maintenanceTab = document.querySelector('[data-tab="maintenance"]') as HTMLButtonElement
    if (maintenanceTab) {
      maintenanceTab.click()
    }
    
    setHighlightedRecordId(maintenanceId)
    
    // Scroll to the maintenance record after a short delay to allow tab to switch
    setTimeout(() => {
      const element = document.getElementById(`maintenance-${maintenanceId}`)
      if (element) {
        element.scrollIntoView({ behavior: "smooth", block: "center" })
      }
    }, 200)
    
    // Clear highlight after a few seconds
    setTimeout(() => {
      setHighlightedRecordId(null)
    }, 3000)
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "active":
        return "bg-green-100 text-green-800"
      case "maintenance":
        return "bg-yellow-100 text-yellow-800"
      case "out_of_service":
        return "bg-red-100 text-red-800"
      case "retired":
        return "bg-gray-100 text-gray-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  const getMaintenanceStatusIcon = (status: string) => {
    switch (status) {
      case "completed":
        return <CheckCircle className="h-4 w-4 text-green-600" />
      case "in_progress":
        return <Clock className="h-4 w-4 text-blue-600" />
      case "scheduled":
        return <Calendar className="h-4 w-4 text-orange-600" />
      default:
        return <AlertTriangle className="h-4 w-4 text-gray-600" />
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

  if (error || !equipment) {
    return (
      <div className="text-center py-12">
        <AlertTriangle className="mx-auto h-12 w-12 text-muted-foreground" />
        <h3 className="mt-4 text-lg font-semibold">Error loading equipment</h3>
        <p className="text-muted-foreground">{error || "Equipment not found"}</p>
        <Button asChild className="mt-4">
          <Link href="/equipment">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Equipment
          </Link>
        </Button>
      </div>
    )
  }

  const completedMaintenance = maintenance.filter((m) => m.status === "completed")
  const scheduledMaintenance = maintenance.filter((m) => m.status === "scheduled")
  const totalMaintenanceCost = completedMaintenance.reduce((sum, m) => sum + (typeof m.cost === 'number' ? m.cost : parseFloat(m.cost || '0')), 0)

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button variant="outline" size="icon" asChild>
          <Link href="/equipment">
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <div className="flex-1">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold tracking-tight">{equipment.name}</h2>
              <p className="text-muted-foreground">
                {equipment.manufacturer} {equipment.model}
              </p>
              <Badge className={getStatusColor(equipment.status)}>
                {equipment.status}
              </Badge>
            </div>
            <Button size="sm" onClick={() => setEditingEquipment(true)}>
              <Edit className="mr-2 h-4 w-4" />
              Edit Equipment
            </Button>
          </div>
        </div>
      </div>

      {/* Overview Cards */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Purchase Value</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${equipment.purchasePrice.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">{new Date(equipment.purchaseDate).toLocaleDateString()}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Operating Hours</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{equipment.operatingHours?.toLocaleString() || "N/A"}</div>
            <p className="text-xs text-muted-foreground">total hours</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Maintenance Cost</CardTitle>
            <Wrench className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${totalMaintenanceCost.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">total spent</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Next Service</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{scheduledMaintenance.length}</div>
            <p className="text-xs text-muted-foreground">scheduled</p>
          </CardContent>
        </Card>
      </div>

      {/* Detailed Information */}
      <Tabs defaultValue="details" className="space-y-4">
        <TabsList>
          <TabsTrigger value="details">Details</TabsTrigger>
          <TabsTrigger value="maintenance" data-tab="maintenance">Maintenance History</TabsTrigger>
          <TabsTrigger value="schedule">Schedule</TabsTrigger>
        </TabsList>

        <TabsContent value="details" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Equipment Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="font-medium">Type:</span>
                    <p className="capitalize">{equipment.type}</p>
                  </div>
                  <div>
                    <span className="font-medium">Serial Number:</span>
                    <p>{equipment.serialNumber}</p>
                  </div>
                  <div>
                    <span className="font-medium">Manufacturer:</span>
                    <p>{equipment.manufacturer}</p>
                  </div>
                  <div>
                    <span className="font-medium">Model:</span>
                    <p>{equipment.model}</p>
                  </div>
                  {equipment.fuelType && (
                    <div>
                      <span className="font-medium">Fuel Type:</span>
                      <p>{equipment.fuelType}</p>
                    </div>
                  )}
                  {equipment.location && (
                    <div>
                      <span className="font-medium">Location:</span>
                      <p>{equipment.location}</p>
                    </div>
                  )}
                </div>
                {equipment.notes && (
                  <div>
                    <span className="font-medium">Notes:</span>
                    <p className="text-sm text-muted-foreground mt-1">{equipment.notes}</p>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Status & Performance</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Current Status</span>
                  <Badge className={getStatusColor(equipment.status)}>{equipment.status}</Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Age</span>
                  <span className="text-sm">
                    {Math.floor(
                      (Date.now() - new Date(equipment.purchaseDate).getTime()) / (365.25 * 24 * 60 * 60 * 1000),
                    )}{" "}
                    years
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Maintenance Records</span>
                  <span className="text-sm">{maintenance.length} records</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Last Updated</span>
                  <span className="text-sm">{new Date(equipment.updatedAt).toLocaleDateString()}</span>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="maintenance" className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold">Maintenance History</h3>
            <CreateMaintenanceForm equipmentId={equipmentId} onSuccess={loadEquipmentData} />
          </div>

          {maintenance.length === 0 ? (
            <Card>
              <CardContent className="pt-6">
                <div className="text-center py-8">
                  <Wrench className="mx-auto h-12 w-12 text-muted-foreground" />
                  <h3 className="mt-4 text-lg font-semibold">No maintenance records</h3>
                  <p className="text-muted-foreground">Start tracking maintenance for this equipment.</p>
                  <Button className="mt-4">
                    <Plus className="mr-2 h-4 w-4" />
                    Add Record
                  </Button>
                </div>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {maintenance.map((record) => (
                <Card 
                  key={record.id} 
                  id={`maintenance-${record.id}`}
                  className={`transition-all ${
                    highlightedRecordId === record.id 
                      ? 'ring-2 ring-primary shadow-lg' 
                      : ''
                  }`}
                >
                  <CardContent className="pt-6">
                    <div className="flex items-start gap-3">
                      {getMaintenanceStatusIcon(record.status)}
                      <div className="flex-1">
                        <div className="flex items-center justify-between">
                          <h4 className="font-medium">{record.title}</h4>
                          <div className="flex items-center gap-2">
                            <Badge variant="outline">{record.status}</Badge>
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="sm">
                                  <MoreHorizontal className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem onClick={() => setEditingRecord(record)}>
                                  <Edit className="mr-2 h-4 w-4" />
                                  Edit
                                </DropdownMenuItem>
                                <DropdownMenuItem 
                                  onClick={() => setDeletingRecord(record)}
                                  className="text-destructive"
                                >
                                  <Trash2 className="mr-2 h-4 w-4" />
                                  Delete
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>
                        </div>
                        <p className="text-sm text-muted-foreground font-medium capitalize">{record.type}</p>
                        <p className="text-sm text-muted-foreground mt-1">{record.description}</p>
                        <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
                          <span>Scheduled: {new Date(record.scheduledDate).toLocaleDateString()}</span>
                          {record.completedDate && (
                            <span>Completed: {new Date(record.completedDate).toLocaleDateString()}</span>
                          )}
                          {record.cost && <span>Cost: ${typeof record.cost === 'number' ? record.cost.toFixed(2) : parseFloat(record.cost || '0').toFixed(2)}</span>}
                          {record.performedBy && <span>By: {record.performedBy}</span>}
                        </div>
                        {record.notes && <p className="text-sm text-muted-foreground mt-2">{record.notes}</p>}
                        {record.nextServiceDate && (
                          <p className="text-sm text-blue-600 mt-2">
                            Next service: {new Date(record.nextServiceDate).toLocaleDateString()}
                          </p>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="schedule" className="space-y-4">
          <MaintenanceCalendar maintenance={maintenance} onMaintenanceClick={handleMaintenanceClick} />
        </TabsContent>
      </Tabs>

      {/* Edit Maintenance Dialog */}
      {editingRecord && (
        <EditMaintenanceForm
          record={editingRecord}
          open={!!editingRecord}
          onOpenChange={(open) => !open && setEditingRecord(null)}
          onSuccess={loadEquipmentData}
        />
      )}

      {/* Delete Maintenance Dialog */}
      {deletingRecord && (
        <DeleteMaintenanceDialog
          record={deletingRecord}
          open={!!deletingRecord}
          onOpenChange={(open) => !open && setDeletingRecord(null)}
          onSuccess={loadEquipmentData}
        />
      )}

      {/* Edit Equipment Dialog */}
      {equipment && (
        <EditEquipmentForm
          equipment={equipment}
          open={editingEquipment}
          onOpenChange={setEditingEquipment}
          onSuccess={loadEquipmentData}
        />
      )}
    </div>
  )
}
