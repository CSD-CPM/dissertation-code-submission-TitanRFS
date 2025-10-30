import axiosClient from "@/lib/axios-client"
import { getCurrentTenantId } from "@/lib/utils/tenant"
import { type AxiosResponse } from "@/lib/axios-client"
import { 
  WeatherData, 
  WeatherDataSchema,
  PaginatedResponse,
  PaginationQuery,
  PaginatedResponseSchema
} from "./schemas"

// Types
export interface LocationLink {
  id: string
  fieldId: string
  name?: string // Optional as some might not have this field
  fieldName: string // Primary field name from API
  tenantId: string
  latitude: number
  longitude: number
  timezone?: string
  isActive: boolean
  createdAt: string
  updatedAt: string
  lastWeatherUpdate?: string
}

export interface WeatherAlert {
  id: string
  type: string
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'
  title: string
  description: string
  location: string
  startTime: string
  endTime: string
  createdAt: string
}

export interface WeatherStats {
  avgTemperature: number
  minTemperature: number
  maxTemperature: number
  avgHumidity: number
  totalPrecipitation: number
  avgWindSpeed: number
  daysWithPrecipitation: number
}

export interface SchedulerStatus {
  enabled: boolean
  nextRuns: Record<string, Date>
}

class WeatherApiService {
  // ======================
  // LOCATION LINKS
  // ======================
  
  async createLocationLink(data: {
    fieldId: string
    name: string
    latitude: number
    longitude: number
    timezone?: string
  }): Promise<LocationLink> {
    const response = await axiosClient.post("/v1/location-links", data)
    return response.data
  }

  async getAllLocationLinks(): Promise<LocationLink[]> {
    const response = await axiosClient.get("/v1/location-links", {
      params: {
        tenantId: getCurrentTenantId(),
        page: 1,
        limit: 100 // Get more items to avoid pagination issues in UI
      }
    })
    return response.data.data // Response has { data: [...], pagination: {...} } structure
  }

  async createBulkLocationLinks(data: Array<{
    fieldId: string
    name: string
    latitude: number
    longitude: number
    timezone?: string
  }>): Promise<LocationLink[]> {
    const response = await axiosClient.post("/v1/location-links/bulk", { locationLinks: data })
    return response.data
  }

  async findNearbyLocationLinks(latitude: number, longitude: number, radius: number = 50): Promise<LocationLink[]> {
    const response = await axiosClient.get("/v1/location-links/nearby", {
      params: { latitude, longitude, radius }
    })
    return response.data
  }

  async getLocationStats(tenantId: string): Promise<{
    totalLinks: number
    activeLinks: number
    fieldsWithWeather: number
    lastUpdate: string
  }> {
    const response = await axiosClient.get(`/v1/location-links/stats/${tenantId}`)
    return response.data
  }

  async getLocationLinkByFieldId(fieldId: string): Promise<LocationLink> {
    const response = await axiosClient.get(`/v1/location-links/field/${fieldId}`)
    return response.data
  }

  async getLocationLinksByTenant(tenantId: string): Promise<LocationLink[]> {
    const response = await axiosClient.get(`/v1/location-links/tenant/${tenantId}`)
    return response.data
  }

  async getLocationLinkById(id: string): Promise<LocationLink> {
    const response = await axiosClient.get(`/v1/location-links/${id}`)
    return response.data
  }

  async updateLocationLink(id: string, data: Partial<LocationLink>): Promise<LocationLink> {
    const response = await axiosClient.patch(`/v1/location-links/${id}`, data)
    return response.data
  }

  async deleteLocationLink(id: string): Promise<void> {
    await axiosClient.delete(`/v1/location-links/${id}`)
  }

  async updateWeatherTimestamp(id: string): Promise<LocationLink> {
    const response = await axiosClient.patch(`/v1/location-links/${id}/weather-update`)
    return response.data
  }

  async autoGenerateLocationLinks(tenantId: string): Promise<{
    success: boolean
    created: number
    skipped: number
    errors: string[]
    results: Array<{
      fieldId: string
      fieldName: string
      status: 'created' | 'skipped' | 'error'
      reason?: string
      locationLink?: any
    }>
  }> {
    const response = await axiosClient.post(`/v1/location-links/auto-generate/${tenantId}`)
    return response.data
  }

  async getFieldsMissingLocationLinks(tenantId: string): Promise<{
    fields: Array<{
      id: string
      name: string
      hasGpsCoordinates: boolean
      hasLocationLink: boolean
    }>
    summary: {
      total: number
      withGps: number
      withLocationLinks: number
      missingLocationLinks: number
    }
  }> {
    const response = await axiosClient.get(`/v1/location-links/missing-links/${tenantId}`)
    return response.data.data // Extract the data part from the API response structure
  }

  // ======================
  // WEATHER
  // ======================

  async getCurrentWeatherByCoordinates(latitude: number, longitude: number): Promise<WeatherData> {
    const response = await axiosClient.get("/v1/weather/current", {
      params: { latitude, longitude }
    })
    const rawData = response.data.data // Get actual data from API response
    
    // Transform nested API response to flat structure expected by frontend
    return {
      id: rawData._id || rawData.id || 'unknown',
      location: rawData.rawData?.name || `${latitude}, ${longitude}`,
      date: rawData.timestamp,
      timestamp: rawData.timestamp,
      temperature: rawData.temperature?.current || rawData.temperature || 0,
      feelsLike: rawData.temperature?.feelsLike || rawData.temperature?.current || 0,
      humidity: rawData.humidity || 0,
      pressure: rawData.pressure || 0,
      windSpeed: rawData.wind?.speed || 0,
      windDirection: rawData.wind?.direction || 0,
      precipitation: rawData.precipitation || 0,
      condition: rawData.condition?.description || rawData.condition?.main || 'Unknown',
      description: rawData.condition?.description || '',
      visibility: rawData.visibility ? rawData.visibility / 1000 : 0, // Convert meters to km
      cloudCover: rawData.cloudCover || 0,
      createdAt: rawData.createdAt || rawData.timestamp,
      updatedAt: rawData.updatedAt || rawData.timestamp,
    }
  }

  async getCurrentWeatherByField(fieldId: string): Promise<WeatherData> {
    const response = await axiosClient.get(`/v1/weather/current/${fieldId}`)
    const rawData = response.data.data // Get actual data from API response
    
    // Transform nested API response to flat structure expected by frontend
    return {
      id: rawData._id || rawData.id || 'unknown',
      location: rawData.rawData?.name || 'Unknown Location',
      date: rawData.timestamp,
      timestamp: rawData.timestamp,
      temperature: rawData.temperature?.current || rawData.temperature || 0,
      feelsLike: rawData.temperature?.feelsLike || rawData.temperature?.current || 0,
      humidity: rawData.humidity || 0,
      pressure: rawData.pressure || 0,
      windSpeed: rawData.wind?.speed || 0,
      windDirection: rawData.wind?.direction || 0,
      precipitation: rawData.precipitation || 0,
      condition: rawData.condition?.description || rawData.condition?.main || 'Unknown',
      description: rawData.condition?.description || '',
      visibility: rawData.visibility ? rawData.visibility / 1000 : 0, // Convert meters to km
      cloudCover: rawData.cloudCover || 0,
      createdAt: rawData.createdAt || rawData.timestamp,
      updatedAt: rawData.updatedAt || rawData.timestamp,
    }
  }

  async getWeatherForecastByField(fieldId: string, days: number = 7): Promise<WeatherData[]> {
    const response = await axiosClient.get(`/v1/weather/forecast/${fieldId}`, {
      params: { days }
    })
    const rawData = response.data.data || [] // Get actual data from API response
    
    // Group hourly forecasts by day and create daily summaries
    const dailyForecasts = new Map<string, any>()
    
    rawData.forEach((item: any) => {
      const date = new Date(item.timestamp)
      const dateKey = date.toISOString().split('T')[0] // Get YYYY-MM-DD
      
      if (!dailyForecasts.has(dateKey)) {
        dailyForecasts.set(dateKey, {
          id: item._id || item.id || 'unknown',
          location: item.rawData?.name || 'Unknown Location',
          date: dateKey,
          timestamp: `${dateKey}T12:00:00.000Z`, // Set to noon for daily summary
          temperatures: [],
          humidities: [],
          pressures: [],
          windSpeeds: [],
          windDirections: [],
          precipitations: [],
          conditions: [],
          cloudCovers: [],
          createdAt: item.createdAt || item.timestamp,
          updatedAt: item.updatedAt || item.timestamp,
        })
      }
      
      const dayData = dailyForecasts.get(dateKey)
      dayData.temperatures.push(item.temperature?.current || item.temperature || 0)
      dayData.humidities.push(item.humidity || 0)
      dayData.pressures.push(item.pressure || 0)
      dayData.windSpeeds.push(item.wind?.speed || 0)
      dayData.windDirections.push(item.wind?.direction || 0)
      dayData.precipitations.push(item.precipitation?.probability || 0)
      dayData.conditions.push(item.condition?.description || item.condition?.main || 'Unknown')
      dayData.cloudCovers.push(item.cloudCover || 0)
    })
    
    // Convert to daily summaries
    return Array.from(dailyForecasts.values()).map((dayData: any) => ({
      id: dayData.id,
      location: dayData.location,
      date: dayData.date,
      timestamp: dayData.timestamp,
      temperature: Math.round(dayData.temperatures.reduce((a: number, b: number) => a + b, 0) / dayData.temperatures.length),
      feelsLike: Math.round(dayData.temperatures.reduce((a: number, b: number) => a + b, 0) / dayData.temperatures.length),
      humidity: Math.round(dayData.humidities.reduce((a: number, b: number) => a + b, 0) / dayData.humidities.length),
      pressure: Math.round(dayData.pressures.reduce((a: number, b: number) => a + b, 0) / dayData.pressures.length),
      windSpeed: Math.round(dayData.windSpeeds.reduce((a: number, b: number) => a + b, 0) / dayData.windSpeeds.length),
      windDirection: Math.round(dayData.windDirections.reduce((a: number, b: number) => a + b, 0) / dayData.windDirections.length),
      precipitation: Math.round(dayData.precipitations.reduce((a: number, b: number) => a + b, 0) / dayData.precipitations.length),
      condition: dayData.conditions[Math.floor(dayData.conditions.length / 2)] || 'Unknown', // Take middle condition
      description: dayData.conditions[Math.floor(dayData.conditions.length / 2)] || '',
      visibility: 10, // Default visibility in km
      cloudCover: Math.round(dayData.cloudCovers.reduce((a: number, b: number) => a + b, 0) / dayData.cloudCovers.length),
      createdAt: dayData.createdAt,
      updatedAt: dayData.updatedAt,
    })).slice(0, days) // Limit to requested number of days
  }

  async getWeatherForecastByCoordinates(latitude: number, longitude: number, days: number = 7): Promise<WeatherData[]> {
    const response = await axiosClient.get("/v1/weather/forecast", {
      params: { latitude, longitude, days }
    })
    return response.data
  }

  async getWeatherAlertsByField(fieldId: string): Promise<WeatherAlert[]> {
    const response = await axiosClient.get(`/v1/weather/alerts/${fieldId}`)
    return response.data
  }

  async getHistoricalWeather(fieldId: string, startDate: string, endDate: string): Promise<WeatherData[]> {
    const response = await axiosClient.get(`/v1/weather/historical/${fieldId}`, {
      params: { startDate, endDate }
    })
    return response.data
  }

  async getWeatherRecords(params?: {
    fieldId?: string
    startDate?: string
    endDate?: string
    limit?: number
    offset?: number
  }): Promise<PaginatedResponse<WeatherData>> {
    const response = await axiosClient.get("/v1/weather/records", { params })
    return response.data
  }

  async getWeatherServiceStats(): Promise<{
    totalRecords: number
    activeAlerts: number
    fieldsMonitored: number
    lastUpdate: string
  }> {
    const response = await axiosClient.get("/v1/weather/stats")
    return response.data
  }

  async cleanupExpiredWeatherRecords(): Promise<{ deletedCount: number }> {
    const response = await axiosClient.post("/v1/weather/cleanup")
    return response.data
  }

  async getWeatherProviderStatus(): Promise<{
    configured: boolean
    provider: string
    timestamp: string
  }> {
    const response = await axiosClient.get("/v1/weather/provider/status")
    return response.data
  }

  // ======================
  // WEATHER DATA
  // ======================

  async getComprehensiveWeatherDataByField(fieldId: string): Promise<{
    current: WeatherData
    hourlyForecast: WeatherData[]
    dailyForecast: WeatherData[]
    alerts: WeatherAlert[]
  }> {
    const response = await axiosClient.get(`/v1/weather-data/field/${fieldId}`)
    return response.data
  }

  async getComprehensiveWeatherDataByCoordinates(latitude: number, longitude: number): Promise<{
    current: WeatherData
    hourlyForecast: WeatherData[]
    dailyForecast: WeatherData[]
    alerts: WeatherAlert[]
  }> {
    const response = await axiosClient.get("/v1/weather-data/coordinates", {
      params: { latitude, longitude }
    })
    return response.data
  }

  async getHourlyForecast(fieldId: string, hours: number = 24): Promise<WeatherData[]> {
    const response = await axiosClient.get(`/v1/weather-data/forecast/hourly/${fieldId}`, {
      params: { hours }
    })
    return response.data
  }

  async getDailyForecast(fieldId: string, days: number = 7): Promise<WeatherData[]> {
    const response = await axiosClient.get(`/v1/weather-data/forecast/daily/${fieldId}`, {
      params: { days }
    })
    return response.data
  }

  async getActiveWeatherAlerts(fieldId: string): Promise<WeatherAlert[]> {
    const response = await axiosClient.get(`/v1/weather-data/alerts/${fieldId}`)
    return response.data
  }

  async getBulkWeatherData(fieldIds: string[]): Promise<Record<string, {
    current: WeatherData
    forecast: WeatherData[]
    alerts: WeatherAlert[]
  }>> {
    const response = await axiosClient.post("/v1/weather-data/bulk", { fieldIds })
    return response.data
  }

  async preloadWeatherData(tenantId: string): Promise<{ message: string }> {
    const response = await axiosClient.post("/v1/weather-data/preload", { tenantId })
    return response.data
  }

  async clearWeatherCache(fieldId: string): Promise<{ message: string }> {
    const response = await axiosClient.post(`/v1/weather-data/cache/clear/${fieldId}`)
    return response.data
  }

  async getWeatherCacheStats(): Promise<{
    totalEntries: number
    hitRate: number
    missRate: number
    evictionCount: number
    averageLoadTime: number
  }> {
    const response = await axiosClient.get("/v1/weather-data/cache/stats")
    return response.data
  }

  // ======================
  // FIELD WEATHER
  // ======================

  async associateFieldWithWeatherLocation(data: {
    fieldId: string
    latitude: number
    longitude: number
    name?: string
  }): Promise<{ message: string; locationLink: LocationLink }> {
    const response = await axiosClient.post("/v1/field-weather/associate", data)
    return response.data
  }

  async bulkAssociateFieldsWithWeatherLocations(data: Array<{
    fieldId: string
    latitude: number
    longitude: number
    name?: string
  }>): Promise<{ message: string; locationLinks: LocationLink[] }> {
    const response = await axiosClient.post("/v1/field-weather/associate/bulk", { associations: data })
    return response.data
  }

  async getFieldWeatherSummary(fieldId: string): Promise<{
    field: any
    locationLink: LocationLink
    currentWeather: WeatherData
    forecast: WeatherData[]
    alerts: WeatherAlert[]
  }> {
    const response = await axiosClient.get(`/v1/field-weather/field/${fieldId}/summary`)
    return response.data
  }

  async getTenantWeatherOverview(tenantId: string): Promise<{
    overview: Array<{
      field: {
        id: string
        name: string
        coordinates: {
          latitude: number
          longitude: number
        }
        lastWeatherUpdate: string
        isActive: boolean
      }
      weather: {
        current: any
        forecast: any
        alerts: any[]
        lastUpdated: string
        source: string
      } | null
      hasWeatherData: boolean
    }>
    summary: {
      totalFields: number
      activeFields: number
      fieldsWithWeather: number
      weatherCoverage: number
    }
  }> {
    const response = await axiosClient.get(`/v1/field-weather/tenant/${tenantId}/overview`)
    return response.data.data // Extract the actual data from the API response structure
  }

  async syncWeatherDataForFields(fieldIds: string[]): Promise<{ message: string; syncedCount: number }> {
    const response = await axiosClient.post("/v1/field-weather/sync", { fieldIds })
    return response.data
  }

  async getActiveFieldWeatherAlerts(fieldId: string): Promise<WeatherAlert[]> {
    const response = await axiosClient.get(`/v1/field-weather/field/${fieldId}/alerts/active`)
    return response.data.data || response.data || [] // Handle both nested and flat response structures
  }

  async getNearbyWeatherData(latitude: number, longitude: number, radius: number = 50): Promise<Array<{
    fieldId: string
    fieldName: string
    distance: number
    currentWeather: WeatherData
  }>> {
    const response = await axiosClient.get("/v1/field-weather/nearby-weather", {
      params: { latitude, longitude, radius }
    })
    return response.data
  }

  // ======================
  // WEATHER SCHEDULER
  // ======================

  async getWeatherSchedulerStatus(): Promise<SchedulerStatus> {
    const response = await axiosClient.get("/v1/weather-scheduler/status")
    return response.data
  }

  async configureWeatherScheduler(config: {
    currentWeatherInterval?: number
    forecastUpdateInterval?: number
    alertsCheckInterval?: number
    cleanupInterval?: number
  }): Promise<{ message: string; configuration: any }> {
    const response = await axiosClient.post("/v1/weather-scheduler/config", config)
    return response.data
  }

  async triggerManualWeatherUpdate(): Promise<{ message: string }> {
    const response = await axiosClient.post("/v1/weather-scheduler/trigger/manual-update")
    return response.data
  }

  async triggerCurrentWeatherUpdate(): Promise<{ message: string }> {
    const response = await axiosClient.post("/v1/weather-scheduler/trigger/current-weather")
    return response.data
  }

  async triggerForecastUpdate(): Promise<{ message: string }> {
    const response = await axiosClient.post("/v1/weather-scheduler/trigger/forecast-update")
    return response.data
  }

  async triggerAlertsCheck(): Promise<{ message: string }> {
    const response = await axiosClient.post("/v1/weather-scheduler/trigger/alerts-check")
    return response.data
  }

  async triggerCleanup(): Promise<{ message: string }> {
    const response = await axiosClient.post("/v1/weather-scheduler/trigger/cleanup")
    return response.data
  }

  async triggerStatsGeneration(): Promise<{ message: string }> {
    const response = await axiosClient.post("/v1/weather-scheduler/trigger/stats-generation")
    return response.data
  }

  // Field Notification Methods
  async sendDailyWeatherNotifications(): Promise<void> {
    await axiosClient.post("/v1/field-notifications/send-daily")
  }

  async sendTestWeatherNotification(): Promise<void> {
    await axiosClient.post("/v1/field-notifications/test")
  }

  async getNotificationStatus(): Promise<{
    status: string
    lastRun?: string
    nextRun?: string
    enabled: boolean
  }> {
    const response = await axiosClient.get("/v1/field-notifications/status")
    return response.data
  }
}

export const weatherApi = new WeatherApiService()
