"use client"

import { useState } from "react"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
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
  Database, 
  Clock,
  Thermometer,
  Droplets,
  Wind,
  Cloud,
  TrendingUp,
  Download,
  Trash2,
  Activity
} from "lucide-react"
import { weatherApi } from "@/lib/api/weather"
import { getCurrentTenantId } from "@/lib/utils/tenant"
import { useFields } from "@/lib/hooks/use-fields"
import { toast } from "sonner"

export function WeatherDataManager() {
  const [selectedField, setSelectedField] = useState<string>("")
  const [forecastHours, setForecastHours] = useState("24")
  const [forecastDays, setForecastDays] = useState("7")
  const [bulkFieldIds, setBulkFieldIds] = useState<string[]>([])
  const [nearbyCoords, setNearbyCoords] = useState({ latitude: "", longitude: "" })
  
  const queryClient = useQueryClient()
  const { data: fields } = useFields()

  // Get comprehensive weather data for selected field
  const { data: comprehensiveData, isLoading: loadingComprehensive, refetch: refetchComprehensive } = useQuery({
    queryKey: ["comprehensive-weather", selectedField],
    queryFn: () => selectedField ? weatherApi.getComprehensiveWeatherDataByField(selectedField) : null,
    enabled: !!selectedField,
  })

  // Get comprehensive weather data by coordinates
  const { data: coordsData, isLoading: loadingCoords, refetch: refetchCoords } = useQuery({
    queryKey: ["weather-by-coords", nearbyCoords],
    queryFn: () => nearbyCoords.latitude && nearbyCoords.longitude 
      ? weatherApi.getComprehensiveWeatherDataByCoordinates(
          parseFloat(nearbyCoords.latitude),
          parseFloat(nearbyCoords.longitude)
        ) 
      : null,
    enabled: false, // Manual trigger only
  })

  // Get hourly forecast
  const { data: hourlyForecast, isLoading: loadingHourly } = useQuery({
    queryKey: ["hourly-forecast", selectedField, forecastHours],
    queryFn: () => selectedField 
      ? weatherApi.getHourlyForecast(selectedField, parseInt(forecastHours))
      : null,
    enabled: !!selectedField,
  })

  // Get daily forecast
  const { data: dailyForecast, isLoading: loadingDaily } = useQuery({
    queryKey: ["daily-forecast", selectedField, forecastDays],
    queryFn: () => selectedField 
      ? weatherApi.getDailyForecast(selectedField, parseInt(forecastDays))
      : null,
    enabled: !!selectedField,
  })

  // Get weather cache stats
  const { data: cacheStats, refetch: refetchCacheStats } = useQuery({
    queryKey: ["weather-cache-stats"],
    queryFn: () => weatherApi.getWeatherCacheStats(),
    refetchInterval: 30000, // 30 seconds
  })

  // Get bulk weather data
  const { data: bulkData, isLoading: loadingBulk, refetch: refetchBulk } = useQuery({
    queryKey: ["bulk-weather", bulkFieldIds],
    queryFn: () => bulkFieldIds.length > 0 ? weatherApi.getBulkWeatherData(bulkFieldIds) : null,
    enabled: false, // Manual trigger only
  })

  // Preload weather data mutation
  const preloadMutation = useMutation({
    mutationFn: () => weatherApi.preloadWeatherData(getCurrentTenantId()),
    onSuccess: () => {
      toast.success("Weather data preload initiated")
      refetchCacheStats()
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || "Failed to preload weather data")
    },
  })

  // Clear cache mutation
  const clearCacheMutation = useMutation({
    mutationFn: (fieldId: string) => weatherApi.clearWeatherCache(fieldId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["comprehensive-weather"] })
      queryClient.invalidateQueries({ queryKey: ["hourly-forecast"] })
      queryClient.invalidateQueries({ queryKey: ["daily-forecast"] })
      refetchCacheStats()
      toast.success("Cache cleared successfully")
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || "Failed to clear cache")
    },
  })

  const handleCoordinateSearch = () => {
    if (!nearbyCoords.latitude || !nearbyCoords.longitude) {
      toast.error("Please enter both latitude and longitude")
      return
    }
    refetchCoords()
  }

  const handleBulkFetch = () => {
    if (bulkFieldIds.length === 0) {
      toast.error("Please select at least one field")
      return
    }
    refetchBulk()
  }

  const formatCacheHitRate = (rate: number) => {
    return (rate * 100).toFixed(1) + "%"
  }

  return (
    <div className="space-y-6">
      {/* Cache Statistics */}
      {cacheStats && (
        <div className="grid gap-4 md:grid-cols-5">
          <Card>
            <CardContent className="flex items-center gap-3 pt-6">
              <Database className="h-8 w-8 text-primary" />
              <div>
                <div className="text-2xl font-bold">{cacheStats.totalEntries}</div>
                <div className="text-sm text-muted-foreground">Cache Entries</div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="flex items-center gap-3 pt-6">
              <TrendingUp className="h-8 w-8 text-green-500" />
              <div>
                <div className="text-2xl font-bold">{formatCacheHitRate(cacheStats.hitRate)}</div>
                <div className="text-sm text-muted-foreground">Hit Rate</div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="flex items-center gap-3 pt-6">
              <Activity className="h-8 w-8 text-orange-500" />
              <div>
                <div className="text-2xl font-bold">{formatCacheHitRate(cacheStats.missRate)}</div>
                <div className="text-sm text-muted-foreground">Miss Rate</div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="flex items-center gap-3 pt-6">
              <Trash2 className="h-8 w-8 text-red-500" />
              <div>
                <div className="text-2xl font-bold">{cacheStats.evictionCount}</div>
                <div className="text-sm text-muted-foreground">Evictions</div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="flex items-center gap-3 pt-6">
              <Clock className="h-8 w-8 text-blue-500" />
              <div>
                <div className="text-2xl font-bold">{cacheStats.averageLoadTime.toFixed(0)}ms</div>
                <div className="text-sm text-muted-foreground">Avg Load Time</div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      <Tabs defaultValue="field-data" className="space-y-4">
        <TabsList>
          <TabsTrigger value="field-data">Field Weather Data</TabsTrigger>
          <TabsTrigger value="coordinates">Coordinates Lookup</TabsTrigger>
          <TabsTrigger value="forecasts">Detailed Forecasts</TabsTrigger>
          <TabsTrigger value="bulk">Bulk Operations</TabsTrigger>
          <TabsTrigger value="cache">Cache Management</TabsTrigger>
        </TabsList>

        <TabsContent value="field-data" className="space-y-4">
          <div className="flex items-center gap-4">
            <Select value={selectedField} onValueChange={setSelectedField}>
              <SelectTrigger className="w-64">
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
            {selectedField && (
              <Button onClick={() => refetchComprehensive()} disabled={loadingComprehensive}>
                <RefreshCw className="h-4 w-4 mr-2" />
                Refresh
              </Button>
            )}
          </div>

          {selectedField ? (
            loadingComprehensive ? (
              <Card>
                <CardContent className="flex items-center justify-center py-12">
                  <RefreshCw className="h-8 w-8 animate-spin text-muted-foreground" />
                </CardContent>
              </Card>
            ) : comprehensiveData ? (
              <div className="grid gap-6 lg:grid-cols-2">
                {/* Current Weather */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Cloud className="h-5 w-5" />
                      Current Weather
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="text-3xl font-bold">
                            {comprehensiveData.current.temperature}°C
                          </div>
                          <div className="text-muted-foreground capitalize">
                            {comprehensiveData.current.condition}
                          </div>
                        </div>
                        <div className="text-right text-sm text-muted-foreground">
                          <div>Updated</div>
                          <div>{new Date(comprehensiveData.current.timestamp).toLocaleTimeString()}</div>
                        </div>
                      </div>
                      
                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div className="flex items-center gap-2">
                          <Droplets className="h-4 w-4 text-blue-500" />
                          <span>{comprehensiveData.current.humidity}% Humidity</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Wind className="h-4 w-4 text-gray-500" />
                          <span>
                            {comprehensiveData.current.windSpeed} km/h {comprehensiveData.current.windDirection}
                          </span>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Daily Forecast Preview */}
                <Card>
                  <CardHeader>
                    <CardTitle>Daily Forecast</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {comprehensiveData.dailyForecast.slice(0, 3).map((day, index) => (
                        <div key={index} className="flex items-center justify-between">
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
                              <div className="text-sm text-muted-foreground">{day.humidity}%</div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                {/* Hourly Forecast Preview */}
                <Card className="lg:col-span-2">
                  <CardHeader>
                    <CardTitle>Hourly Forecast (Next 12 Hours)</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
                      {comprehensiveData.hourlyForecast.slice(0, 12).map((hour, index) => (
                        <div key={index} className="text-center p-3 border rounded">
                          <div className="text-sm font-medium">
                            {new Date(hour.timestamp).toLocaleTimeString("en-US", { 
                              hour: "numeric",
                              hour12: true
                            })}
                          </div>
                          <div className="text-lg font-bold my-1">{hour.temperature}°C</div>
                          <div className="text-xs text-muted-foreground capitalize">
                            {hour.condition}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {hour.humidity}% • {hour.windSpeed}km/h
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                {/* Active Alerts */}
                {comprehensiveData.alerts && comprehensiveData.alerts.length > 0 && (
                  <Card className="lg:col-span-2">
                    <CardHeader>
                      <CardTitle className="text-red-600">Active Weather Alerts</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-3">
                        {comprehensiveData.alerts.map((alert) => (
                          <div key={alert.id} className="p-3 border-l-4 border-red-500 bg-red-50 dark:bg-red-900/20">
                            <div className="flex items-center justify-between mb-2">
                              <div className="font-medium">{alert.title}</div>
                              <Badge variant="destructive">{alert.severity}</Badge>
                            </div>
                            <div className="text-sm text-muted-foreground">{alert.description}</div>
                            <div className="text-xs text-muted-foreground mt-2">
                              {new Date(alert.startTime).toLocaleString()} - {new Date(alert.endTime).toLocaleString()}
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
                  <Cloud className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                  <h3 className="text-lg font-medium mb-2">No Weather Data</h3>
                  <p className="text-muted-foreground">
                    No comprehensive weather data available for this field.
                  </p>
                </CardContent>
              </Card>
            )
          ) : (
            <Card>
              <CardContent className="text-center py-12">
                <Database className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                <h3 className="text-lg font-medium mb-2">Select a Field</h3>
                <p className="text-muted-foreground">
                  Choose a field to view its comprehensive weather data.
                </p>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="coordinates" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Weather Data by Coordinates</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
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
              </div>
              <Button onClick={handleCoordinateSearch} disabled={loadingCoords}>
                <BarChart3 className="h-4 w-4 mr-2" />
                {loadingCoords ? "Loading..." : "Get Weather Data"}
              </Button>
              
              {coordsData && (
                <div className="mt-6 grid gap-4 md:grid-cols-2">
                  <Card>
                    <CardHeader>
                      <CardTitle>Current Conditions</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2">
                        <div className="text-2xl font-bold">{coordsData.current.temperature}°C</div>
                        <div className="text-muted-foreground capitalize">{coordsData.current.condition}</div>
                        <div className="text-sm">
                          Humidity: {coordsData.current.humidity}% • Wind: {coordsData.current.windSpeed} km/h
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                  
                  {coordsData.alerts && coordsData.alerts.length > 0 && (
                    <Card>
                      <CardHeader>
                        <CardTitle>Active Alerts</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-2">
                          {coordsData.alerts.map((alert) => (
                            <div key={alert.id} className="p-2 border-l-4 border-red-500 bg-red-50 dark:bg-red-900/20">
                              <div className="font-medium">{alert.title}</div>
                              <div className="text-sm text-muted-foreground">{alert.description}</div>
                            </div>
                          ))}
                        </div>
                      </CardContent>
                    </Card>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="forecasts" className="space-y-4">
          <div className="flex items-center gap-4">
            <Select value={selectedField} onValueChange={setSelectedField}>
              <SelectTrigger className="w-64">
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
            <Select value={forecastHours} onValueChange={setForecastHours}>
              <SelectTrigger className="w-32">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="12">12 Hours</SelectItem>
                <SelectItem value="24">24 Hours</SelectItem>
                <SelectItem value="48">48 Hours</SelectItem>
                <SelectItem value="72">72 Hours</SelectItem>
              </SelectContent>
            </Select>
            <Select value={forecastDays} onValueChange={setForecastDays}>
              <SelectTrigger className="w-32">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="3">3 Days</SelectItem>
                <SelectItem value="7">7 Days</SelectItem>
                <SelectItem value="10">10 Days</SelectItem>
                <SelectItem value="14">14 Days</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {selectedField && (
            <div className="grid gap-6 lg:grid-cols-2">
              {/* Hourly Forecast */}
              <Card>
                <CardHeader>
                  <CardTitle>Hourly Forecast ({forecastHours} hours)</CardTitle>
                </CardHeader>
                <CardContent>
                  {loadingHourly ? (
                    <div className="flex items-center justify-center py-8">
                      <RefreshCw className="h-6 w-6 animate-spin text-muted-foreground" />
                    </div>
                  ) : hourlyForecast && hourlyForecast.length > 0 ? (
                    <div className="space-y-2 max-h-96 overflow-y-auto">
                      {hourlyForecast.map((hour, index) => (
                        <div key={index} className="flex items-center justify-between p-2 border rounded">
                          <div>
                            <div className="font-medium">
                              {new Date(hour.timestamp).toLocaleString("en-US", { 
                                weekday: "short",
                                hour: "numeric",
                                hour12: true
                              })}
                            </div>
                            <div className="text-sm text-muted-foreground capitalize">{hour.condition}</div>
                          </div>
                          <div className="text-right">
                            <div className="font-bold">{hour.temperature}°C</div>
                            <div className="text-sm text-muted-foreground">
                              {hour.humidity}% • {hour.windSpeed}km/h
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-muted-foreground text-center py-8">No hourly forecast data available</p>
                  )}
                </CardContent>
              </Card>

              {/* Daily Forecast */}
              <Card>
                <CardHeader>
                  <CardTitle>Daily Forecast ({forecastDays} days)</CardTitle>
                </CardHeader>
                <CardContent>
                  {loadingDaily ? (
                    <div className="flex items-center justify-center py-8">
                      <RefreshCw className="h-6 w-6 animate-spin text-muted-foreground" />
                    </div>
                  ) : dailyForecast && dailyForecast.length > 0 ? (
                    <div className="space-y-3">
                      {dailyForecast.map((day, index) => (
                        <div key={index} className="flex items-center justify-between p-3 border rounded">
                          <div>
                            <div className="font-medium">
                              {new Date(day.timestamp).toLocaleDateString("en-US", { 
                                weekday: "long",
                                month: "short", 
                                day: "numeric" 
                              })}
                            </div>
                            <div className="text-sm text-muted-foreground capitalize">{day.condition}</div>
                          </div>
                          <div className="text-right">
                            <div className="font-bold">{day.temperature}°C</div>
                            <div className="text-sm text-muted-foreground">
                              {day.humidity}% humidity
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-muted-foreground text-center py-8">No daily forecast data available</p>
                  )}
                </CardContent>
              </Card>
            </div>
          )}
        </TabsContent>

        <TabsContent value="bulk" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Bulk Weather Data Operations</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Select Fields for Bulk Operations</Label>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                  {fields?.fields?.map((field) => (
                    <label key={field.id} className="flex items-center space-x-2">
                      <input
                        type="checkbox"
                        checked={bulkFieldIds.includes(field.id)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setBulkFieldIds(prev => [...prev, field.id])
                          } else {
                            setBulkFieldIds(prev => prev.filter(id => id !== field.id))
                          }
                        }}
                      />
                      <span className="text-sm">{field.name}</span>
                    </label>
                  ))}
                </div>
              </div>
              
              <div className="flex gap-2">
                <Button onClick={handleBulkFetch} disabled={loadingBulk || bulkFieldIds.length === 0}>
                  <Download className="h-4 w-4 mr-2" />
                  {loadingBulk ? "Loading..." : "Fetch Bulk Data"}
                </Button>
                <Button variant="outline" onClick={() => setBulkFieldIds([])}>
                  Clear Selection
                </Button>
              </div>

              {bulkData && (
                <div className="mt-6 space-y-4">
                  <h4 className="font-medium">Bulk Weather Data Results</h4>
                  <div className="grid gap-4 md:grid-cols-2">
                    {Object.entries(bulkData).map(([fieldId, data]) => {
                      const field = fields?.data?.find(f => f.id === fieldId)
                      return (
                        <Card key={fieldId}>
                          <CardHeader>
                            <CardTitle className="text-base">{field?.name || fieldId}</CardTitle>
                          </CardHeader>
                          <CardContent>
                            <div className="space-y-2">
                              <div className="flex items-center justify-between">
                                <span>Temperature:</span>
                                <span className="font-bold">{data.current?.temperature}°C</span>
                              </div>
                              <div className="flex items-center justify-between">
                                <span>Condition:</span>
                                <span className="capitalize">{data.current?.condition}</span>
                              </div>
                              <div className="flex items-center justify-between">
                                <span>Alerts:</span>
                                <Badge variant={data.alerts?.length > 0 ? "destructive" : "secondary"}>
                                  {data.alerts?.length || 0}
                                </Badge>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      )
                    })}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="cache" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Cache Operations</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label>Clear Cache for Field</Label>
                  <div className="flex gap-2">
                    <Select value={selectedField} onValueChange={setSelectedField}>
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
                    <Button 
                      onClick={() => selectedField && clearCacheMutation.mutate(selectedField)}
                      disabled={!selectedField || clearCacheMutation.isPending}
                    >
                      <Trash2 className="h-4 w-4 mr-2" />
                      Clear
                    </Button>
                  </div>
                </div>
                
                <div className="pt-4 border-t">
                  <Button 
                    onClick={() => preloadMutation.mutate()}
                    disabled={preloadMutation.isPending}
                    className="w-full"
                  >
                    <Download className="h-4 w-4 mr-2" />
                    {preloadMutation.isPending ? "Preloading..." : "Preload All Weather Data"}
                  </Button>
                  <p className="text-xs text-muted-foreground mt-2">
                    This will preload weather data for all fields in the background
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Cache Performance</CardTitle>
              </CardHeader>
              <CardContent>
                {cacheStats ? (
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span>Total Entries:</span>
                        <Badge variant="outline">{cacheStats.totalEntries}</Badge>
                      </div>
                      <div className="flex items-center justify-between">
                        <span>Hit Rate:</span>
                        <Badge variant="default">{formatCacheHitRate(cacheStats.hitRate)}</Badge>
                      </div>
                      <div className="flex items-center justify-between">
                        <span>Miss Rate:</span>
                        <Badge variant="secondary">{formatCacheHitRate(cacheStats.missRate)}</Badge>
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
                    
                    <Button variant="outline" onClick={() => refetchCacheStats()} className="w-full">
                      <RefreshCw className="h-4 w-4 mr-2" />
                      Refresh Stats
                    </Button>
                  </div>
                ) : (
                  <p className="text-muted-foreground">No cache statistics available</p>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}
