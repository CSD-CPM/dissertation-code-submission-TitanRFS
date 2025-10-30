"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { EquipmentAPI, type Equipment, type InventoryItem, type MaintenanceRecord } from "@/lib/api/equipment"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Progress } from "@/components/ui/progress"
import {
  Wrench,
  Plus,
  Search,
  AlertTriangle,
  CheckCircle,
  Clock,
  Package,
  TrendingDown,
  Calendar,
  DollarSign,
  MoreVertical,
  Edit3,
  Trash2,
} from "lucide-react"
import { CreateEquipmentForm } from "./create-equipment-form"
import { CreateInventoryForm } from "./create-inventory-form"
import { EditInventoryForm } from "./edit-inventory-form"
import { CreateMaintenanceForm, EditMaintenanceForm, DeleteMaintenanceDialog } from "./index"
import { CreateStockMovementForm } from "./create-stock-movement-form"
import { CreateSupplierForm, EditSupplierForm, DeleteSupplierDialog } from "./index"

export function EquipmentOverview() {
  const [equipment, setEquipment] = useState<Equipment[]>([])
  const [inventory, setInventory] = useState<InventoryItem[]>([])
  const [maintenance, setMaintenance] = useState<MaintenanceRecord[]>([])
  const [suppliers, setSuppliers] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [editingMaintenanceRecord, setEditingMaintenanceRecord] = useState<MaintenanceRecord | null>(null)
  const [deletingMaintenanceRecord, setDeletingMaintenanceRecord] = useState<MaintenanceRecord | null>(null)
  const [editingSupplier, setEditingSupplier] = useState<any>(null)
  const [deletingSupplier, setDeletingSupplier] = useState<any>(null)
  const [selectedType, setSelectedType] = useState<string>("all")
  const [error, setError] = useState("")
  const [editingItem, setEditingItem] = useState<InventoryItem | null>(null)
  const [editDialogOpen, setEditDialogOpen] = useState(false)

  // Helper function for unit conversions
  const getUnitConversion = (value: number, unit: string): string | null => {
    switch (unit) {
      case 'tons':
        return `${(value * 1000).toFixed(0)} kg`
      case 'kg':
        return value >= 1000 ? `${(value / 1000).toFixed(2)} tons` : null
      case 'lb':
        return `${(value * 0.453592).toFixed(1)} kg`
      case 'gallons':
        return `${(value * 3.78541).toFixed(1)} liters`
      case 'liter':
        return value >= 3.78541 ? `${(value / 3.78541).toFixed(1)} gallons` : null
      default:
        return null
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  const handleEditItem = (item: InventoryItem) => {
    setEditingItem(item)
    setEditDialogOpen(true)
  }

  const handleDeleteItem = async (item: InventoryItem) => {
    if (!confirm(`Are you sure you want to delete "${item.name}"? This action cannot be undone.`)) {
      return
    }

    try {
      await EquipmentAPI.deleteInventoryItem(item.id)
      await loadData() // Reload data after successful deletion
    } catch (err) {
      console.error("Failed to delete inventory item:", err)
      alert("Failed to delete inventory item. Please try again.")
    }
  }

  const loadData = async () => {
    try {
      setLoading(true)
      
      // Load data independently to prevent one failure from blocking others
      const [equipmentResult, inventoryResult, maintenanceResult, suppliersResult] = await Promise.allSettled([
        EquipmentAPI.getEquipment(),
        EquipmentAPI.getInventory(),
        EquipmentAPI.getMaintenanceRecords(),
        EquipmentAPI.getSuppliers(),
      ])
      
      // Handle equipment data
      if (equipmentResult.status === 'fulfilled') {
        setEquipment(equipmentResult.value.equipment || [])
      } else {
        console.error('Failed to load equipment:', equipmentResult.reason)
      }
      
      // Handle inventory data
      if (inventoryResult.status === 'fulfilled') {
        setInventory(inventoryResult.value || [])
      } else {
        console.error('Failed to load inventory:', inventoryResult.reason)
      }
      
      // Handle maintenance data
      if (maintenanceResult.status === 'fulfilled') {
        setMaintenance(maintenanceResult.value || [])
      } else {
        console.error('Failed to load maintenance:', maintenanceResult.reason)
      }
      
      // Handle suppliers data (allow to fail gracefully)
      if (suppliersResult.status === 'fulfilled') {
        setSuppliers(suppliersResult.value || [])
      } else {
        console.warn('Failed to load suppliers (non-critical):', suppliersResult.reason)
        setSuppliers([]) // Set empty array instead of failing
      }
      
    } catch (err) {
      setError("Failed to load equipment data")
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const filteredEquipment = equipment.filter((item) => {
    const matchesSearch =
      item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.manufacturer.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.model.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesType = selectedType === "all" || item.type === selectedType
    return matchesSearch && matchesType
  })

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

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "active":
        return <CheckCircle className="h-4 w-4 text-green-600" />
      case "maintenance":
        return <Clock className="h-4 w-4 text-yellow-600" />
      case "out_of_service":
        return <AlertTriangle className="h-4 w-4 text-red-600" />
      default:
        return <Wrench className="h-4 w-4 text-gray-600" />
    }
  }

  const lowStockItems = inventory.filter((item) => item.currentStock <= item.minimumStock)
  const operationalEquipment = equipment.filter((item) => item.status === "active")
  const maintenanceDue = maintenance.filter((record) => record.status === "scheduled")

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <Skeleton className="h-8 w-48" />
            <Skeleton className="h-4 w-64 mt-2" />
          </div>
          <Skeleton className="h-10 w-32" />
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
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

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Equipment & Inventory</h2>
          <p className="text-muted-foreground">Manage your farm equipment and inventory supplies</p>
        </div>
        <div className="flex gap-2">
          <CreateSupplierForm onSuccess={loadData} />
          <CreateStockMovementForm onSuccess={loadData} />
          <CreateInventoryForm onSuccess={loadData} />
          <CreateMaintenanceForm onSuccess={loadData} />
          <CreateEquipmentForm onSuccess={loadData} />
        </div>
      </div>

      {error && (
        <div className="rounded-md bg-destructive/15 p-4">
          <p className="text-sm text-destructive">{error}</p>
        </div>
      )}

      {/* Overview Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Equipment</CardTitle>
            <Wrench className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{equipment.length}</div>
            <p className="text-xs text-muted-foreground">{operationalEquipment.length} active</p>
            <Progress value={equipment.length > 0 ? (operationalEquipment.length / equipment.length) * 100 : 0} className="mt-2" />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Maintenance Due</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{maintenanceDue.length}</div>
            <p className="text-xs text-muted-foreground">scheduled maintenance</p>
            <Progress value={maintenanceDue.length > 0 ? 75 : 0} className="mt-2" />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Inventory Items</CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{inventory.length}</div>
            <p className="text-xs text-muted-foreground">{lowStockItems.length} low stock</p>
            <Progress value={inventory.length > 0 ? ((inventory.length - lowStockItems.length) / inventory.length) * 100 : 100} className="mt-2" />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Value</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              ${equipment.reduce((sum, item) => sum + (typeof item.purchasePrice === 'number' ? item.purchasePrice : parseFloat(item.purchasePrice || '0')), 0).toLocaleString()}
            </div>
            <p className="text-xs text-muted-foreground">equipment value</p>
            <Progress value={equipment.length > 0 ? Math.min((equipment.reduce((sum, item) => sum + (typeof item.purchasePrice === 'number' ? item.purchasePrice : parseFloat(item.purchasePrice || '0')), 0) / 1000000) * 100, 100) : 0} className="mt-2" />
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="equipment" className="space-y-4">
        <TabsList>
          <TabsTrigger value="equipment">Equipment</TabsTrigger>
          <TabsTrigger value="inventory">Inventory</TabsTrigger>
          <TabsTrigger value="maintenance">Maintenance</TabsTrigger>
          <TabsTrigger value="suppliers">Suppliers</TabsTrigger>
        </TabsList>

        <TabsContent value="equipment" className="space-y-4">
          {/* Search and Filters */}
          <div className="flex items-center gap-4">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search equipment..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9"
              />
            </div>
            <div className="flex gap-2">
              {["all", "tractor", "harvester", "planter", "sprayer", "tool"].map((type) => (
                <Button
                  key={type}
                  variant={selectedType === type ? "default" : "outline"}
                  size="sm"
                  onClick={() => setSelectedType(type)}
                >
                  {type === "all" ? "All" : type.charAt(0).toUpperCase() + type.slice(1)}
                </Button>
              ))}
            </div>
          </div>

          {/* Equipment Grid */}
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filteredEquipment.map((item) => (
              <Card key={item.id} className="hover:shadow-md transition-shadow">
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div>
                      <CardTitle className="text-lg">{item.name}</CardTitle>
                      <CardDescription>
                        {item.manufacturer} {item.model}
                      </CardDescription>
                    </div>
                    <Badge className={getStatusColor(item.status)}>{item.status}</Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div className="flex items-center gap-2">
                      {getStatusIcon(item.status)}
                      <span className="text-sm capitalize">{item.type}</span>
                    </div>
                    <div className="text-sm text-muted-foreground">
                      <p>Serial: {item.serialNumber}</p>
                      <p>Purchased: {new Date(item.purchaseDate).toLocaleDateString()}</p>
                      <p>Value: ${item.purchasePrice.toLocaleString()}</p>
                      {item.operatingHours && <p>Hours: {item.operatingHours.toLocaleString()}</p>}
                    </div>
                    <div className="pt-2">
                      <Button asChild variant="outline" className="w-full bg-transparent">
                        <Link href={`/equipment/${item.id}`}>View Details</Link>
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {filteredEquipment.length === 0 && (
            <div className="text-center py-12">
              <Wrench className="mx-auto h-12 w-12 text-muted-foreground" />
              <h3 className="mt-4 text-lg font-semibold">No equipment found</h3>
              <p className="text-muted-foreground">
                {searchTerm ? "Try adjusting your search terms." : "Get started by adding your first equipment."}
              </p>
            </div>
          )}
        </TabsContent>

        <TabsContent value="inventory" className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold">Inventory Items</h3>
            <div className="flex gap-2">
              <CreateStockMovementForm onSuccess={loadData} />
              <CreateInventoryForm onSuccess={loadData} />
            </div>
          </div>

          {/* Low Stock Alert */}
          {lowStockItems.length > 0 && (
            <Card className="border-orange-200 bg-orange-50">
              <CardHeader>
                <div className="flex items-center gap-2">
                  <TrendingDown className="h-5 w-5 text-orange-600" />
                  <CardTitle className="text-orange-800">Low Stock Alert</CardTitle>
                </div>
                <CardDescription className="text-orange-700">
                  {lowStockItems.length} items are running low on stock
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {lowStockItems.slice(0, 3).map((item) => (
                    <div key={item.id} className="flex items-center justify-between text-sm">
                      <span className="font-medium">{item.name}</span>
                      <span className="text-orange-700">
                        {typeof item.currentStock === 'number' ? item.currentStock : parseFloat(item.currentStock || '0') || 0} / {typeof item.minimumStock === 'number' ? item.minimumStock : parseFloat(item.minimumStock || '0') || 0} {item.unit}
                      </span>
                    </div>
                  ))}
                  {lowStockItems.length > 3 && (
                    <p className="text-sm text-orange-700">+{lowStockItems.length - 3} more items</p>
                  )}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Inventory Grid */}
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {inventory.slice(0, 12).map((item) => (
              <Card key={item.id}>
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <CardTitle className="text-lg">{item.name}</CardTitle>
                      <CardDescription className="capitalize">{item.category}</CardDescription>
                    </div>
                    <div className="flex items-center gap-2">
                      {item.currentStock <= item.minimumStock && (
                        <Badge variant="outline" className="text-orange-600 border-orange-600">
                          Low Stock
                        </Badge>
                      )}
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="sm">
                            <MoreVertical className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => handleEditItem(item)}>
                            <Edit3 className="mr-2 h-4 w-4" />
                            Edit Details
                          </DropdownMenuItem>
                          <DropdownMenuItem 
                            onClick={() => handleDeleteItem(item)}
                            className="text-red-600 focus:text-red-600"
                          >
                            <Trash2 className="mr-2 h-4 w-4" />
                            Delete Item
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span>Current Stock:</span>
                      <span className="font-medium">
                        {typeof item.currentStock === 'number' ? item.currentStock : parseFloat(item.currentStock || '0') || 0} {item.unit}
                        {(() => {
                          const currentValue = typeof item.currentStock === 'number' ? item.currentStock : parseFloat(item.currentStock || '0') || 0;
                          const conversion = getUnitConversion(currentValue, item.unit);
                          return conversion ? (
                            <span className="text-xs text-muted-foreground ml-1">
                              ({conversion})
                            </span>
                          ) : null;
                        })()}
                      </span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span>Minimum:</span>
                      <span>
                        {typeof item.minimumStock === 'number' ? item.minimumStock : parseFloat(item.minimumStock || '0') || 0} {item.unit}
                        {(() => {
                          const minValue = typeof item.minimumStock === 'number' ? item.minimumStock : parseFloat(item.minimumStock || '0') || 0;
                          const conversion = getUnitConversion(minValue, item.unit);
                          return conversion ? (
                            <span className="text-xs text-muted-foreground ml-1">
                              ({conversion})
                            </span>
                          ) : null;
                        })()}
                      </span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span>Unit Cost:</span>
                      <span>${typeof item.unitCost === 'number' ? item.unitCost.toFixed(2) : parseFloat(item.unitCost || '0').toFixed(2)}</span>
                    </div>
                    <Progress
                      value={(() => {
                        const current = typeof item.currentStock === 'number' ? item.currentStock : parseFloat(item.currentStock || '0');
                        const maximum = item.maximumStock 
                          ? (typeof item.maximumStock === 'number' ? item.maximumStock : parseFloat(item.maximumStock || '0'))
                          : (typeof item.minimumStock === 'number' ? item.minimumStock * 2 : parseFloat(item.minimumStock || '0') * 2);
                        return maximum > 0 ? (current / maximum) * 100 : 0;
                      })()}
                      className="mt-2"
                    />
                    {item.expiryDate && (
                      <p className="text-xs text-muted-foreground">
                        Expires: {new Date(item.expiryDate).toLocaleDateString()}
                      </p>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {inventory.length === 0 && (
            <div className="text-center py-12">
              <Package className="mx-auto h-12 w-12 text-muted-foreground" />
              <h3 className="mt-4 text-lg font-semibold">No inventory items</h3>
              <p className="text-muted-foreground">Start tracking your supplies and materials.</p>
              <div className="mt-4">
                <CreateInventoryForm onSuccess={loadData} />
              </div>
            </div>
          )}
        </TabsContent>

        <TabsContent value="maintenance" className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold">Maintenance Schedule</h3>
            <CreateMaintenanceForm onSuccess={loadData} />
          </div>

          <div className="space-y-4">
            {maintenance.slice(0, 10).map((record) => (
              <Card key={record.id}>
                <CardContent className="pt-6">
                  <div className="flex items-start gap-3">
                    {record.status === "completed" ? (
                      <CheckCircle className="h-4 w-4 text-green-600" />
                    ) : record.status === "in_progress" ? (
                      <Clock className="h-4 w-4 text-blue-600" />
                    ) : (
                      <AlertTriangle className="h-4 w-4 text-orange-600" />
                    )}
                    <div className="flex-1">
                      <div className="flex items-center justify-between">
                        <h4 className="font-medium">{record.title || record.type}</h4>
                        <div className="flex items-center gap-2">
                          <Badge variant="outline">{record.status}</Badge>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="sm">
                                <MoreVertical className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem onClick={() => setEditingMaintenanceRecord(record)}>
                                <Edit3 className="mr-2 h-4 w-4" />
                                Edit
                              </DropdownMenuItem>
                              <DropdownMenuItem 
                                onClick={() => setDeletingMaintenanceRecord(record)}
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
                      </div>
                      {record.notes && <p className="text-sm text-muted-foreground mt-2">{record.notes}</p>}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {maintenance.length === 0 && (
            <div className="text-center py-12">
              <Calendar className="mx-auto h-12 w-12 text-muted-foreground" />
              <h3 className="mt-4 text-lg font-semibold">No maintenance records</h3>
              <p className="text-muted-foreground">Schedule maintenance to keep your equipment running smoothly.</p>
              <div className="mt-4">
                <CreateMaintenanceForm onSuccess={loadData} />
              </div>
            </div>
          )}
        </TabsContent>

        <TabsContent value="suppliers" className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold">Suppliers</h3>
            <CreateSupplierForm onSuccess={loadData} />
          </div>

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {suppliers.map((supplier) => (
              <Card key={supplier.id} className="hover:shadow-md transition-shadow">
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div>
                      <CardTitle className="text-lg">{supplier.name}</CardTitle>
                      <CardDescription className="capitalize">{supplier.category}</CardDescription>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge className={supplier.status === 'active' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}>
                        {supplier.status}
                      </Badge>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="sm">
                            <MoreVertical className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => setEditingSupplier(supplier)}>
                            <Edit3 className="mr-2 h-4 w-4" />
                            Edit
                          </DropdownMenuItem>
                          <DropdownMenuItem 
                            onClick={() => setDeletingSupplier(supplier)}
                            className="text-destructive"
                          >
                            <Trash2 className="mr-2 h-4 w-4" />
                            Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {supplier.contactPerson && (
                      <p className="text-sm text-muted-foreground">
                        <span className="font-medium">Contact:</span> {supplier.contactPerson}
                      </p>
                    )}
                    {supplier.email && (
                      <p className="text-sm text-muted-foreground">
                        <span className="font-medium">Email:</span> {supplier.email}
                      </p>
                    )}
                    {supplier.phone && (
                      <p className="text-sm text-muted-foreground">
                        <span className="font-medium">Phone:</span> {supplier.phone}
                      </p>
                    )}
                    {supplier.address && (
                      <p className="text-sm text-muted-foreground">
                        <span className="font-medium">Address:</span> {supplier.address}
                      </p>
                    )}
                    {supplier.paymentTerms && (
                      <p className="text-sm text-muted-foreground">
                        <span className="font-medium">Payment Terms:</span> {supplier.paymentTerms}
                      </p>
                    )}
                    <div className="text-xs text-muted-foreground mt-2">
                      Created: {new Date(supplier.createdAt).toLocaleDateString()}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {suppliers.length === 0 && (
            <div className="text-center py-12">
              <Package className="mx-auto h-12 w-12 text-muted-foreground" />
              <h3 className="mt-4 text-lg font-semibold">No suppliers found</h3>
              <p className="text-muted-foreground">Start by adding your first supplier.</p>
              <div className="mt-4">
                <CreateSupplierForm onSuccess={loadData} />
              </div>
            </div>
          )}
        </TabsContent>
      </Tabs>
      
      {/* Edit Inventory Dialog */}
      {editingItem && (
        <EditInventoryForm
          item={editingItem}
          open={editDialogOpen}
          onOpenChange={setEditDialogOpen}
          onSuccess={loadData}
        />
      )}

      {/* Edit Maintenance Dialog */}
      {editingMaintenanceRecord && (
        <EditMaintenanceForm
          record={editingMaintenanceRecord}
          open={!!editingMaintenanceRecord}
          onOpenChange={(open) => !open && setEditingMaintenanceRecord(null)}
          onSuccess={loadData}
        />
      )}

      {/* Delete Maintenance Dialog */}
      {deletingMaintenanceRecord && (
        <DeleteMaintenanceDialog
          record={deletingMaintenanceRecord}
          open={!!deletingMaintenanceRecord}
          onOpenChange={(open) => !open && setDeletingMaintenanceRecord(null)}
          onSuccess={loadData}
        />
      )}

      {/* Edit Supplier Dialog */}
      {editingSupplier && (
        <EditSupplierForm
          supplier={editingSupplier}
          open={!!editingSupplier}
          onOpenChange={(open) => !open && setEditingSupplier(null)}
          onSuccess={loadData}
        />
      )}

      {/* Delete Supplier Dialog */}
      {deletingSupplier && (
        <DeleteSupplierDialog
          supplier={deletingSupplier}
          open={!!deletingSupplier}
          onOpenChange={(open) => !open && setDeletingSupplier(null)}
          onSuccess={loadData}
        />
      )}
    </div>
  )
}
