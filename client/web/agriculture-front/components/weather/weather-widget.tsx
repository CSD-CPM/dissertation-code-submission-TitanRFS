"use client"
import { Cloud, Sun, CloudRain, Wind, Droplets, AlertTriangle } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { useCurrentWeather } from "@/lib/hooks/use-notifications"

const weatherIcons = {
  sunny: Sun,
  cloudy: Cloud,
  rainy: CloudRain,
  default: Cloud,
}

export function WeatherWidget() {
  const { data: weather, isLoading: loading, error } = useCurrentWeather()

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-medium">Weather</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-sm text-muted-foreground">Loading weather...</div>
        </CardContent>
      </Card>
    )
  }

  if (error || !weather) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-medium">Weather</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-sm text-muted-foreground">Weather data unavailable</div>
        </CardContent>
      </Card>
    )
  }

  const WeatherIcon = weatherIcons[weather.current.condition as keyof typeof weatherIcons] || weatherIcons.default

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-medium">Current Weather</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <WeatherIcon className="h-8 w-8 text-primary" />
              <div>
                <div className="text-2xl font-bold">{weather.current.temperature}°C</div>
                <div className="text-sm text-muted-foreground capitalize">{weather.current.condition}</div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 text-sm">
            <div className="flex items-center gap-2">
              <Droplets className="h-4 w-4 text-blue-500" />
              <span>{weather.current.humidity}% Humidity</span>
            </div>
            <div className="flex items-center gap-2">
              <Wind className="h-4 w-4 text-gray-500" />
              <span>
                {weather.current.windSpeed} km/h {weather.current.windDirection}
              </span>
            </div>
          </div>
        </CardContent>
      </Card>

      {weather.alerts && weather.alerts.length > 0 && (
        <div className="space-y-2">
          {weather.alerts.map((alert) => (
            <Alert key={alert.id} variant="destructive">
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>
                <div className="font-medium">{alert.title}</div>
                <div className="text-sm">{alert.description}</div>
              </AlertDescription>
            </Alert>
          ))}
        </div>
      )}

      {weather.forecast && weather.forecast.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">7-Day Forecast</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {weather.forecast.slice(0, 5).map((day, index) => {
                const DayIcon = weatherIcons[day.condition as keyof typeof weatherIcons] || weatherIcons.default
                return (
                  <div key={index} className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <DayIcon className="h-5 w-5 text-primary" />
                      <div>
                        <div className="text-sm font-medium">
                          {new Date(day.date).toLocaleDateString("en-US", { weekday: "short" })}
                        </div>
                        <div className="text-xs text-muted-foreground capitalize">{day.condition}</div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-medium">
                        {day.high}°/{day.low}°
                      </div>
                      {day.precipitation > 0 && <div className="text-xs text-blue-600">{day.precipitation}mm</div>}
                    </div>
                  </div>
                )
              })}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
