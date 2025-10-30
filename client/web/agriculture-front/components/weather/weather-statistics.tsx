"use client"

import { useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { 
  BarChart3, 
  RefreshCw, 
  TrendingUp,
  TrendingDown,
  Activity,
  Thermometer,
  Droplets,
  Wind,
  Cloud,
  CloudRain,
  Calendar,
  Database,
  Target,
  MapPin
} from "lucide-react"
import { weatherApi } from "@/lib/api/weather"
import { useFields } from "@/lib/hooks/use-fields"

export function WeatherStatistics() {
  const [selectedField, setSelectedField] = useState<string>("")
  const [dateRange, setDateRange] = useState({
    startDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // 30 days ago
    endDate: new Date().toISOString().split('T')[0] // today
  })
  
  const { data: fields } = useFields()

  // Get weather service statistics
  const { data: serviceStats, isLoading: loadingServiceStats, refetch: refetchServiceStats } = useQuery({
    queryKey: ["weather-service-stats"],
    queryFn: () => weatherApi.getWeatherServiceStats(),
    refetchInterval: 300000, // 5 minutes
  })

  // Get weather cache statistics
  const { data: cacheStats, refetch: refetchCacheStats } = useQuery({
    queryKey: ["weather-cache-stats"],
    queryFn: () => weatherApi.getWeatherCacheStats(),
    refetchInterval: 300000, // 5 minutes
  })

  // Get weather provider status
  const { data: providerStatus, refetch: refetchProviderStatus } = useQuery({
    queryKey: ["weather-provider-status"],
    queryFn: () => weatherApi.getWeatherProviderStatus(),
    refetchInterval: 300000, // 5 minutes
  })

  // Get weather records for analytics (if we have a way to fetch them)
  const { data: weatherRecords, isLoading: loadingRecords } = useQuery({
    queryKey: ["weather-records", selectedField, dateRange],
    queryFn: () => weatherApi.getWeatherRecords({
      fieldId: selectedField || undefined,
      startDate: dateRange.startDate,
      endDate: dateRange.endDate,
      limit: 1000
    }),
    enabled: !!selectedField && !!dateRange.startDate && !!dateRange.endDate,
  })

  const handleRefreshAll = () => {
    refetchServiceStats()
    refetchCacheStats()
    refetchProviderStatus()
  }

  const formatPercentage = (value: number) => {
    return (value * 100).toFixed(1) + "%"
  }

  const calculateWeatherAnalytics = () => {
    if (!weatherRecords?.data || weatherRecords.data.length === 0) {
      return null
    }

    const records = weatherRecords.data
    const temperatures = records.map(r => r.temperature).filter(t => t !== undefined)
    const humidities = records.map(r => r.humidity).filter(h => h !== undefined)
    const windSpeeds = records.map(r => r.windSpeed).filter(w => w !== undefined)
    const precipitations = records.map(r => r.precipitation || 0)

    return {
      temperature: {
        avg: temperatures.reduce((a, b) => a + b, 0) / temperatures.length,
        min: Math.min(...temperatures),
        max: Math.max(...temperatures)
      },
      humidity: {
        avg: humidities.reduce((a, b) => a + b, 0) / humidities.length,
        min: Math.min(...humidities),
        max: Math.max(...humidities)
      },
      windSpeed: {
        avg: windSpeeds.reduce((a, b) => a + b, 0) / windSpeeds.length,
        min: Math.min(...windSpeeds),
        max: Math.max(...windSpeeds)
      },
      precipitation: {
        total: precipitations.reduce((a, b) => a + b, 0),
        days: precipitations.filter(p => p > 0).length,
        avg: precipitations.filter(p => p > 0).reduce((a, b) => a + b, 0) / precipitations.filter(p => p > 0).length || 0
      },
      totalRecords: records.length
    }
  }

  const analytics = calculateWeatherAnalytics()

  return (
    <div className="space-y-6">
      {/* Service Statistics */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardContent className="flex items-center gap-3 pt-6">
            <Database className="h-8 w-8 text-primary" />
            <div>
              <div className="text-2xl font-bold">{serviceStats?.totalRecords || 0}</div>
              <div className="text-sm text-muted-foreground">Total Records</div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 pt-6">
            <Activity className="h-8 w-8 text-orange-500" />
            <div>
              <div className="text-2xl font-bold">{serviceStats?.activeAlerts || 0}</div>
              <div className="text-sm text-muted-foreground">Active Alerts</div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 pt-6">
            <MapPin className="h-8 w-8 text-green-500" />
            <div>
              <div className="text-2xl font-bold">{serviceStats?.fieldsMonitored || 0}</div>
              <div className="text-sm text-muted-foreground">Fields Monitored</div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 pt-6">
            <Cloud className="h-8 w-8 text-blue-500" />
            <div>
              <div className="text-sm font-bold">
                {serviceStats?.lastUpdate 
                  ? new Date(serviceStats.lastUpdate).toLocaleDateString()
                  : "Never"
                }
              </div>
              <div className="text-sm text-muted-foreground">Last Update</div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Refresh Button */}
      <div className="flex justify-end">
        <Button variant="outline" onClick={handleRefreshAll}>
          <RefreshCw className="h-4 w-4 mr-2" />
          Refresh All Statistics
        </Button>
      </div>

      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList>
          <TabsTrigger value="overview">System Overview</TabsTrigger>
          <TabsTrigger value="performance">Performance Metrics</TabsTrigger>
          <TabsTrigger value="field-analytics">Field Analytics</TabsTrigger>
          <TabsTrigger value="provider">Provider Status</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          <div className="grid gap-6 lg:grid-cols-2">
            {/* Service Health */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Activity className="h-5 w-5" />
                  Service Health
                </CardTitle>
              </CardHeader>
              <CardContent>
                {loadingServiceStats ? (
                  <div className="flex items-center justify-center py-8">
                    <RefreshCw className="h-6 w-6 animate-spin text-muted-foreground" />
                  </div>
                ) : serviceStats ? (
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="text-center p-4 border rounded-lg">
                        <div className="text-2xl font-bold text-primary">{serviceStats.totalRecords}</div>
                        <div className="text-sm text-muted-foreground">Weather Records</div>
                      </div>
                      <div className="text-center p-4 border rounded-lg">
                        <div className="text-2xl font-bold text-green-600">{serviceStats.fieldsMonitored}</div>
                        <div className="text-sm text-muted-foreground">Monitored Fields</div>
                      </div>
                    </div>
                    
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span>Active Alerts:</span>
                        <Badge variant={serviceStats.activeAlerts > 0 ? "destructive" : "secondary"}>
                          {serviceStats.activeAlerts}
                        </Badge>
                      </div>
                      <div className="flex items-center justify-between">
                        <span>Last Updated:</span>
                        <span className="text-sm text-muted-foreground">
                          {serviceStats.lastUpdate 
                            ? new Date(serviceStats.lastUpdate).toLocaleString()
                            : "Never"
                          }
                        </span>
                      </div>
                    </div>
                  </div>
                ) : (
                  <p className="text-muted-foreground text-center py-8">
                    Service statistics unavailable
                  </p>
                )}
              </CardContent>
            </Card>

            {/* Cache Performance */}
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
                      <div className="text-center p-4 border rounded-lg">
                        <div className="text-2xl font-bold text-green-600">
                          {formatPercentage(cacheStats.hitRate)}
                        </div>
                        <div className="text-sm text-muted-foreground">Hit Rate</div>
                      </div>
                      <div className="text-center p-4 border rounded-lg">
                        <div className="text-2xl font-bold text-blue-600">{cacheStats.totalEntries}</div>
                        <div className="text-sm text-muted-foreground">Cache Entries</div>
                      </div>
                    </div>
                    
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span>Miss Rate:</span>
                        <Badge variant="outline">{formatPercentage(cacheStats.missRate)}</Badge>
                      </div>
                      <div className="flex items-center justify-between">
                        <span>Evictions:</span>
                        <Badge variant="outline">{cacheStats.evictionCount}</Badge>
                      </div>
                      <div className="flex items-center justify-between">
                        <span>Avg Load Time:</span>
                        <Badge variant="outline">{cacheStats.averageLoadTime.toFixed(0)}ms</Badge>
                      </div>
                    </div>
                  </div>
                ) : (
                  <p className="text-muted-foreground text-center py-8">
                    Cache statistics unavailable
                  </p>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="performance" className="space-y-4">
          <div className="grid gap-6">
            <Card>
              <CardHeader>
                <CardTitle>System Performance Metrics</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                  {/* Cache Metrics */}
                  <div className="space-y-4">
                    <h4 className="font-medium flex items-center gap-2">
                      <Database className="h-4 w-4" />
                      Cache Metrics
                    </h4>
                    {cacheStats ? (
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-sm">Hit Rate:</span>
                          <div className="flex items-center gap-2">
                            <div className="w-20 bg-gray-200 rounded-full h-2">
                              <div 
                                className="bg-green-600 h-2 rounded-full" 
                                style={{ width: `${cacheStats.hitRate * 100}%` }}
                              ></div>
                            </div>
                            <span className="text-sm font-medium">{formatPercentage(cacheStats.hitRate)}</span>
                          </div>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-sm">Miss Rate:</span>
                          <div className="flex items-center gap-2">
                            <div className="w-20 bg-gray-200 rounded-full h-2">
                              <div 
                                className="bg-red-500 h-2 rounded-full" 
                                style={{ width: `${cacheStats.missRate * 100}%` }}
                              ></div>
                            </div>
                            <span className="text-sm font-medium">{formatPercentage(cacheStats.missRate)}</span>
                          </div>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-sm">Load Time:</span>
                          <Badge variant="outline">{cacheStats.averageLoadTime.toFixed(0)}ms</Badge>
                        </div>
                      </div>
                    ) : (
                      <p className="text-sm text-muted-foreground">No cache data</p>
                    )}
                  </div>

                  {/* Service Metrics */}
                  <div className="space-y-4">
                    <h4 className="font-medium flex items-center gap-2">
                      <Activity className="h-4 w-4" />
                      Service Metrics
                    </h4>
                    {serviceStats ? (
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-sm">Total Records:</span>
                          <Badge variant="outline">{serviceStats.totalRecords.toLocaleString()}</Badge>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-sm">Fields Monitored:</span>
                          <Badge variant="default">{serviceStats.fieldsMonitored}</Badge>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-sm">Active Alerts:</span>
                          <Badge variant={serviceStats.activeAlerts > 0 ? "destructive" : "secondary"}>
                            {serviceStats.activeAlerts}
                          </Badge>
                        </div>
                      </div>
                    ) : (
                      <p className="text-sm text-muted-foreground">No service data</p>
                    )}
                  </div>

                  {/* Provider Metrics */}
                  <div className="space-y-4">
                    <h4 className="font-medium flex items-center gap-2">
                      <Cloud className="h-4 w-4" />
                      Provider Status
                    </h4>
                    {providerStatus ? (
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-sm">Status:</span>
                          <Badge variant={providerStatus.status === 'ACTIVE' ? "default" : "destructive"}>
                            {providerStatus.status}
                          </Badge>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-sm">Provider:</span>
                          <Badge variant="outline">{providerStatus.provider}</Badge>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-sm">Configured:</span>
                          <Badge variant={providerStatus.configured ? "default" : "destructive"}>
                            {providerStatus.configured ? "Yes" : "No"}
                          </Badge>
                        </div>
                      </div>
                    ) : (
                      <p className="text-sm text-muted-foreground">No provider data</p>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="field-analytics" className="space-y-4">
          <div className="space-y-4">
            <div className="flex items-center gap-4">
              <Select value={selectedField} onValueChange={setSelectedField}>
                <SelectTrigger className="w-64">
                  <SelectValue placeholder="Select a field for analytics" />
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

              <div className="flex gap-2">
                <div className="space-y-1">
                  <Label className="text-xs">Start Date</Label>
                  <Input
                    type="date"
                    value={dateRange.startDate}
                    onChange={(e) => setDateRange(prev => ({ ...prev, startDate: e.target.value }))}
                    className="w-32"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">End Date</Label>
                  <Input
                    type="date"
                    value={dateRange.endDate}
                    onChange={(e) => setDateRange(prev => ({ ...prev, endDate: e.target.value }))}
                    className="w-32"
                  />
                </div>
              </div>
            </div>

            {selectedField ? (
              loadingRecords ? (
                <Card>
                  <CardContent className="flex items-center justify-center py-12">
                    <RefreshCw className="h-8 w-8 animate-spin text-muted-foreground" />
                  </CardContent>
                </Card>
              ) : analytics ? (
                <div className="grid gap-6 md:grid-cols-2">
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Thermometer className="h-5 w-5" />
                        Temperature Analytics
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-4">
                        <div className="grid grid-cols-3 gap-4 text-center">
                          <div>
                            <div className="text-2xl font-bold text-blue-600">
                              {analytics.temperature.avg.toFixed(1)}°C
                            </div>
                            <div className="text-sm text-muted-foreground">Average</div>
                          </div>
                          <div>
                            <div className="text-2xl font-bold text-red-600">
                              {analytics.temperature.max.toFixed(1)}°C
                            </div>
                            <div className="text-sm text-muted-foreground">Maximum</div>
                          </div>
                          <div>
                            <div className="text-2xl font-bold text-cyan-600">
                              {analytics.temperature.min.toFixed(1)}°C
                            </div>
                            <div className="text-sm text-muted-foreground">Minimum</div>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Droplets className="h-5 w-5" />
                        Humidity Analytics
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-4">
                        <div className="grid grid-cols-3 gap-4 text-center">
                          <div>
                            <div className="text-2xl font-bold text-blue-600">
                              {analytics.humidity.avg.toFixed(1)}%
                            </div>
                            <div className="text-sm text-muted-foreground">Average</div>
                          </div>
                          <div>
                            <div className="text-2xl font-bold text-blue-800">
                              {analytics.humidity.max.toFixed(1)}%
                            </div>
                            <div className="text-sm text-muted-foreground">Maximum</div>
                          </div>
                          <div>
                            <div className="text-2xl font-bold text-blue-400">
                              {analytics.humidity.min.toFixed(1)}%
                            </div>
                            <div className="text-sm text-muted-foreground">Minimum</div>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Wind className="h-5 w-5" />
                        Wind Analytics
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-4">
                        <div className="grid grid-cols-3 gap-4 text-center">
                          <div>
                            <div className="text-2xl font-bold text-gray-600">
                              {analytics.windSpeed.avg.toFixed(1)} km/h
                            </div>
                            <div className="text-sm text-muted-foreground">Average</div>
                          </div>
                          <div>
                            <div className="text-2xl font-bold text-gray-800">
                              {analytics.windSpeed.max.toFixed(1)} km/h
                            </div>
                            <div className="text-sm text-muted-foreground">Maximum</div>
                          </div>
                          <div>
                            <div className="text-2xl font-bold text-gray-400">
                              {analytics.windSpeed.min.toFixed(1)} km/h
                            </div>
                            <div className="text-sm text-muted-foreground">Minimum</div>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <CloudRain className="h-5 w-5" />
                        Precipitation Analytics
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-4">
                        <div className="grid grid-cols-3 gap-4 text-center">
                          <div>
                            <div className="text-2xl font-bold text-blue-600">
                              {analytics.precipitation.total.toFixed(1)} mm
                            </div>
                            <div className="text-sm text-muted-foreground">Total</div>
                          </div>
                          <div>
                            <div className="text-2xl font-bold text-blue-800">
                              {analytics.precipitation.days}
                            </div>
                            <div className="text-sm text-muted-foreground">Rainy Days</div>
                          </div>
                          <div>
                            <div className="text-2xl font-bold text-blue-400">
                              {analytics.precipitation.avg.toFixed(1)} mm
                            </div>
                            <div className="text-sm text-muted-foreground">Avg per Day</div>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              ) : (
                <Card>
                  <CardContent className="text-center py-12">
                    <BarChart3 className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                    <h3 className="text-lg font-medium mb-2">No Data Available</h3>
                    <p className="text-muted-foreground">
                      No weather data found for the selected field and date range.
                    </p>
                  </CardContent>
                </Card>
              )
            ) : (
              <Card>
                <CardContent className="text-center py-12">
                  <Target className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                  <h3 className="text-lg font-medium mb-2">Select a Field</h3>
                  <p className="text-muted-foreground">
                    Choose a field and date range to view detailed weather analytics.
                  </p>
                </CardContent>
              </Card>
            )}
          </div>
        </TabsContent>

        <TabsContent value="provider" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Cloud className="h-5 w-5" />
                Weather Provider Status
              </CardTitle>
            </CardHeader>
            <CardContent>
              {providerStatus ? (
                <div className="space-y-6">
                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="space-y-4">
                      <h4 className="font-medium">Provider Information</h4>
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <span>Provider:</span>
                          <Badge variant="outline" className="text-base px-3 py-1">
                            {providerStatus.provider}
                          </Badge>
                        </div>
                        <div className="flex items-center justify-between">
                          <span>Status:</span>
                          <Badge 
                            variant={providerStatus.status === 'ACTIVE' ? "default" : "destructive"}
                            className="text-base px-3 py-1"
                          >
                            {providerStatus.status}
                          </Badge>
                        </div>
                        <div className="flex items-center justify-between">
                          <span>Configured:</span>
                          <Badge 
                            variant={providerStatus.configured ? "default" : "destructive"}
                            className="text-base px-3 py-1"
                          >
                            {providerStatus.configured ? "Yes" : "No"}
                          </Badge>
                        </div>
                        <div className="flex items-center justify-between">
                          <span>Last Update:</span>
                          <span className="text-sm text-muted-foreground">
                            {new Date(providerStatus.lastUpdate).toLocaleString()}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-4">
                      <h4 className="font-medium">Provider Health</h4>
                      {providerStatus.status === 'ACTIVE' ? (
                        <div className="p-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg">
                          <div className="flex items-center gap-2 text-green-800 dark:text-green-200">
                            <Activity className="h-4 w-4" />
                            <span className="font-medium">Provider is operational</span>
                          </div>
                          <p className="text-sm text-green-600 dark:text-green-300 mt-2">
                            Weather data is being fetched successfully from {providerStatus.provider}.
                          </p>
                        </div>
                      ) : (
                        <div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
                          <div className="flex items-center gap-2 text-red-800 dark:text-red-200">
                            <AlertTriangle className="h-4 w-4" />
                            <span className="font-medium">Provider issues detected</span>
                          </div>
                          <p className="text-sm text-red-600 dark:text-red-300 mt-2">
                            {providerStatus.status === 'INACTIVE' 
                              ? 'The weather provider is currently inactive. Check configuration.'
                              : 'The weather provider is experiencing errors. Contact support if this persists.'
                            }
                          </p>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="pt-4 border-t">
                    <Button variant="outline" onClick={() => refetchProviderStatus()}>
                      <RefreshCw className="h-4 w-4 mr-2" />
                      Refresh Provider Status
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="text-center py-12">
                  <Cloud className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                  <h3 className="text-lg font-medium mb-2">Provider Status Unavailable</h3>
                  <p className="text-muted-foreground">
                    Unable to retrieve weather provider status information.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
