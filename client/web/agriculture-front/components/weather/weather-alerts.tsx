"use client"

import { useState } from "react"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import { 
  AlertTriangle, 
  Plus, 
  Edit, 
  Trash2, 
  Search, 
  RefreshCw, 
  Bell,
  BellOff,
  Clock,
  MapPin,
  Activity,
  CheckCircle,
  XCircle,
  Eye,
  EyeOff
} from "lucide-react"
import { weatherApi, type WeatherAlert } from "@/lib/api/weather"
import { useFields } from "@/lib/hooks/use-fields"
import { getCurrentTenantId } from "@/lib/utils/tenant"
import { toast } from "sonner"

export function WeatherAlerts() {
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedField, setSelectedField] = useState<string>("")
  const [showCreateDialog, setShowCreateDialog] = useState(false)
  const [showEditDialog, setShowEditDialog] = useState(false)
  const [editingAlert, setEditingAlert] = useState<WeatherAlert | null>(null)
  const [severityFilter, setSeverityFilter] = useState<string>("all")
  const [statusFilter, setStatusFilter] = useState<string>("all")
  
  const queryClient = useQueryClient()
  const { data: fields } = useFields()

  // Get all weather alerts - uses existing backend API
  const { data: allAlerts, isLoading, refetch } = useQuery({
    queryKey: ["weather-alerts", severityFilter, statusFilter],
    queryFn: () => weatherApi.getAllWeatherAlerts(),
  })

  // Get active alerts for selected field - uses existing backend API
  const { data: fieldAlerts } = useQuery({
    queryKey: ["field-weather-alerts", selectedField],
    queryFn: () => selectedField ? weatherApi.getActiveFieldWeatherAlerts(selectedField) : [],
    enabled: !!selectedField,
    refetchInterval: 900000, // 15 minutes
  })

  // Get tenant weather overview for alert context
  const { data: tenantOverview } = useQuery({
    queryKey: ["tenant-weather-overview"],
    queryFn: () => weatherApi.getTenantWeatherOverview(getCurrentTenantId()),
  })

  // Create weather alert mutation - uses existing backend API
  const createMutation = useMutation({
    mutationFn: (data: {
      type: string
      severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'
      title: string
      description: string
      location: string
      startTime: string
      endTime: string
    }) => weatherApi.createWeatherAlert(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["weather-alerts"] })
      queryClient.invalidateQueries({ queryKey: ["field-weather-alerts"] })
      setShowCreateDialog(false)
      toast.success("Weather alert created successfully")
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || "Failed to create weather alert")
    },
  })

  // Update weather alert mutation - uses existing backend API
  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<WeatherAlert> }) => 
      weatherApi.updateWeatherAlert(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["weather-alerts"] })
      queryClient.invalidateQueries({ queryKey: ["field-weather-alerts"] })
      setShowEditDialog(false)
      setEditingAlert(null)
      toast.success("Weather alert updated successfully")
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || "Failed to update weather alert")
    },
  })

  // Delete weather alert mutation - uses existing backend API
  const deleteMutation = useMutation({
    mutationFn: (id: string) => weatherApi.deleteWeatherAlert(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["weather-alerts"] })
      queryClient.invalidateQueries({ queryKey: ["field-weather-alerts"] })
      toast.success("Weather alert deleted successfully")
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || "Failed to delete weather alert")
    },
  })

  // Dismiss alert mutation - uses existing backend API
  const dismissMutation = useMutation({
    mutationFn: (id: string) => weatherApi.dismissWeatherAlert(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["weather-alerts"] })
      queryClient.invalidateQueries({ queryKey: ["field-weather-alerts"] })
      toast.success("Weather alert dismissed")
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || "Failed to dismiss alert")
    },
  })

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'CRITICAL': return 'destructive'
      case 'HIGH': return 'destructive'
      case 'MEDIUM': return 'default'
      case 'LOW': return 'secondary'
      default: return 'default'
    }
  }

  const getSeverityIcon = (severity: string) => {
    switch (severity) {
      case 'CRITICAL': return AlertTriangle
      case 'HIGH': return AlertTriangle
      case 'MEDIUM': return Bell
      case 'LOW': return Bell
      default: return Bell
    }
  }

  const isAlertActive = (alert: WeatherAlert) => {
    const now = new Date()
    const start = new Date(alert.startTime)
    const end = new Date(alert.endTime)
    return start <= now && end >= now
  }

  const filteredAlerts = allAlerts?.filter((alert) => {
    const matchesSearch = alert.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         alert.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         alert.location.toLowerCase().includes(searchTerm.toLowerCase())
    
    const matchesSeverity = severityFilter === "all" || alert.severity === severityFilter
    
    const matchesStatus = statusFilter === "all" || 
                         (statusFilter === "active" && isAlertActive(alert)) ||
                         (statusFilter === "expired" && !isAlertActive(alert))
    
    return matchesSearch && matchesSeverity && matchesStatus
  }) || []

  const handleCreateSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const formData = new FormData(e.currentTarget)
    
    createMutation.mutate({
      type: formData.get("type") as string,
      severity: formData.get("severity") as 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL',
      title: formData.get("title") as string,
      description: formData.get("description") as string,
      location: formData.get("location") as string,
      startTime: formData.get("startTime") as string,
      endTime: formData.get("endTime") as string,
    })
  }

  const handleEditSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!editingAlert) return
    
    const formData = new FormData(e.currentTarget)
    
    updateMutation.mutate({
      id: editingAlert.id,
      data: {
        type: formData.get("type") as string,
        severity: formData.get("severity") as 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL',
        title: formData.get("title") as string,
        description: formData.get("description") as string,
        location: formData.get("location") as string,
        startTime: formData.get("startTime") as string,
        endTime: formData.get("endTime") as string,
      }
    })
  }

  // Calculate alert statistics
  const alertStats = {
    total: allAlerts?.length || 0,
    active: allAlerts?.filter(isAlertActive).length || 0,
    critical: allAlerts?.filter(alert => alert.severity === 'CRITICAL').length || 0,
    fieldsWithAlerts: tenantOverview?.overview?.filter(f => f.weather?.alerts?.length > 0).length || 0,
  }

  return (
    <div className="space-y-6">
      {/* Header with Stats */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardContent className="flex items-center gap-3 pt-6">
            <Bell className="h-8 w-8 text-primary" />
            <div>
              <div className="text-2xl font-bold">{alertStats.total}</div>
              <div className="text-sm text-muted-foreground">Total Alerts</div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 pt-6">
            <Activity className="h-8 w-8 text-green-500" />
            <div>
              <div className="text-2xl font-bold">{alertStats.active}</div>
              <div className="text-sm text-muted-foreground">Active Now</div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 pt-6">
            <AlertTriangle className="h-8 w-8 text-red-500" />
            <div>
              <div className="text-2xl font-bold">{alertStats.critical}</div>
              <div className="text-sm text-muted-foreground">Critical</div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 pt-6">
            <MapPin className="h-8 w-8 text-blue-500" />
            <div>
              <div className="text-2xl font-bold">{alertStats.fieldsWithAlerts}</div>
              <div className="text-sm text-muted-foreground">Fields Affected</div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Active Critical Alerts Banner */}
      {allAlerts?.filter(alert => isAlertActive(alert) && alert.severity === 'CRITICAL').length > 0 && (
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription className="flex items-center justify-between">
            <div>
              <strong>Critical Weather Alerts Active!</strong> Immediate attention required for {allAlerts.filter(alert => isAlertActive(alert) && alert.severity === 'CRITICAL').length} critical weather conditions.
            </div>
            <Button variant="outline" size="sm" onClick={() => setSeverityFilter("CRITICAL")}>
              View Critical Alerts
            </Button>
          </AlertDescription>
        </Alert>
      )}

      <Tabs defaultValue="all" className="space-y-6">
        <TabsList>
          <TabsTrigger value="all">All Alerts</TabsTrigger>
          <TabsTrigger value="field">Field Alerts</TabsTrigger>
          <TabsTrigger value="manage">Manage Alerts</TabsTrigger>
        </TabsList>

        <TabsContent value="all" className="space-y-4">
          {/* Controls */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="relative w-64">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search alerts..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
              <Select value={severityFilter} onValueChange={setSeverityFilter}>
                <SelectTrigger className="w-32">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Severity</SelectItem>
                  <SelectItem value="CRITICAL">Critical</SelectItem>
                  <SelectItem value="HIGH">High</SelectItem>
                  <SelectItem value="MEDIUM">Medium</SelectItem>
                  <SelectItem value="LOW">Low</SelectItem>
                </SelectContent>
              </Select>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-32">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="expired">Expired</SelectItem>
                </SelectContent>
              </Select>
              <Button variant="outline" onClick={refetch}>
                <RefreshCw className="h-4 w-4 mr-2" />
                Refresh
              </Button>
            </div>
          </div>

          {/* Alerts List */}
          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <RefreshCw className="h-8 w-8 animate-spin" />
            </div>
          ) : filteredAlerts.length > 0 ? (
            <div className="space-y-4">
              {filteredAlerts.map((alert) => {
                const SeverityIcon = getSeverityIcon(alert.severity)
                const active = isAlertActive(alert)
                
                return (
                  <Card key={alert.id} className={active ? "border-l-4 border-l-orange-500" : ""}>
                    <CardContent className="pt-6">
                      <div className="flex items-start justify-between">
                        <div className="flex items-start gap-4">
                          <SeverityIcon className={`h-5 w-5 mt-1 ${
                            alert.severity === 'CRITICAL' ? 'text-red-500' :
                            alert.severity === 'HIGH' ? 'text-orange-500' :
                            alert.severity === 'MEDIUM' ? 'text-yellow-500' :
                            'text-blue-500'
                          }`} />
                          <div className="space-y-2">
                            <div className="flex items-center gap-3">
                              <h3 className="font-semibold">{alert.title}</h3>
                              <Badge variant={getSeverityColor(alert.severity) as any}>
                                {alert.severity}
                              </Badge>
                              {active ? (
                                <Badge variant="default" className="flex items-center gap-1">
                                  <Eye className="h-3 w-3" />
                                  Active
                                </Badge>
                              ) : (
                                <Badge variant="secondary" className="flex items-center gap-1">
                                  <EyeOff className="h-3 w-3" />
                                  Expired
                                </Badge>
                              )}
                            </div>
                            <p className="text-muted-foreground">{alert.description}</p>
                            <div className="flex items-center gap-4 text-sm text-muted-foreground">
                              <span className="flex items-center gap-1">
                                <MapPin className="h-3 w-3" />
                                {alert.location}
                              </span>
                              <span className="flex items-center gap-1">
                                <Clock className="h-3 w-3" />
                                {new Date(alert.startTime).toLocaleDateString()} - {new Date(alert.endTime).toLocaleDateString()}
                              </span>
                            </div>
                          </div>
                        </div>
                        
                        <div className="flex items-center gap-2">
                          {active && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => dismissMutation.mutate(alert.id)}
                              disabled={dismissMutation.isPending}
                            >
                              <BellOff className="h-4 w-4" />
                            </Button>
                          )}
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setEditingAlert(alert)
                              setShowEditDialog(true)
                            }}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              if (confirm("Are you sure you want to delete this alert?")) {
                                deleteMutation.mutate(alert.id)
                              }
                            }}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          ) : (
            <Card>
              <CardContent className="text-center py-12">
                <Bell className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
                <h3 className="text-lg font-medium mb-2">No Weather Alerts</h3>
                <p className="text-muted-foreground">
                  No weather alerts match your current filters
                </p>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="field" className="space-y-4">
          <div className="flex items-center gap-4 mb-6">
            <Select value={selectedField} onValueChange={setSelectedField}>
              <SelectTrigger className="w-64">
                <SelectValue placeholder="Select a field to view alerts" />
              </SelectTrigger>
              <SelectContent>
                {fields?.fields?.map((field) => (
                  <SelectItem key={field.id} value={field.id}>
                    <div className="flex items-center gap-2">
                      <MapPin className="h-4 w-4" />
                      {field.name}
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {selectedField ? (
            fieldAlerts && fieldAlerts.length > 0 ? (
              <div className="space-y-4">
                {fieldAlerts.map((alert) => {
                  const SeverityIcon = getSeverityIcon(alert.severity)
                  const active = isAlertActive(alert)
                  
                  return (
                    <Card key={alert.id} className={active ? "border-l-4 border-l-orange-500" : ""}>
                      <CardContent className="pt-6">
                        <div className="flex items-start gap-4">
                          <SeverityIcon className={`h-5 w-5 mt-1 ${
                            alert.severity === 'CRITICAL' ? 'text-red-500' :
                            alert.severity === 'HIGH' ? 'text-orange-500' :
                            alert.severity === 'MEDIUM' ? 'text-yellow-500' :
                            'text-blue-500'
                          }`} />
                          <div className="space-y-2">
                            <div className="flex items-center gap-3">
                              <h3 className="font-semibold">{alert.title}</h3>
                              <Badge variant={getSeverityColor(alert.severity) as any}>
                                {alert.severity}
                              </Badge>
                              {active && (
                                <Badge variant="default">Active</Badge>
                              )}
                            </div>
                            <p className="text-muted-foreground">{alert.description}</p>
                            <div className="text-sm text-muted-foreground">
                              {new Date(alert.startTime).toLocaleDateString()} - {new Date(alert.endTime).toLocaleDateString()}
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  )
                })}
              </div>
            ) : (
              <Card>
                <CardContent className="text-center py-12">
                  <CheckCircle className="h-16 w-16 mx-auto text-green-500 mb-4" />
                  <h3 className="text-lg font-medium mb-2">No Active Alerts</h3>
                  <p className="text-muted-foreground">
                    This field has no active weather alerts
                  </p>
                </CardContent>
              </Card>
            )
          ) : (
            <Card>
              <CardContent className="text-center py-12">
                <MapPin className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
                <h3 className="text-lg font-medium mb-2">Select a Field</h3>
                <p className="text-muted-foreground">
                  Choose a field from the dropdown above to view its weather alerts
                </p>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="manage" className="space-y-4">
          <div className="flex justify-end">
            <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  Create Alert
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl">
                <DialogHeader>
                  <DialogTitle>Create Weather Alert</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleCreateSubmit} className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="type">Alert Type</Label>
                      <Input name="type" placeholder="e.g., Storm Warning" required />
                    </div>
                    <div>
                      <Label htmlFor="severity">Severity</Label>
                      <Select name="severity" required>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="LOW">Low</SelectItem>
                          <SelectItem value="MEDIUM">Medium</SelectItem>
                          <SelectItem value="HIGH">High</SelectItem>
                          <SelectItem value="CRITICAL">Critical</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div>
                    <Label htmlFor="title">Title</Label>
                    <Input name="title" placeholder="Alert title" required />
                  </div>
                  <div>
                    <Label htmlFor="description">Description</Label>
                    <Textarea name="description" placeholder="Detailed description of the weather alert" required />
                  </div>
                  <div>
                    <Label htmlFor="location">Location</Label>
                    <Input name="location" placeholder="e.g., Northern Fields" required />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="startTime">Start Time</Label>
                      <Input name="startTime" type="datetime-local" required />
                    </div>
                    <div>
                      <Label htmlFor="endTime">End Time</Label>
                      <Input name="endTime" type="datetime-local" required />
                    </div>
                  </div>
                  <div className="flex justify-end gap-2">
                    <Button type="button" variant="outline" onClick={() => setShowCreateDialog(false)}>
                      Cancel
                    </Button>
                    <Button type="submit" disabled={createMutation.isPending}>
                      {createMutation.isPending ? "Creating..." : "Create Alert"}
                    </Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        </TabsContent>
      </Tabs>

      {/* Edit Dialog */}
      <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Edit Weather Alert</DialogTitle>
          </DialogHeader>
          {editingAlert && (
            <form onSubmit={handleEditSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="type">Alert Type</Label>
                  <Input name="type" defaultValue={editingAlert.type} required />
                </div>
                <div>
                  <Label htmlFor="severity">Severity</Label>
                  <Select name="severity" defaultValue={editingAlert.severity} required>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="LOW">Low</SelectItem>
                      <SelectItem value="MEDIUM">Medium</SelectItem>
                      <SelectItem value="HIGH">High</SelectItem>
                      <SelectItem value="CRITICAL">Critical</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div>
                <Label htmlFor="title">Title</Label>
                <Input name="title" defaultValue={editingAlert.title} required />
              </div>
              <div>
                <Label htmlFor="description">Description</Label>
                <Textarea name="description" defaultValue={editingAlert.description} required />
              </div>
              <div>
                <Label htmlFor="location">Location</Label>
                <Input name="location" defaultValue={editingAlert.location} required />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="startTime">Start Time</Label>
                  <Input 
                    name="startTime" 
                    type="datetime-local" 
                    defaultValue={new Date(editingAlert.startTime).toISOString().slice(0, 16)}
                    required 
                  />
                </div>
                <div>
                  <Label htmlFor="endTime">End Time</Label>
                  <Input 
                    name="endTime" 
                    type="datetime-local" 
                    defaultValue={new Date(editingAlert.endTime).toISOString().slice(0, 16)}
                    required 
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setShowEditDialog(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={updateMutation.isPending}>
                  {updateMutation.isPending ? "Updating..." : "Update Alert"}
                </Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
