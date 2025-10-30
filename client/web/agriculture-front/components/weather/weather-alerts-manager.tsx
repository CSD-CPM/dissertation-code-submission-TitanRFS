"use client"

import { useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { 
  AlertTriangle, 
  RefreshCw, 
  Search,
  Clock,
  MapPin,
  Filter,
  TrendingUp,
  Bell,
  Shield,
  Zap
} from "lucide-react"
import { weatherApi, type WeatherAlert } from "@/lib/api/weather"
import { useFields } from "@/lib/hooks/use-fields"

export function WeatherAlertsManager() {
  const [selectedField, setSelectedField] = useState<string>("")
  const [severityFilter, setSeverityFilter] = useState<string>("all")
  const [searchTerm, setSearchTerm] = useState("")
  
  const { data: fields } = useFields()

  // Get alerts for all fields (general alerts)
  const { data: generalAlerts, isLoading: loadingGeneral, refetch: refetchGeneral } = useQuery({
    queryKey: ["weather-alerts", severityFilter === "all" ? undefined : severityFilter],
    queryFn: () => weatherApi.getWeatherAlertsByField(""), // Empty string for general alerts
    refetchInterval: 300000, // 5 minutes
  })

  // Get alerts for selected field
  const { data: fieldAlerts, isLoading: loadingField, refetch: refetchField } = useQuery({
    queryKey: ["field-weather-alerts", selectedField],
    queryFn: () => selectedField ? weatherApi.getActiveFieldWeatherAlerts(selectedField) : [],
    enabled: !!selectedField,
    refetchInterval: 300000, // 5 minutes
  })

  // Get all field alerts for statistics
  const { data: allFieldsAlerts } = useQuery({
    queryKey: ["all-fields-alerts"],
    queryFn: async () => {
      if (!fields?.data) return []
      
      const alertPromises = fields.data.map(field => 
        weatherApi.getActiveFieldWeatherAlerts(field.id).catch(() => [])
      )
      const results = await Promise.all(alertPromises)
      
      return fields.data.map((field, index) => ({
        fieldId: field.id,
        fieldName: field.name,
        alerts: results[index] || []
      }))
    },
    enabled: !!fields?.data,
    refetchInterval: 300000, // 5 minutes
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
      case 'CRITICAL': return <Zap className="h-4 w-4" />
      case 'HIGH': return <AlertTriangle className="h-4 w-4" />
      case 'MEDIUM': return <Bell className="h-4 w-4" />
      case 'LOW': return <Shield className="h-4 w-4" />
      default: return <AlertTriangle className="h-4 w-4" />
    }
  }

  const filteredFieldAlerts = fieldAlerts?.filter(alert => {
    const matchesSearch = alert.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         alert.description.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesSeverity = severityFilter === "all" || alert.severity === severityFilter
    return matchesSearch && matchesSeverity
  }) || []

  const filteredGeneralAlerts = generalAlerts?.filter(alert => {
    const matchesSearch = alert.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         alert.description.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesSeverity = severityFilter === "all" || alert.severity === severityFilter
    return matchesSearch && matchesSeverity
  }) || []

  // Calculate statistics
  const totalAlerts = allFieldsAlerts?.reduce((sum, field) => sum + field.alerts.length, 0) || 0
  const criticalAlerts = allFieldsAlerts?.reduce((sum, field) => 
    sum + field.alerts.filter(alert => alert.severity === 'CRITICAL').length, 0
  ) || 0
  const highAlerts = allFieldsAlerts?.reduce((sum, field) => 
    sum + field.alerts.filter(alert => alert.severity === 'HIGH').length, 0
  ) || 0
  const fieldsWithAlerts = allFieldsAlerts?.filter(field => field.alerts.length > 0).length || 0

  const handleRefreshAll = () => {
    refetchGeneral()
    refetchField()
  }

  const formatAlertTime = (timeString: string) => {
    return new Date(timeString).toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
      hour12: true
    })
  }

  const getTimeRemaining = (endTime: string) => {
    const end = new Date(endTime)
    const now = new Date()
    const diff = end.getTime() - now.getTime()
    
    if (diff <= 0) return "Expired"
    
    const hours = Math.floor(diff / (1000 * 60 * 60))
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60))
    
    if (hours > 24) {
      const days = Math.floor(hours / 24)
      return `${days}d ${hours % 24}h remaining`
    } else if (hours > 0) {
      return `${hours}h ${minutes}m remaining`
    } else {
      return `${minutes}m remaining`
    }
  }

  return (
    <div className="space-y-6">
      {/* Statistics Cards */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardContent className="flex items-center gap-3 pt-6">
            <AlertTriangle className="h-8 w-8 text-primary" />
            <div>
              <div className="text-2xl font-bold">{totalAlerts}</div>
              <div className="text-sm text-muted-foreground">Total Alerts</div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 pt-6">
            <Zap className="h-8 w-8 text-red-500" />
            <div>
              <div className="text-2xl font-bold">{criticalAlerts}</div>
              <div className="text-sm text-muted-foreground">Critical</div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 pt-6">
            <TrendingUp className="h-8 w-8 text-orange-500" />
            <div>
              <div className="text-2xl font-bold">{highAlerts}</div>
              <div className="text-sm text-muted-foreground">High Priority</div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 pt-6">
            <MapPin className="h-8 w-8 text-blue-500" />
            <div>
              <div className="text-2xl font-bold">{fieldsWithAlerts}</div>
              <div className="text-sm text-muted-foreground">Affected Fields</div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Controls */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="relative">
            <Search className="h-4 w-4 absolute left-3 top-3 text-muted-foreground" />
            <Input
              placeholder="Search alerts..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 w-64"
            />
          </div>
          <Select value={severityFilter} onValueChange={setSeverityFilter}>
            <SelectTrigger className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Levels</SelectItem>
              <SelectItem value="CRITICAL">Critical</SelectItem>
              <SelectItem value="HIGH">High</SelectItem>
              <SelectItem value="MEDIUM">Medium</SelectItem>
              <SelectItem value="LOW">Low</SelectItem>
            </SelectContent>
          </Select>
        </div>
        
        <Button variant="outline" onClick={handleRefreshAll}>
          <RefreshCw className="h-4 w-4 mr-2" />
          Refresh All
        </Button>
      </div>

      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList>
          <TabsTrigger value="overview">Alert Overview</TabsTrigger>
          <TabsTrigger value="field-specific">Field-Specific Alerts</TabsTrigger>
          <TabsTrigger value="all-fields">All Fields Status</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5" />
                Active Weather Alerts
              </CardTitle>
            </CardHeader>
            <CardContent>
              {loadingGeneral ? (
                <div className="flex items-center justify-center py-12">
                  <RefreshCw className="h-8 w-8 animate-spin text-muted-foreground" />
                </div>
              ) : filteredGeneralAlerts.length > 0 ? (
                <div className="space-y-4">
                  {filteredGeneralAlerts.map((alert) => (
                    <Alert key={alert.id} variant={getSeverityColor(alert.severity) as any}>
                      <div className="flex items-start gap-3">
                        {getSeverityIcon(alert.severity)}
                        <div className="flex-1">
                          <AlertDescription>
                            <div className="flex items-start justify-between mb-2">
                              <div>
                                <div className="font-medium text-base mb-1">{alert.title}</div>
                                <div className="text-sm">{alert.description}</div>
                              </div>
                              <div className="flex flex-col gap-2 items-end">
                                <Badge variant={getSeverityColor(alert.severity) as any}>
                                  {alert.severity}
                                </Badge>
                                <div className="text-xs text-muted-foreground">
                                  {alert.type}
                                </div>
                              </div>
                            </div>
                            <div className="flex items-center justify-between text-xs text-muted-foreground mt-3 pt-3 border-t">
                              <div className="flex items-center gap-4">
                                <span className="flex items-center gap-1">
                                  <MapPin className="h-3 w-3" />
                                  {alert.location}
                                </span>
                                <span className="flex items-center gap-1">
                                  <Clock className="h-3 w-3" />
                                  Started: {formatAlertTime(alert.startTime)}
                                </span>
                              </div>
                              <div className="text-right">
                                <div>{getTimeRemaining(alert.endTime)}</div>
                                <div>Ends: {formatAlertTime(alert.endTime)}</div>
                              </div>
                            </div>
                          </AlertDescription>
                        </div>
                      </div>
                    </Alert>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12">
                  <Shield className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                  <h3 className="text-lg font-medium mb-2">No Active Alerts</h3>
                  <p className="text-muted-foreground">
                    {searchTerm || severityFilter !== "all" 
                      ? "No alerts match your current filters." 
                      : "All clear! No weather alerts at this time."
                    }
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="field-specific" className="space-y-4">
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
              <Badge variant="outline">
                {filteredFieldAlerts.length} active alerts
              </Badge>
            )}
          </div>

          {selectedField ? (
            <Card>
              <CardHeader>
                <CardTitle>
                  Alerts for {fields?.data?.find(f => f.id === selectedField)?.name}
                </CardTitle>
              </CardHeader>
              <CardContent>
                {loadingField ? (
                  <div className="flex items-center justify-center py-12">
                    <RefreshCw className="h-8 w-8 animate-spin text-muted-foreground" />
                  </div>
                ) : filteredFieldAlerts.length > 0 ? (
                  <div className="space-y-4">
                    {filteredFieldAlerts.map((alert) => (
                      <div key={alert.id} className="p-4 border rounded-lg">
                        <div className="flex items-start justify-between mb-3">
                          <div className="flex items-start gap-3">
                            {getSeverityIcon(alert.severity)}
                            <div>
                              <h4 className="font-medium">{alert.title}</h4>
                              <p className="text-sm text-muted-foreground mt-1">{alert.description}</p>
                            </div>
                          </div>
                          <Badge variant={getSeverityColor(alert.severity) as any}>
                            {alert.severity}
                          </Badge>
                        </div>
                        
                        <div className="grid grid-cols-2 gap-4 text-sm text-muted-foreground">
                          <div>
                            <div className="flex items-center gap-1 mb-1">
                              <Clock className="h-3 w-3" />
                              <span className="font-medium">Started:</span>
                            </div>
                            <div>{formatAlertTime(alert.startTime)}</div>
                          </div>
                          <div>
                            <div className="flex items-center gap-1 mb-1">
                              <Clock className="h-3 w-3" />
                              <span className="font-medium">Duration:</span>
                            </div>
                            <div>{getTimeRemaining(alert.endTime)}</div>
                          </div>
                        </div>
                        
                        <div className="mt-3 pt-3 border-t">
                          <div className="flex items-center justify-between text-xs text-muted-foreground">
                            <span>Alert Type: {alert.type}</span>
                            <span>Location: {alert.location}</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-12">
                    <Shield className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                    <h3 className="text-lg font-medium mb-2">No Alerts for This Field</h3>
                    <p className="text-muted-foreground">
                      This field currently has no active weather alerts.
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardContent className="text-center py-12">
                <MapPin className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                <h3 className="text-lg font-medium mb-2">Select a Field</h3>
                <p className="text-muted-foreground">
                  Choose a field to view its specific weather alerts.
                </p>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="all-fields" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Weather Alert Status by Field</CardTitle>
            </CardHeader>
            <CardContent>
              {allFieldsAlerts ? (
                <div className="space-y-3">
                  {allFieldsAlerts.map((fieldData) => (
                    <div key={fieldData.fieldId} className="flex items-center justify-between p-4 border rounded-lg">
                      <div className="flex items-center gap-3">
                        <MapPin className="h-5 w-5 text-muted-foreground" />
                        <div>
                          <h4 className="font-medium">{fieldData.fieldName}</h4>
                          <p className="text-sm text-muted-foreground">
                            {fieldData.alerts.length === 0 
                              ? "No active alerts" 
                              : `${fieldData.alerts.length} active alert${fieldData.alerts.length === 1 ? '' : 's'}`
                            }
                          </p>
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-2">
                        {fieldData.alerts.length === 0 ? (
                          <Badge variant="secondary" className="flex items-center gap-1">
                            <Shield className="h-3 w-3" />
                            All Clear
                          </Badge>
                        ) : (
                          <div className="flex gap-1">
                            {fieldData.alerts
                              .reduce((acc, alert) => {
                                const existing = acc.find(item => item.severity === alert.severity)
                                if (existing) {
                                  existing.count++
                                } else {
                                  acc.push({ severity: alert.severity, count: 1 })
                                }
                                return acc
                              }, [] as Array<{ severity: string; count: number }>)
                              .map((severityGroup) => (
                                <Badge 
                                  key={severityGroup.severity}
                                  variant={getSeverityColor(severityGroup.severity) as any}
                                  className="text-xs"
                                >
                                  {severityGroup.count} {severityGroup.severity}
                                </Badge>
                              ))
                            }
                          </div>
                        )}
                        
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setSelectedField(fieldData.fieldId)}
                        >
                          View Details
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12">
                  <RefreshCw className="h-8 w-8 mx-auto text-muted-foreground mb-4" />
                  <p className="text-muted-foreground">Loading field alert data...</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
