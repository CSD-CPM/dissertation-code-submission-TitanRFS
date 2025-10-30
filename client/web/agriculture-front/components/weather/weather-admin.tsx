"use client"

import { useState } from "react"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { 
  BarChart3, 
  RefreshCw, 
  Database, 
  Clock,
  Activity,
  TrendingUp,
  TrendingDown,
  Download,
  Trash2,
  Settings,
  Zap,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Users,
  MapPin,
  Cloud,
  Calendar,
  Target
} from "lucide-react"
import { weatherApi } from "@/lib/api/weather"
import { getCurrentTenantId } from "@/lib/utils/tenant"
import { useFields } from "@/lib/hooks/use-fields"
import { toast } from "sonner"

export function WeatherAdmin() {
  const [selectedField, setSelectedField] = useState<string>("")
  const [dateRange, setDateRange] = useState({
    startDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    endDate: new Date().toISOString().split('T')[0]
  })
  const [bulkFieldIds, setBulkFieldIds] = useState<string[]>([])
  
  const queryClient = useQueryClient()
  const { data: fields } = useFields()

  // Get weather service statistics - uses existing backend API
  const { data: serviceStats, isLoading: loadingServiceStats, refetch: refetchServiceStats } = useQuery({
    queryKey: ["weather-service-stats"],
    queryFn: () => weatherApi.getWeatherServiceStats(),
    refetchInterval: 300000, // 5 minutes
  })

  // Get weather cache statistics - uses existing backend API
  const { data: cacheStats, refetch: refetchCacheStats } = useQuery({
    queryKey: ["weather-cache-stats"],
    queryFn: () => weatherApi.getWeatherCacheStats(),
    refetchInterval: 300000,
  })

  // Get weather provider status - uses existing backend API
  const { data: providerStatus, refetch: refetchProviderStatus } = useQuery({
    queryKey: ["weather-provider-status"],
    queryFn: () => weatherApi.getWeatherProviderStatus(),
    refetchInterval: 60000,
  })

  // Get weather scheduler status - uses existing backend API
  const { data: schedulerStatus, refetch: refetchSchedulerStatus } = useQuery({
    queryKey: ["weather-scheduler-status"],
    queryFn: () => weatherApi.getWeatherSchedulerStatus(),
    refetchInterval: 300000,
  })

  // Get tenant weather overview for admin stats
  const { data: tenantOverview } = useQuery({
    queryKey: ["tenant-weather-overview"],
    queryFn: () => weatherApi.getTenantWeatherOverview(getCurrentTenantId()),
  })

  // Get current weather for selected field for basic stats
  const { data: fieldStats } = useQuery({
    queryKey: ["weather-field-stats", selectedField, dateRange],
    queryFn: () => selectedField ? weatherApi.getCurrentWeatherByField(selectedField) : null,
    enabled: !!selectedField,
  })

  // Bulk sync weather data mutation - uses existing backend API
  const bulkSyncMutation = useMutation({
    mutationFn: (fieldIds: string[]) => weatherApi.syncWeatherDataForFields(fieldIds),
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["weather-service-stats"] })
      queryClient.invalidateQueries({ queryKey: ["tenant-weather-overview"] })
      toast.success(`Synced weather data for ${data.syncedCount || variables.length} fields`)
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || "Failed to sync weather data")
    },
  })

  // Clear cache mutation - uses existing backend API
  const clearCacheMutation = useMutation({
    mutationFn: (fieldId: string) => weatherApi.clearWeatherCache(fieldId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["weather-cache-stats"] })
      toast.success("Weather cache cleared successfully")
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || "Failed to clear cache")
    },
  })

  // Send weather notifications mutation
  const sendNotificationsMutation = useMutation({
    mutationFn: () => weatherApi.sendDailyWeatherNotifications(),
    onSuccess: () => {
      toast.success("Weather notifications sent successfully to all fields!")
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || "Failed to send weather notifications")
    },
  })

  const handleRefreshAll = () => {
    refetchServiceStats()
    refetchCacheStats()
    refetchProviderStatus()
    refetchSchedulerStatus()
  }

  const handleBulkSync = () => {
    if (bulkFieldIds.length === 0) {
      toast.error("Please select fields to sync")
      return
    }
    bulkSyncMutation.mutate(bulkFieldIds)
  }

  const handleSelectAllFields = () => {
    if (fields?.fields) {
      setBulkFieldIds(fields.fields.map(f => f.id))
    }
  }

  const handleDeselectAllFields = () => {
    setBulkFieldIds([])
  }

  const toggleFieldSelection = (fieldId: string) => {
    setBulkFieldIds(prev => 
      prev.includes(fieldId) 
        ? prev.filter(id => id !== fieldId)
        : [...prev, fieldId]
    )
  }

  // Calculate admin statistics
  const adminStats = {
    totalApiCalls: serviceStats?.totalRecords || 0,
    cacheHitRate: cacheStats?.hitRate || 0,
    activeScheduler: schedulerStatus?.enabled === true,
    providerStatus: providerStatus?.configured ? 'ACTIVE' : 'INACTIVE',
    fieldsMonitored: serviceStats?.fieldsMonitored || 0,
    lastUpdate: serviceStats?.lastUpdate || null,
  }

  return (
    <div className="space-y-6">
      {/* Header with Admin Stats */}
      <div className="grid gap-4 md:grid-cols-5">
        <Card>
          <CardContent className="flex items-center gap-3 pt-6">
            <Activity className="h-8 w-8 text-primary" />
            <div>
              <div className="text-2xl font-bold">{adminStats.totalApiCalls}</div>
              <div className="text-sm text-muted-foreground">API Calls</div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 pt-6">
            <Database className="h-8 w-8 text-green-500" />
            <div>
              <div className="text-2xl font-bold">{Math.round(adminStats.cacheHitRate * 100)}%</div>
              <div className="text-sm text-muted-foreground">Cache Hit Rate</div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 pt-6">
            <Clock className="h-8 w-8 text-blue-500" />
            <div>
              <div className="text-lg font-bold">
                {adminStats.activeScheduler ? (
                  <Badge variant="default" className="flex items-center gap-1">
                    <CheckCircle className="h-3 w-3" />
                    Active
                  </Badge>
                ) : (
                  <Badge variant="destructive" className="flex items-center gap-1">
                    <XCircle className="h-3 w-3" />
                    Inactive
                  </Badge>
                )}
              </div>
              <div className="text-sm text-muted-foreground">Scheduler</div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 pt-6">
            <Cloud className="h-8 w-8 text-orange-500" />
            <div>
              <div className="text-lg font-bold">
                <Badge variant={adminStats.providerStatus === 'ACTIVE' ? 'default' : 'destructive'}>
                  {adminStats.providerStatus}
                </Badge>
              </div>
              <div className="text-sm text-muted-foreground">Provider</div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 pt-6">
            <MapPin className="h-8 w-8 text-purple-500" />
            <div>
              <div className="text-2xl font-bold">{adminStats.fieldsMonitored}</div>
              <div className="text-sm text-muted-foreground">Fields Monitored</div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* System Status Alert */}
      {(!adminStats.activeScheduler || adminStats.providerStatus !== 'ACTIVE') && (
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription className="flex items-center justify-between">
            <div>
              <strong>System Issues Detected:</strong> 
              {!adminStats.activeScheduler && " Scheduler is inactive."}
              {adminStats.providerStatus !== 'ACTIVE' && " Weather provider is not active."}
            </div>
            <Button variant="outline" size="sm" onClick={handleRefreshAll}>
              <RefreshCw className="h-4 w-4 mr-2" />
              Refresh Status
            </Button>
          </AlertDescription>
        </Alert>
      )}

      <Tabs defaultValue="overview" className="space-y-6">
        <TabsList>
          <TabsTrigger value="overview">System Overview</TabsTrigger>
          <TabsTrigger value="statistics">Statistics</TabsTrigger>
          <TabsTrigger value="scheduler">Scheduler</TabsTrigger>
          <TabsTrigger value="operations">Bulk Operations</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          <div className="grid gap-6 md:grid-cols-2">
            {/* Service Statistics */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BarChart3 className="h-5 w-5" />
                  Service Statistics
                </CardTitle>
              </CardHeader>
              <CardContent>
                {loadingServiceStats ? (
                  <div className="flex items-center justify-center py-8">
                    <RefreshCw className="h-6 w-6 animate-spin" />
                  </div>
                ) : serviceStats ? (
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="text-center">
                        <div className="text-2xl font-bold text-primary">{serviceStats.totalRecords}</div>
                        <div className="text-sm text-muted-foreground">Total Records</div>
                      </div>
                      <div className="text-center">
                        <div className="text-2xl font-bold text-green-600">{serviceStats.activeAlerts}</div>
                        <div className="text-sm text-muted-foreground">Active Alerts</div>
                      </div>
                      <div className="text-center">
                        <div className="text-2xl font-bold text-red-600">{serviceStats.fieldsMonitored}</div>
                        <div className="text-sm text-muted-foreground">Monitored Fields</div>
                      </div>
                      <div className="text-center">
                        <div className="text-sm font-bold text-blue-600">
                          {new Date(serviceStats.lastUpdate).toLocaleDateString()}
                        </div>
                        <div className="text-sm text-muted-foreground">Last Update</div>
                      </div>
                    </div>
                    {serviceStats.lastUpdate && (
                      <div className="text-center pt-4 border-t">
                        <div className="text-sm text-muted-foreground">
                          Last Updated: {new Date(serviceStats.lastUpdate).toLocaleString()}
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="text-center py-8 text-muted-foreground">
                    No service statistics available
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Cache Statistics */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Database className="h-5 w-5" />
                  Cache Performance
                </CardTitle>
              </CardHeader>
              <CardContent>
                {cacheStats ? (
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="text-center">
                        <div className="text-2xl font-bold text-green-600">
                          {Math.round(cacheStats.hitRate * 100)}%
                        </div>
                        <div className="text-sm text-muted-foreground">Hit Rate</div>
                      </div>
                      <div className="text-center">
                        <div className="text-2xl font-bold text-primary">{cacheStats.totalEntries}</div>
                        <div className="text-sm text-muted-foreground">Total Entries</div>
                      </div>
                      <div className="text-center">
                        <div className="text-2xl font-bold text-orange-600">{Math.round(cacheStats.missRate * 100)}%</div>
                        <div className="text-sm text-muted-foreground">Miss Rate</div>
                      </div>
                      <div className="text-center">
                        <div className="text-2xl font-bold text-blue-600">{cacheStats.evictionCount}</div>
                        <div className="text-sm text-muted-foreground">Evictions</div>
                      </div>
                    </div>
                    <Button 
                      variant="outline" 
                      onClick={() => clearCacheMutation.mutate(getCurrentTenantId())}
                      disabled={clearCacheMutation.isPending}
                      className="w-full"
                    >
                      <Trash2 className="h-4 w-4 mr-2" />
                      {clearCacheMutation.isPending ? "Clearing..." : "Clear Cache"}
                    </Button>
                  </div>
                ) : (
                  <div className="text-center py-8 text-muted-foreground">
                    No cache statistics available
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Provider Status */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Cloud className="h-5 w-5" />
                  Weather Provider
                </CardTitle>
              </CardHeader>
              <CardContent>
                {providerStatus ? (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="font-medium">Provider:</span>
                      <Badge variant="outline">{providerStatus.provider}</Badge>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="font-medium">Status:</span>
                      <Badge variant={providerStatus.configured ? 'default' : 'destructive'}>
                        {providerStatus.configured ? 'ACTIVE' : 'INACTIVE'}
                      </Badge>
                    </div>
                    {providerStatus.timestamp && (
                      <div className="flex items-center justify-between">
                        <span className="font-medium">Last Update:</span>
                        <span className="text-sm text-muted-foreground">
                          {new Date(providerStatus.timestamp).toLocaleString()}
                        </span>
                      </div>
                    )}
                    <div className="flex items-center justify-between">
                      <span className="font-medium">Configured:</span>
                      <Badge variant={providerStatus.configured ? 'default' : 'secondary'}>
                        {providerStatus.configured ? 'Yes' : 'No'}
                      </Badge>
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-8 text-muted-foreground">
                    No provider status available
                  </div>
                )}
              </CardContent>
            </Card>

            {/* System Actions */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Settings className="h-5 w-5" />
                  System Actions
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <Button 
                  variant="outline"
                  onClick={handleRefreshAll}
                  className="w-full"
                >
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Refresh All Statistics
                </Button>
                
                <Button 
                  onClick={() => clearCacheMutation.mutate(getCurrentTenantId())}
                  disabled={clearCacheMutation.isPending}
                  variant="outline"
                  className="w-full"
                >
                  <Trash2 className="h-4 w-4 mr-2" />
                  {clearCacheMutation.isPending ? "Clearing..." : "Clear Weather Cache"}
                </Button>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="statistics" className="space-y-4">
          <div className="flex items-center gap-4 mb-6">
            <Select value={selectedField} onValueChange={setSelectedField}>
              <SelectTrigger className="w-64">
                <SelectValue placeholder="Select a field for detailed stats" />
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
            
            <div className="flex items-center gap-2">
              <Label htmlFor="startDate">From:</Label>
              <Input
                id="startDate"
                type="date"
                value={dateRange.startDate}
                onChange={(e) => setDateRange({...dateRange, startDate: e.target.value})}
                className="w-40"
              />
            </div>
            
            <div className="flex items-center gap-2">
              <Label htmlFor="endDate">To:</Label>
              <Input
                id="endDate"
                type="date"
                value={dateRange.endDate}
                onChange={(e) => setDateRange({...dateRange, endDate: e.target.value})}
                className="w-40"
              />
            </div>
          </div>

          {selectedField ? (
            fieldStats ? (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                <Card>
                  <CardContent className="flex items-center gap-3 pt-6">
                    <TrendingUp className="h-8 w-8 text-red-500" />
                    <div>
                      <div className="text-2xl font-bold">{fieldStats.temperature}°C</div>
                      <div className="text-sm text-muted-foreground">Current Temperature</div>
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="flex items-center gap-3 pt-6">
                    <Cloud className="h-8 w-8 text-blue-500" />
                    <div>
                      <div className="text-2xl font-bold">{fieldStats.humidity}%</div>
                      <div className="text-sm text-muted-foreground">Current Humidity</div>
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="flex items-center gap-3 pt-6">
                    <Activity className="h-8 w-8 text-green-500" />
                    <div>
                      <div className="text-2xl font-bold">{fieldStats.windSpeed} km/h</div>
                      <div className="text-sm text-muted-foreground">Wind Speed</div>
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="flex items-center gap-3 pt-6">
                    <Target className="h-8 w-8 text-purple-500" />
                    <div>
                      <div className="text-2xl font-bold capitalize">{fieldStats.condition}</div>
                      <div className="text-sm text-muted-foreground">Condition</div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            ) : (
              <Card>
                <CardContent className="text-center py-12">
                  <BarChart3 className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
                  <h3 className="text-lg font-medium mb-2">No Statistics Available</h3>
                  <p className="text-muted-foreground">
                    No weather statistics available for the selected field and date range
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
                  Choose a field from the dropdown above to view detailed weather statistics
                </p>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="scheduler" className="space-y-4">
          {schedulerStatus ? (
            <div className="grid gap-6 md:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle>Scheduler Status</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="font-medium">Status:</span>
                    <Badge variant={schedulerStatus.enabled ? 'default' : 'destructive'}>
                      {schedulerStatus.enabled ? 'ACTIVE' : 'INACTIVE'}
                    </Badge>
                  </div>
                  {schedulerStatus.nextRuns && Object.keys(schedulerStatus.nextRuns).length > 0 && (
                    <div className="space-y-2">
                      <span className="font-medium">Next Scheduled Jobs:</span>
                      {Object.entries(schedulerStatus.nextRuns).map(([job, date]) => (
                        <div key={job} className="flex items-center justify-between text-sm">
                          <span className="text-muted-foreground">{job}:</span>
                          <span className="text-muted-foreground">
                            {new Date(date).toLocaleString()}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                  <Button 
                    variant="outline"
                    disabled
                    className="w-full"
                  >
                    <Zap className="h-4 w-4 mr-2" />
                    Restart Scheduler (Not Available)
                  </Button>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Scheduler Information</CardTitle>
                </CardHeader>
                <CardContent>
                  {schedulerStatus ? (
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <span className="font-medium">Scheduler Enabled:</span>
                        <Badge variant={schedulerStatus.enabled ? 'default' : 'secondary'}>
                          {schedulerStatus.enabled ? 'Yes' : 'No'}
                        </Badge>
                      </div>
                      <div className="text-sm text-muted-foreground">
                        The weather scheduler automatically updates weather data for all monitored fields.
                      </div>
                      <Button 
                        variant="outline"
                        disabled
                        className="w-full"
                      >
                        <Settings className="h-4 w-4 mr-2" />
                        Configure Scheduler (Not Available)
                      </Button>
                    </div>
                  ) : (
                    <div className="text-center py-8 text-muted-foreground">
                      No scheduler information available
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          ) : (
            <Card>
              <CardContent className="text-center py-12">
                <Clock className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
                <h3 className="text-lg font-medium mb-2">No Scheduler Status</h3>
                <p className="text-muted-foreground">
                  Unable to retrieve weather scheduler status
                </p>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="operations" className="space-y-4">
          <div className="grid gap-6 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Bulk Field Selection</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex gap-2">
                  <Button variant="outline" onClick={handleSelectAllFields} className="flex-1">
                    <CheckCircle className="h-4 w-4 mr-2" />
                    Select All
                  </Button>
                  <Button variant="outline" onClick={handleDeselectAllFields} className="flex-1">
                    <XCircle className="h-4 w-4 mr-2" />
                    Deselect All
                  </Button>
                </div>
                
                <div className="space-y-2 max-h-64 overflow-y-auto">
                  {fields?.fields?.map((field) => (
                    <div key={field.id} className="flex items-center justify-between p-2 border rounded">
                      <div className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={bulkFieldIds.includes(field.id)}
                          onChange={() => toggleFieldSelection(field.id)}
                          className="rounded"
                        />
                        <MapPin className="h-4 w-4" />
                        <span>{field.name}</span>
                      </div>
                      {tenantOverview?.overview?.find(f => f.field.id === field.id)?.hasWeatherData ? (
                        <Badge variant="default" className="flex items-center gap-1">
                          <CheckCircle className="h-3 w-3" />
                          Has Weather
                        </Badge>
                      ) : (
                        <Badge variant="secondary" className="flex items-center gap-1">
                          <XCircle className="h-3 w-3" />
                          No Weather
                        </Badge>
                      )}
                    </div>
                  ))}
                </div>
                
                <div className="text-sm text-muted-foreground">
                  Selected: {bulkFieldIds.length} of {fields?.fields?.length || 0} fields
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Bulk Operations</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <p className="text-sm text-muted-foreground">
                    Perform bulk operations on selected fields. Selected: {bulkFieldIds.length} fields
                  </p>
                </div>
                
                <div className="flex flex-col gap-2">
                  <Button 
                    onClick={handleBulkSync}
                    disabled={bulkSyncMutation.isPending || bulkFieldIds.length === 0}
                    className="w-full"
                  >
                    <RefreshCw className="h-4 w-4 mr-2" />
                    {bulkSyncMutation.isPending ? "Syncing..." : "Sync Weather Data"}
                  </Button>

                  <Button 
                    onClick={() => sendNotificationsMutation.mutate()}
                    disabled={sendNotificationsMutation.isPending}
                    variant="secondary"
                    className="w-full"
                  >
                    <Users className="h-4 w-4 mr-2" />
                    {sendNotificationsMutation.isPending ? "Sending..." : "Send Weather Email to All Fields"}
                  </Button>
                </div>
                
                {bulkFieldIds.length === 0 && (
                  <Alert>
                    <AlertTriangle className="h-4 w-4" />
                    <AlertDescription>
                      Please select at least one field to perform bulk operations.
                    </AlertDescription>
                  </Alert>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}
