"use client"

import { useState } from "react"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { 
  MapPin, 
  Plus, 
  RefreshCw, 
  Link, 
  Thermometer,
  AlertTriangle,
  Cloud,
  Users,
  Activity,
  CheckCircle,
  XCircle
} from "lucide-react"
import { weatherApi } from "@/lib/api/weather"
import { FieldsAPI } from "@/lib/api/fields"
import { useFields } from "@/lib/hooks/use-fields"
import { toast } from "sonner"
import { getCurrentTenantId } from "@/lib/utils/tenant"

export function FieldWeatherManager() {
  const [selectedField, setSelectedField] = useState<string>("")
  const [showAssociateDialog, setShowAssociateDialog] = useState(false)
  const [showBulkDialog, setShowBulkDialog] = useState(false)
  const [nearbyRadius, setNearbyRadius] = useState("50")
  const [nearbyCoords, setNearbyCoords] = useState({ latitude: "", longitude: "" })
  
  const queryClient = useQueryClient()
  const { data: fields } = useFields()

  // Get tenant weather overview (using mock tenant ID)
  const { data: tenantOverview, isLoading: loadingOverview, refetch: refetchOverview } = useQuery({
    queryKey: ["tenant-weather-overview"],
    queryFn: () => weatherApi.getTenantWeatherOverview(getCurrentTenantId()),
  })

  // Get field weather summary for selected field
  const { data: fieldSummary, isLoading: loadingSummary } = useQuery({
    queryKey: ["field-weather-summary", selectedField],
    queryFn: () => selectedField ? weatherApi.getFieldWeatherSummary(selectedField) : null,
    enabled: !!selectedField,
  })

  // Get active alerts for selected field
  const { data: fieldAlerts } = useQuery({
    queryKey: ["field-weather-alerts", selectedField],
    queryFn: () => selectedField ? weatherApi.getActiveFieldWeatherAlerts(selectedField) : [],
    enabled: !!selectedField,
  })

  // Get nearby weather data
  const { data: nearbyWeather, isLoading: loadingNearby, refetch: searchNearby } = useQuery({
    queryKey: ["nearby-weather", nearbyCoords, nearbyRadius],
    queryFn: () => weatherApi.getNearbyWeatherData(
      parseFloat(nearbyCoords.latitude),
      parseFloat(nearbyCoords.longitude),
      parseInt(nearbyRadius)
    ),
    enabled: false, // Manual trigger only
  })

  // Associate field with weather location
  const associateMutation = useMutation({
    mutationFn: (data: {
      fieldId: string
      latitude: number
      longitude: number
      name?: string
    }) => weatherApi.associateFieldWithWeatherLocation(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tenant-weather-overview"] })
      queryClient.invalidateQueries({ queryKey: ["field-weather-summary"] })
      setShowAssociateDialog(false)
      toast.success("Field associated with weather location successfully")
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || "Failed to associate field")
    },
  })

  // Auto-associate all fields with weather
  const autoAssociateMutation = useMutation({
    mutationFn: () => FieldsAPI.bulkAssociateFieldsWithWeather(),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["tenant-weather-overview"] })
      queryClient.invalidateQueries({ queryKey: ["field-weather-summary"] })
      toast.success(data.message || `Successfully associated ${data.associatedCount} fields with weather tracking`)
    },
    onError: (error: any) => {
      toast.error(error.message || "Failed to auto-associate fields")
    },
  })

  // Bulk associate fields
  const bulkAssociateMutation = useMutation({
    mutationFn: (data: Array<{
      fieldId: string
      latitude: number
      longitude: number
      name?: string
    }>) => weatherApi.bulkAssociateFieldsWithWeatherLocations(data),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["tenant-weather-overview"] })
      setShowBulkDialog(false)
      toast.success(`Successfully associated ${data.locationLinks.length} fields`)
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || "Failed to bulk associate fields")
    },
  })

  // Sync weather data for fields
  const syncMutation = useMutation({
    mutationFn: (fieldIds: string[]) => weatherApi.syncWeatherDataForFields(fieldIds),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["tenant-weather-overview"] })
      queryClient.invalidateQueries({ queryKey: ["field-weather-summary"] })
      toast.success(`Synced weather data for ${data.syncedCount} fields`)
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || "Failed to sync weather data")
    },
  })

  const handleAssociateSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const formData = new FormData(e.currentTarget)
    
    associateMutation.mutate({
      fieldId: formData.get("fieldId") as string,
      latitude: parseFloat(formData.get("latitude") as string),
      longitude: parseFloat(formData.get("longitude") as string),
      name: formData.get("name") as string || undefined,
    })
  }

  const handleNearbySearch = () => {
    if (!nearbyCoords.latitude || !nearbyCoords.longitude) {
      toast.error("Please enter latitude and longitude")
      return
    }
    searchNearby()
  }

  const handleSyncAll = () => {
    if (tenantOverview?.overview) {
      const fieldIds = tenantOverview.overview.map(f => f.field.id)
      syncMutation.mutate(fieldIds)
    }
  }

  const handleSyncSelected = () => {
    if (selectedField) {
      syncMutation.mutate([selectedField])
    }
  }

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'CRITICAL': return 'destructive'
      case 'HIGH': return 'destructive'
      case 'MEDIUM': return 'default'
      case 'LOW': return 'secondary'
      default: return 'default'
    }
  }

  return (
    <div className="space-y-6">
      {/* Tenant Overview Stats */}
      {tenantOverview && (
        <div className="grid gap-4 md:grid-cols-4">
          <Card>
            <CardContent className="flex items-center gap-3 pt-6">
              <Users className="h-8 w-8 text-primary" />
              <div>
                <div className="text-2xl font-bold">{tenantOverview.summary.totalFields}</div>
                <div className="text-sm text-muted-foreground">Total Fields</div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="flex items-center gap-3 pt-6">
              <Cloud className="h-8 w-8 text-green-500" />
              <div>
                <div className="text-2xl font-bold">{tenantOverview.summary.fieldsWithWeather}</div>
                <div className="text-sm text-muted-foreground">With Weather</div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="flex items-center gap-3 pt-6">
              <AlertTriangle className="h-8 w-8 text-orange-500" />
              <div>
                <div className="text-2xl font-bold">{tenantOverview.overview.reduce((count, field) => count + (field.weather?.alerts?.length || 0), 0)}</div>
                <div className="text-sm text-muted-foreground">Active Alerts</div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="flex items-center gap-3 pt-6">
              <Activity className="h-8 w-8 text-blue-500" />
              <div>
                <div className="text-sm font-bold">
                  {tenantOverview.overview.length > 0 && tenantOverview.overview.some(f => f.field.lastWeatherUpdate)
                    ? new Date(Math.max(...tenantOverview.overview.filter(f => f.field.lastWeatherUpdate).map(f => new Date(f.field.lastWeatherUpdate).getTime()))).toLocaleDateString()
                    : "Never"
                  }
                </div>
                <div className="text-sm text-muted-foreground">Last Update</div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList>
          <TabsTrigger value="overview">Field Overview</TabsTrigger>
          <TabsTrigger value="details">Field Details</TabsTrigger>
          <TabsTrigger value="associate">Associate Fields</TabsTrigger>
          <TabsTrigger value="nearby">Nearby Weather</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-medium">Fields Weather Overview</h3>
            <div className="flex gap-2">
              <Button variant="outline" onClick={refetchOverview}>
                <RefreshCw className="h-4 w-4 mr-2" />
                Refresh
              </Button>
              <Button onClick={handleSyncAll} disabled={syncMutation.isPending}>
                <RefreshCw className="h-4 w-4 mr-2" />
                {syncMutation.isPending ? "Syncing..." : "Sync All"}
              </Button>
            </div>
          </div>

          {loadingOverview ? (
            <Card>
              <CardContent className="flex items-center justify-center py-12">
                <RefreshCw className="h-8 w-8 animate-spin text-muted-foreground" />
              </CardContent>
            </Card>
          ) : tenantOverview?.overview && tenantOverview.overview.length > 0 ? (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {tenantOverview.overview.map((fieldData) => (
                <Card key={fieldData.field.id} className="cursor-pointer hover:shadow-md transition-shadow" 
                      onClick={() => setSelectedField(fieldData.field.id)}>
                  <CardContent className="pt-6">
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <h4 className="font-medium">{fieldData.field.name}</h4>
                        <Badge variant={fieldData.weather?.alerts?.length && fieldData.weather?.alerts?.length > 0 ? "destructive" : "secondary"}>
                          {fieldData.weather?.alerts?.length || 0} alerts
                        </Badge>
                      </div>
                      
                      <div className="flex items-center gap-4">
                        <div className="flex items-center gap-2">
                          <Thermometer className="h-4 w-4 text-primary" />
                          <span className="text-lg font-bold">{(fieldData.weather?.current?.temperature?.current ?? fieldData.weather?.current?.temperature) ?? 'N/A'}°C</span>
                        </div>
                        <div className="text-sm text-muted-foreground capitalize">
                          {fieldData.weather?.current?.condition?.description ?? fieldData.weather?.current?.condition?.main ?? 'No data'}
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-2">
                        {fieldData.hasWeatherData ? (
                          <CheckCircle className="h-4 w-4 text-green-500" />
                        ) : (
                          <XCircle className="h-4 w-4 text-red-500" />
                        )}
                        <span className="text-sm text-muted-foreground">
                          {fieldData.hasWeatherData ? "Weather data available" : "No weather data"}
                        </span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <Card>
              <CardContent className="text-center py-12">
                <Cloud className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                <h3 className="text-lg font-medium mb-2">No Fields Found</h3>
                <p className="text-muted-foreground">
                  No fields with weather data found. Associate fields with weather locations to get started.
                </p>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="details" className="space-y-4">
          <div className="flex items-center gap-4">
            <Select value={selectedField} onValueChange={setSelectedField}>
              <SelectTrigger className="w-64">
                <SelectValue placeholder="Select a field" />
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
            {selectedField && (
              <Button onClick={handleSyncSelected} disabled={syncMutation.isPending}>
                <RefreshCw className="h-4 w-4 mr-2" />
                Sync Weather
              </Button>
            )}
          </div>

          {selectedField ? (
            loadingSummary ? (
              <Card>
                <CardContent className="flex items-center justify-center py-12">
                  <RefreshCw className="h-8 w-8 animate-spin text-muted-foreground" />
                </CardContent>
              </Card>
            ) : fieldSummary ? (
              <div className="space-y-6">
                {/* Field Alerts */}
                {fieldAlerts && fieldAlerts.length > 0 && (
                  <div className="space-y-2">
                    <h4 className="font-medium">Active Weather Alerts</h4>
                    {fieldAlerts.map((alert) => (
                      <Alert key={alert.id} variant="destructive">
                        <AlertTriangle className="h-4 w-4" />
                        <AlertDescription>
                          <div className="flex items-center justify-between">
                            <div>
                              <div className="font-medium">{alert.title}</div>
                              <div className="text-sm">{alert.description}</div>
                            </div>
                            <Badge variant={getSeverityColor(alert.severity) as any}>
                              {alert.severity}
                            </Badge>
                          </div>
                        </AlertDescription>
                      </Alert>
                    ))}
                  </div>
                )}

                {/* Current Weather */}
                <Card>
                  <CardHeader>
                    <CardTitle>Current Weather</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid gap-4 md:grid-cols-2">
                      <div className="space-y-2">
                        <div className="text-3xl font-bold">
                          {fieldSummary.currentWeather?.temperature}°C
                        </div>
                        <div className="text-muted-foreground capitalize">
                          {fieldSummary.currentWeather?.condition}
                        </div>
                      </div>
                      <div className="space-y-2 text-sm">
                        <div>Humidity: {fieldSummary.currentWeather?.humidity}%</div>
                        <div>Wind: {fieldSummary.currentWeather?.windSpeed} km/h</div>
                        {fieldSummary.currentWeather?.pressure && (
                          <div>Pressure: {fieldSummary.currentWeather.pressure} hPa</div>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Location Info */}
                <Card>
                  <CardHeader>
                    <CardTitle>Weather Location</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <MapPin className="h-4 w-4" />
                        <span>{fieldSummary.locationLink?.name}</span>
                      </div>
                      <div className="text-sm text-muted-foreground">
                        📍 {fieldSummary.locationLink?.latitude}, {fieldSummary.locationLink?.longitude}
                      </div>
                      {fieldSummary.locationLink?.timezone && (
                        <div className="text-sm text-muted-foreground">
                          🕒 {fieldSummary.locationLink.timezone}
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>

                {/* Forecast */}
                {fieldSummary.forecast && fieldSummary.forecast.length > 0 && (
                  <Card>
                    <CardHeader>
                      <CardTitle>Weather Forecast</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-3">
                        {fieldSummary.forecast.slice(0, 5).map((day, index) => (
                          <div key={index} className="flex items-center justify-between p-3 border rounded">
                            <div>
                              <div className="font-medium">
                                {new Date(day.timestamp).toLocaleDateString("en-US", { 
                                  weekday: "short", 
                                  month: "short", 
                                  day: "numeric" 
                                })}
                              </div>
                              <div className="text-sm text-muted-foreground capitalize">
                                {day.condition}
                              </div>
                            </div>
                            <div className="text-right">
                              <div className="font-bold">{day.temperature}°C</div>
                              {day.humidity && (
                                <div className="text-sm text-muted-foreground">{day.humidity}% humidity</div>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                )}
              </div>
            ) : (
              <Card>
                <CardContent className="text-center py-12">
                  <AlertTriangle className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                  <h3 className="text-lg font-medium mb-2">No Weather Data</h3>
                  <p className="text-muted-foreground">
                    This field is not associated with a weather location.
                  </p>
                </CardContent>
              </Card>
            )
          ) : (
            <Card>
              <CardContent className="text-center py-12">
                <MapPin className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                <h3 className="text-lg font-medium mb-2">Select a Field</h3>
                <p className="text-muted-foreground">
                  Choose a field to view its detailed weather information.
                </p>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="associate" className="space-y-4">
          <div className="flex gap-2">
            <Dialog open={showAssociateDialog} onOpenChange={setShowAssociateDialog}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  Associate Single Field
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Associate Field with Weather Location</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleAssociateSubmit} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="fieldId">Field</Label>
                    <Select name="fieldId" required>
                      <SelectTrigger>
                        <SelectValue placeholder="Select a field" />
                      </SelectTrigger>
                      <SelectContent>
                        {fields?.fields?.map((field) => (
                          <SelectItem key={field.id} value={field.id}>
                            {field.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="name">Weather Location Name (optional)</Label>
                    <Input name="name" placeholder="Weather Station Name" />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="latitude">Latitude</Label>
                      <Input 
                        name="latitude" 
                        type="number" 
                        step="any" 
                        placeholder="37.7749" 
                        required 
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="longitude">Longitude</Label>
                      <Input 
                        name="longitude" 
                        type="number" 
                        step="any" 
                        placeholder="-122.4194" 
                        required 
                      />
                    </div>
                  </div>
                  <div className="flex justify-end gap-2">
                    <Button 
                      type="button" 
                      variant="outline" 
                      onClick={() => setShowAssociateDialog(false)}
                    >
                      Cancel
                    </Button>
                    <Button type="submit" disabled={associateMutation.isPending}>
                      {associateMutation.isPending ? "Associating..." : "Associate"}
                    </Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>

            <Button variant="outline" onClick={() => setShowBulkDialog(true)}>
              <Link className="h-4 w-4 mr-2" />
              Bulk Associate
            </Button>

            <Button 
              variant="default" 
              onClick={() => autoAssociateMutation.mutate()}
              disabled={autoAssociateMutation.isPending}
            >
              <Activity className="h-4 w-4 mr-2" />
              {autoAssociateMutation.isPending ? "Auto-Associating..." : "Auto-Associate All Fields"}
            </Button>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Field Association Status</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {fields?.fields?.map((field) => {
                  const hasWeather = tenantOverview?.overview?.some(f => f.field.id === field.id && f.hasWeatherData)
                  return (
                    <div key={field.id} className="flex items-center justify-between p-3 border rounded">
                      <div className="flex items-center gap-3">
                        <MapPin className="h-4 w-4" />
                        <span>{field.name}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        {hasWeather ? (
                          <Badge variant="default" className="flex items-center gap-1">
                            <CheckCircle className="h-3 w-3" />
                            Associated
                          </Badge>
                        ) : (
                          <Badge variant="secondary" className="flex items-center gap-1">
                            <XCircle className="h-3 w-3" />
                            Not Associated
                          </Badge>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="nearby" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Find Nearby Weather Data</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label>Latitude</Label>
                  <Input
                    type="number"
                    step="any"
                    value={nearbyCoords.latitude}
                    onChange={(e) => setNearbyCoords(prev => ({ ...prev, latitude: e.target.value }))}
                    placeholder="37.7749"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Longitude</Label>
                  <Input
                    type="number"
                    step="any"
                    value={nearbyCoords.longitude}
                    onChange={(e) => setNearbyCoords(prev => ({ ...prev, longitude: e.target.value }))}
                    placeholder="-122.4194"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Radius (km)</Label>
                  <Input
                    type="number"
                    value={nearbyRadius}
                    onChange={(e) => setNearbyRadius(e.target.value)}
                    placeholder="50"
                  />
                </div>
              </div>
              <Button onClick={handleNearbySearch} disabled={loadingNearby}>
                <MapPin className="h-4 w-4 mr-2" />
                {loadingNearby ? "Searching..." : "Search Nearby"}
              </Button>
              
              {nearbyWeather && (
                <div className="mt-4 space-y-2">
                  <h4 className="font-medium">Found {nearbyWeather.length} nearby fields with weather data:</h4>
                  {nearbyWeather.length > 0 ? (
                    <div className="space-y-2">
                      {nearbyWeather.map((item, index) => (
                        <Card key={index}>
                          <CardContent className="pt-4">
                            <div className="flex items-center justify-between">
                              <div>
                                <div className="font-medium">{item.fieldName}</div>
                                <div className="text-sm text-muted-foreground">
                                  Distance: {item.distance.toFixed(1)} km
                                </div>
                              </div>
                              <div className="text-right">
                                <div className="text-lg font-bold">
                                  {item.currentWeather.temperature}°C
                                </div>
                                <div className="text-sm text-muted-foreground capitalize">
                                  {item.currentWeather.condition}
                                </div>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  ) : (
                    <p className="text-muted-foreground">No fields with weather data found in the specified area.</p>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
