"use client"

import { useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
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
  MapPin
} from "lucide-react"
import { weatherApi } from "@/lib/api/weather"
import { useFields } from "@/lib/hooks/use-fields"

const weatherIcons = {
  sunny: Sun,
  clear: Sun,
  cloudy: Cloud,
  overcast: Cloud,
  rainy: CloudRain,
  rain: CloudRain,
  default: Cloud,
}

export function WeatherOverview() {
  const [selectedField, setSelectedField] = useState<string>("")
  const [viewMode, setViewMode] = useState<"current" | "forecast">("current")

  // Get fields for dropdown
  const { data: fields } = useFields()

  // Get weather provider status
  const { data: providerStatus, refetch: refetchProvider } = useQuery({
    queryKey: ["weather-provider-status"],
    queryFn: () => weatherApi.getWeatherProviderStatus(),
    refetchInterval: 60000, // Check every minute
  })

  // Get current weather for selected field
  const { data: currentWeather, isLoading: loadingCurrent, error: currentError, refetch: refetchCurrent } = useQuery({
    queryKey: ["current-weather", selectedField],
    queryFn: () => selectedField 
      ? weatherApi.getCurrentWeatherByField(selectedField)
      : null,
    enabled: !!selectedField,
    refetchInterval: 300000, // 5 minutes
    retry: 1, // Don't retry too many times for missing location links
  })

  // Get forecast for selected field
  const { data: forecast, isLoading: loadingForecast, error: forecastError } = useQuery({
    queryKey: ["weather-forecast", selectedField],
    queryFn: () => selectedField 
      ? weatherApi.getWeatherForecastByField(selectedField, 7)
      : null,
    enabled: !!selectedField,
    refetchInterval: 1800000, // 30 minutes
    retry: 1,
  })

  // Get active alerts for selected field
  const { data: alerts, error: alertsError } = useQuery({
    queryKey: ["field-weather-alerts", selectedField],
    queryFn: () => selectedField 
      ? weatherApi.getActiveFieldWeatherAlerts(selectedField)
      : [],
    enabled: !!selectedField,
    refetchInterval: 900000, // 15 minutes
    retry: 1,
  })

  // Check if errors are due to missing location link
  const isLocationLinkMissing = (error: any) => {
    return error?.response?.status === 404 || 
           error?.message?.includes('Location link') ||
           error?.message?.includes('not found')
  }

  const hasLocationLinkError = isLocationLinkMissing(currentError) || 
                               isLocationLinkMissing(forecastError) || 
                               isLocationLinkMissing(alertsError)

  // Get weather service stats
  const { data: serviceStats } = useQuery({
    queryKey: ["weather-service-stats"],
    queryFn: () => weatherApi.getWeatherServiceStats(),
    refetchInterval: 300000, // 5 minutes
  })

  const handleRefresh = () => {
    refetchProvider()
    refetchCurrent()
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

  return (
    <div className="space-y-6">
      {/* Header Controls */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Select value={selectedField} onValueChange={setSelectedField}>
            <SelectTrigger className="w-64">
              <SelectValue placeholder="Select a field to view weather" />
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
          <Button variant="outline" size="sm" onClick={handleRefresh}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
        </div>
        
        <div className="flex items-center gap-2">
          <Badge 
            variant={providerStatus?.status === 'ACTIVE' ? 'default' : 'destructive'}
            className="flex items-center gap-1"
          >
            <Cloud className="h-3 w-3" />
            {providerStatus?.provider || 'Unknown'} Provider
          </Badge>
          {serviceStats && (
            <Badge variant="outline">
              {serviceStats.fieldsMonitored} Fields Monitored
            </Badge>
          )}
        </div>
      </div>

      {/* Weather Alerts */}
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

      {selectedField ? (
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
                  This field hasn't been associated with a weather location yet. To get weather data, you need to:
                </p>
                <ol className="list-decimal list-inside space-y-1 text-sm text-muted-foreground ml-4">
                  <li>Go to the <strong>Locations</strong> tab</li>
                  <li>Create a new location link for this field</li>
                  <li>Provide the geographical coordinates (latitude/longitude)</li>
                  <li>Return here to view weather data</li>
                </ol>
              </div>
              
              <div className="flex items-center gap-2 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                <MapPin className="h-4 w-4 text-blue-600" />
                <div className="text-sm">
                  <strong>Tip:</strong> You can find coordinates using Google Maps (right-click → coordinates) or your GPS system.<br/>
                  <span className="text-xs text-muted-foreground">Example: 40.7128, -74.0060 (New York)</span>
                </div>
              </div>

              <div className="flex gap-2">
                <Button asChild className="flex items-center gap-2">
                  <a href="/weather?tab=locations">
                    <MapPin className="h-4 w-4" />
                    Go to Locations Tab
                  </a>
                </Button>
                <Button variant="outline" onClick={() => refetchCurrent()}>
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Check Again
                </Button>
              </div>

              {currentError && (
                <Alert>
                  <AlertTriangle className="h-4 w-4" />
                  <AlertDescription>
                    <details className="mt-2">
                      <summary className="cursor-pointer text-sm font-medium">Technical Details</summary>
                      <pre className="mt-2 text-xs bg-muted p-2 rounded overflow-auto">
                        {JSON.stringify(currentError.response?.data || currentError.message, null, 2)}
                      </pre>
                    </details>
                  </AlertDescription>
                </Alert>
              )}
            </CardContent>
          </Card>
        ) : (
          <Tabs value={viewMode} onValueChange={(value) => setViewMode(value as "current" | "forecast")}>
            <TabsList>
              <TabsTrigger value="current">Current Weather</TabsTrigger>
              <TabsTrigger value="forecast">5-Day Forecast</TabsTrigger>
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
                  <CardTitle>5-Day Weather Forecast</CardTitle>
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
              Choose a field from the dropdown above to view its weather conditions and forecast
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
