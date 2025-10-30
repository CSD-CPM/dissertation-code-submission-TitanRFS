"use client"

import { useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { 
  Cloud, 
  Sun, 
  CloudRain, 
  Wind, 
  Droplets, 
  AlertTriangle, 
  Thermometer,
  Eye,
  RefreshCw,
  MapPin,
  Users,
  Activity,
  CheckCircle,
  XCircle
} from "lucide-react"
import { weatherApi } from "@/lib/api/weather"
import { useFields } from "@/lib/hooks/use-fields"
import { getCurrentTenantId } from "@/lib/utils/tenant"

const weatherIcons = {
  sunny: Sun,
  clear: Sun,
  cloudy: Cloud,
  overcast: Cloud,
  rainy: CloudRain,
  rain: CloudRain,
  default: Cloud,
}

export function WeatherDashboard() {
  const [selectedField, setSelectedField] = useState<string>("")
  const [viewMode, setViewMode] = useState<"overview" | "individual">("overview")

  // Get fields for dropdown
  const { data: fields } = useFields()

  // Get tenant weather overview - combines data from multiple backend endpoints
  const { data: tenantOverview, isLoading: loadingOverview, refetch: refetchOverview } = useQuery({
    queryKey: ["tenant-weather-overview"],
    queryFn: () => weatherApi.getTenantWeatherOverview(getCurrentTenantId()),
  })

  // Get weather provider status
  const { data: providerStatus, refetch: refetchProvider } = useQuery({
    queryKey: ["weather-provider-status"],
    queryFn: () => weatherApi.getWeatherProviderStatus(),
    refetchInterval: 60000,
  })

  // Get current weather for selected field
  const { data: currentWeather, isLoading: loadingCurrent, error: currentError, refetch: refetchCurrent } = useQuery({
    queryKey: ["current-weather", selectedField],
    queryFn: () => selectedField 
      ? weatherApi.getCurrentWeatherByField(selectedField)
      : null,
    enabled: !!selectedField,
    refetchInterval: 300000,
    retry: 1,
  })

  // Get forecast for selected field
  const { data: forecast, isLoading: loadingForecast, error: forecastError } = useQuery({
    queryKey: ["weather-forecast", selectedField],
    queryFn: () => selectedField 
      ? weatherApi.getWeatherForecastByField(selectedField, 7)
      : null,
    enabled: !!selectedField,
    refetchInterval: 1800000,
    retry: 1,
  })

  // Get active alerts for selected field
  const { data: alerts, error: alertsError } = useQuery({
    queryKey: ["field-weather-alerts", selectedField],
    queryFn: () => selectedField 
      ? weatherApi.getActiveFieldWeatherAlerts(selectedField)
      : [],
    enabled: !!selectedField,
    refetchInterval: 900000,
    retry: 1,
  })

  const handleRefresh = () => {
    refetchProvider()
    refetchOverview()
    if (selectedField) {
      refetchCurrent()
    }
  }

  const getWeatherIcon = (condition: string) => {
    const iconKey = condition?.toLowerCase() as keyof typeof weatherIcons
    return weatherIcons[iconKey] || weatherIcons.default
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

  // Check if errors are due to missing location link
  const isLocationLinkMissing = (error: any) => {
    return error?.response?.status === 404 || 
           error?.message?.includes('Location link') ||
           error?.message?.includes('not found')
  }

  const hasLocationLinkError = isLocationLinkMissing(currentError) || 
                               isLocationLinkMissing(forecastError) || 
                               isLocationLinkMissing(alertsError)

  return (
    <div className="space-y-6">
      {/* Header with Controls and Stats */}
      <div className="grid gap-4 md:grid-cols-5">
        {/* Overview Stats */}
        {tenantOverview && (
          <>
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
                  <div className="text-2xl font-bold">
                    {tenantOverview.overview.reduce((count, field) => count + (field.weather?.alerts?.length || 0), 0)}
                  </div>
                  <div className="text-sm text-muted-foreground">Active Alerts</div>
                </div>
              </CardContent>
            </Card>
          </>
        )}
        
        <Card>
          <CardContent className="flex items-center gap-3 pt-6">
            <Activity className="h-8 w-8 text-blue-500" />
            <div>
              <div className="text-sm font-bold">
                {tenantOverview?.overview?.length > 0 && tenantOverview.overview.some(f => f.field.lastWeatherUpdate)
                  ? new Date(Math.max(...tenantOverview.overview.filter(f => f.field.lastWeatherUpdate).map(f => new Date(f.field.lastWeatherUpdate).getTime()))).toLocaleDateString()
                  : "Never"
                }
              </div>
              <div className="text-sm text-muted-foreground">Last Update</div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center gap-3 pt-6">
            <div className="flex items-center gap-2">
              <Badge 
                variant={providerStatus?.status === 'ACTIVE' ? 'default' : 'destructive'}
                className="flex items-center gap-1"
              >
                <Cloud className="h-3 w-3" />
                {providerStatus?.provider || 'Unknown'} Active
              </Badge>
              <Button variant="outline" size="sm" onClick={handleRefresh}>
                <RefreshCw className="h-4 w-4" />
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Active Weather Alerts */}
      {alerts && alerts.length > 0 && (
        <div className="space-y-2">
          {alerts.map((alert) => (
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

      {/* View Mode Toggle */}
      <div className="flex items-center gap-4">
        <Select value={viewMode} onValueChange={(value) => setViewMode(value as "overview" | "individual")}>
          <SelectTrigger className="w-64">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="overview">Fields Overview</SelectItem>
            <SelectItem value="individual">Individual Field</SelectItem>
          </SelectContent>
        </Select>

        {viewMode === "individual" && (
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
        )}
      </div>

      {/* Content Area */}
      {viewMode === "overview" ? (
        // Fields Overview Grid
        loadingOverview ? (
          <Card>
            <CardContent className="flex items-center justify-center py-12">
              <RefreshCw className="h-8 w-8 animate-spin text-muted-foreground" />
            </CardContent>
          </Card>
        ) : tenantOverview?.overview && tenantOverview.overview.length > 0 ? (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {tenantOverview.overview.map((fieldData) => (
              <Card 
                key={fieldData.field.id} 
                className="cursor-pointer hover:shadow-md transition-shadow" 
                onClick={() => {
                  setSelectedField(fieldData.field.id)
                  setViewMode("individual")
                }}
              >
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
                        <span className="text-lg font-bold">
                          {(fieldData.weather?.current?.temperature?.current ?? fieldData.weather?.current?.temperature) ?? 'N/A'}°C
                        </span>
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
              <Cloud className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium mb-2">No Fields with Weather</h3>
              <p className="text-muted-foreground">
                Set up weather locations for your fields to start monitoring weather conditions
              </p>
            </CardContent>
          </Card>
        )
      ) : selectedField ? (
        hasLocationLinkError ? (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-orange-500" />
                Weather Location Not Configured
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <p className="text-muted-foreground">
                  This field hasn't been associated with a weather location yet. To get weather data, go to the Field Setup tab.
                </p>
              </div>
              
              <div className="flex gap-2">
                <Button asChild className="flex items-center gap-2">
                  <a href="/weather?tab=field-setup">
                    <MapPin className="h-4 w-4" />
                    Go to Field Setup
                  </a>
                </Button>
                <Button variant="outline" onClick={() => refetchCurrent()}>
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Check Again
                </Button>
              </div>
            </CardContent>
          </Card>
        ) : (
          <Tabs defaultValue="current" className="space-y-4">
            <TabsList>
              <TabsTrigger value="current">Current Weather</TabsTrigger>
              <TabsTrigger value="forecast">7-Day Forecast</TabsTrigger>
            </TabsList>

            <TabsContent value="current" className="space-y-4">
              {loadingCurrent ? (
                <Card>
                  <CardContent className="flex items-center justify-center py-12">
                    <div className="text-center space-y-2">
                      <RefreshCw className="h-8 w-8 animate-spin mx-auto text-muted-foreground" />
                      <p className="text-muted-foreground">Loading current weather...</p>
                    </div>
                  </CardContent>
                </Card>
              ) : currentWeather ? (
                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                  {/* Main Weather Display */}
                  <Card className="md:col-span-2">
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Cloud className="h-5 w-5" />
                        Current Conditions
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          {(() => {
                            const WeatherIcon = getWeatherIcon(currentWeather.condition || 'default')
                            return <WeatherIcon className="h-16 w-16 text-primary" />
                          })()}
                          <div>
                            <div className="text-4xl font-bold">{currentWeather.temperature}°C</div>
                            <div className="text-lg text-muted-foreground capitalize">
                              {currentWeather.condition}
                            </div>
                            <div className="text-sm text-muted-foreground">
                              Feels like {currentWeather.feelsLike || currentWeather.temperature}°C
                            </div>
                          </div>
                        </div>
                        <div className="text-right text-sm text-muted-foreground">
                          <div>Updated</div>
                          <div>{new Date(currentWeather.timestamp).toLocaleTimeString()}</div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Weather Details */}
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">Details</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="flex items-center gap-3">
                        <Droplets className="h-4 w-4 text-blue-500" />
                        <div className="flex-1">
                          <div className="text-sm font-medium">Humidity</div>
                          <div className="text-lg font-bold">{currentWeather.humidity}%</div>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <Wind className="h-4 w-4 text-gray-500" />
                        <div className="flex-1">
                          <div className="text-sm font-medium">Wind</div>
                          <div className="text-lg font-bold">
                            {currentWeather.windSpeed} km/h {typeof currentWeather.windDirection === 'number' ? `${currentWeather.windDirection}°` : currentWeather.windDirection}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <Eye className="h-4 w-4 text-purple-500" />
                        <div className="flex-1">
                          <div className="text-sm font-medium">Pressure</div>
                          <div className="text-lg font-bold">
                            {currentWeather.pressure || 'N/A'} hPa
                          </div>
                        </div>
                      </div>
                      {currentWeather.precipitation !== undefined && (
                        <div className="flex items-center gap-3">
                          <CloudRain className="h-4 w-4 text-blue-600" />
                          <div className="flex-1">
                            <div className="text-sm font-medium">Precipitation</div>
                            <div className="text-lg font-bold">{currentWeather.precipitation} mm</div>
                          </div>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </div>
              ) : (
                <Card>
                  <CardContent className="text-center py-12">
                    <Cloud className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                    <p className="text-muted-foreground">No weather data available for this field</p>
                  </CardContent>
                </Card>
              )}
            </TabsContent>

            <TabsContent value="forecast" className="space-y-4">
              {loadingForecast ? (
                <Card>
                  <CardContent className="flex items-center justify-center py-12">
                    <div className="text-center space-y-2">
                      <RefreshCw className="h-8 w-8 animate-spin mx-auto text-muted-foreground" />
                      <p className="text-muted-foreground">Loading forecast...</p>
                    </div>
                  </CardContent>
                </Card>
              ) : forecast && forecast.length > 0 ? (
                <Card>
                  <CardHeader>
                    <CardTitle>7-Day Weather Forecast</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {forecast.map((day, index) => {
                        const WeatherIcon = getWeatherIcon(day.condition || 'default')
                        const date = new Date(day.timestamp)
                        return (
                          <div key={index} className="flex items-center justify-between p-3 rounded-lg border">
                            <div className="flex items-center gap-4">
                              <WeatherIcon className="h-8 w-8 text-primary" />
                              <div>
                                <div className="font-medium">
                                  {date.toLocaleDateString("en-US", { 
                                    weekday: "long", 
                                    month: "short", 
                                    day: "numeric" 
                                  })}
                                </div>
                                <div className="text-sm text-muted-foreground capitalize">
                                  {day.condition}
                                </div>
                              </div>
                            </div>
                            <div className="text-right">
                              <div className="font-bold text-lg">
                                {day.temperature}°C
                              </div>
                              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                {day.humidity && (
                                  <span className="flex items-center gap-1">
                                    <Droplets className="h-3 w-3" />
                                    {day.humidity}%
                                  </span>
                                )}
                                {day.precipitation !== undefined && day.precipitation > 0 && (
                                  <span className="flex items-center gap-1 text-blue-600">
                                    <CloudRain className="h-3 w-3" />
                                    {day.precipitation}mm
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </CardContent>
                </Card>
              ) : (
                <Card>
                  <CardContent className="text-center py-12">
                    <Cloud className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                    <p className="text-muted-foreground">No forecast data available for this field</p>
                  </CardContent>
                </Card>
              )}
            </TabsContent>
          </Tabs>
        )
      ) : (
        <Card>
          <CardContent className="text-center py-12">
            <Cloud className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium mb-2">Select a Field</h3>
            <p className="text-muted-foreground">
              Choose a field from the dropdown above to view its detailed weather information
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
