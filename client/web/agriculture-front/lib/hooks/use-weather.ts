"use client"

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { weatherApi, type LocationLink, type WeatherAlert, type SchedulerStatus } from "@/lib/api/weather"
import type { WeatherData, PaginationQuery } from "@/lib/api/schemas"
import { getCurrentTenantId } from "@/lib/utils/tenant"

// Query keys
export const weatherKeys = {
  all: ["weather"] as const,
  data: () => [...weatherKeys.all, "data"] as const,
  current: (location: string) => [...weatherKeys.all, "current", location] as const,
  forecast: (location: string, days?: number) => [...weatherKeys.all, "forecast", location, days] as const,
  fieldWeather: (fieldId: string) => [...weatherKeys.all, "field", fieldId] as const,
  fieldCurrent: (fieldId: string) => [...weatherKeys.all, "field", fieldId, "current"] as const,
  fieldForecast: (fieldId: string, days?: number) => [...weatherKeys.all, "field", fieldId, "forecast", days] as const,
  alerts: () => [...weatherKeys.all, "alerts"] as const,
  locations: () => [...weatherKeys.all, "locations"] as const,
  stats: (location: string) => [...weatherKeys.all, "stats", location] as const,
  // New comprehensive keys
  locationLinks: () => [...weatherKeys.all, "location-links"] as const,
  locationStats: (tenantId: string) => [...weatherKeys.all, "location-stats", tenantId] as const,
  nearbyLinks: (lat: number, lng: number, radius: number) => [...weatherKeys.all, "nearby-links", lat, lng, radius] as const,
  providerStatus: () => [...weatherKeys.all, "provider-status"] as const,
  serviceStats: () => [...weatherKeys.all, "service-stats"] as const,
  cacheStats: () => [...weatherKeys.all, "cache-stats"] as const,
  schedulerStatus: () => [...weatherKeys.all, "scheduler-status"] as const,
  comprehensive: (fieldId: string) => [...weatherKeys.all, "comprehensive", fieldId] as const,
  hourlyForecast: (fieldId: string, hours: number) => [...weatherKeys.all, "hourly", fieldId, hours] as const,
  dailyForecast: (fieldId: string, days: number) => [...weatherKeys.all, "daily", fieldId, days] as const,
  fieldSummary: (fieldId: string) => [...weatherKeys.all, "field-summary", fieldId] as const,
  tenantOverview: (tenantId: string) => [...weatherKeys.all, "tenant-overview", tenantId] as const,
  bulkWeather: (fieldIds: string[]) => [...weatherKeys.all, "bulk", fieldIds] as const,
}

// Weather data hooks
export function useWeatherData(params?: PaginationQuery & {
  location?: string
  startDate?: string
  endDate?: string
}) {
  return useQuery({
    queryKey: [...weatherKeys.data(), params],
    queryFn: () => weatherApi.getWeatherData(params),
    staleTime: 10 * 60 * 1000, // 10 minutes
  })
}

export function useCurrentWeather(location: string) {
  return useQuery({
    queryKey: weatherKeys.current(location),
    queryFn: () => weatherApi.getCurrentWeather(location),
    enabled: !!location,
    staleTime: 5 * 60 * 1000, // 5 minutes
    refetchInterval: 10 * 60 * 1000, // Refetch every 10 minutes
  })
}

export function useWeatherForecast(location: string, days: number = 7) {
  return useQuery({
    queryKey: weatherKeys.forecast(location, days),
    queryFn: () => weatherApi.getWeatherForecast(location, days),
    enabled: !!location,
    staleTime: 30 * 60 * 1000, // 30 minutes
  })
}

// Field weather hooks
export function useFieldWeather(fieldId: string, params?: {
  startDate?: string
  endDate?: string
}) {
  return useQuery({
    queryKey: [...weatherKeys.fieldWeather(fieldId), params],
    queryFn: () => weatherApi.getFieldWeather(fieldId, params),
    enabled: !!fieldId,
    staleTime: 10 * 60 * 1000,
  })
}

export function useCurrentFieldWeather(fieldId: string) {
  return useQuery({
    queryKey: weatherKeys.fieldCurrent(fieldId),
    queryFn: () => weatherApi.getCurrentFieldWeather(fieldId),
    enabled: !!fieldId,
    staleTime: 5 * 60 * 1000,
    refetchInterval: 10 * 60 * 1000,
  })
}

export function useFieldWeatherForecast(fieldId: string, days: number = 7) {
  return useQuery({
    queryKey: weatherKeys.fieldForecast(fieldId, days),
    queryFn: () => weatherApi.getFieldWeatherForecast(fieldId, days),
    enabled: !!fieldId,
    staleTime: 30 * 60 * 1000,
  })
}

// Weather alerts
export function useWeatherAlerts(params?: {
  location?: string
  severity?: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'
}) {
  return useQuery({
    queryKey: [...weatherKeys.alerts(), params],
    queryFn: () => weatherApi.getWeatherAlerts(params),
    staleTime: 5 * 60 * 1000,
    refetchInterval: 15 * 60 * 1000, // Check for new alerts every 15 minutes
  })
}

// Weather locations
export function useWeatherLocations() {
  return useQuery({
    queryKey: weatherKeys.locations(),
    queryFn: () => weatherApi.getWeatherLocations(),
    staleTime: 60 * 60 * 1000, // 1 hour - locations don't change often
  })
}

// Location management mutations
export function useLinkFieldToWeatherLocation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ fieldId, locationId }: { fieldId: string; locationId: string }) =>
      weatherApi.linkFieldToWeatherLocation(fieldId, locationId),
    onSuccess: (_, { fieldId }) => {
      // Invalidate field weather queries
      queryClient.invalidateQueries({ queryKey: weatherKeys.fieldWeather(fieldId) })
      queryClient.invalidateQueries({ queryKey: weatherKeys.fieldCurrent(fieldId) })
      queryClient.invalidateQueries({ queryKey: weatherKeys.fieldForecast(fieldId) })
    },
    onError: (error) => {
      console.error("Failed to link field to weather location:", error)
    },
  })
}

export function useUnlinkFieldFromWeatherLocation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (fieldId: string) => weatherApi.unlinkFieldFromWeatherLocation(fieldId),
    onSuccess: (_, fieldId) => {
      // Invalidate field weather queries
      queryClient.invalidateQueries({ queryKey: weatherKeys.fieldWeather(fieldId) })
      queryClient.invalidateQueries({ queryKey: weatherKeys.fieldCurrent(fieldId) })
      queryClient.invalidateQueries({ queryKey: weatherKeys.fieldForecast(fieldId) })
    },
    onError: (error) => {
      console.error("Failed to unlink field from weather location:", error)
    },
  })
}

// Weather statistics
export function useWeatherStats(location: string, params?: {
  startDate?: string
  endDate?: string
}) {
  return useQuery({
    queryKey: [...weatherKeys.stats(location), params],
    queryFn: () => weatherApi.getWeatherStats(location, params),
    enabled: !!location,
    staleTime: 30 * 60 * 1000, // 30 minutes
  })
}

// ======================
// COMPREHENSIVE WEATHER HOOKS
// ======================

// Location Links hooks
export function useLocationLinks() {
  return useQuery({
    queryKey: weatherKeys.locationLinks(),
    queryFn: () => weatherApi.getAllLocationLinks(),
    staleTime: 5 * 60 * 1000, // 5 minutes
  })
}

export function useLocationStats(tenantId: string) {
  return useQuery({
    queryKey: weatherKeys.locationStats(tenantId),
    queryFn: () => weatherApi.getLocationStats(tenantId),
    enabled: !!tenantId,
    staleTime: 10 * 60 * 1000, // 10 minutes
  })
}

export function useNearbyLocationLinks(latitude: number, longitude: number, radius: number = 50) {
  return useQuery({
    queryKey: weatherKeys.nearbyLinks(latitude, longitude, radius),
    queryFn: () => weatherApi.findNearbyLocationLinks(latitude, longitude, radius),
    enabled: false, // Manual trigger only
  })
}

// Weather provider and service hooks
export function useWeatherProviderStatus() {
  return useQuery({
    queryKey: weatherKeys.providerStatus(),
    queryFn: () => weatherApi.getWeatherProviderStatus(),
    staleTime: 60 * 1000, // 1 minute
    refetchInterval: 5 * 60 * 1000, // 5 minutes
  })
}

export function useWeatherServiceStats() {
  return useQuery({
    queryKey: weatherKeys.serviceStats(),
    queryFn: () => weatherApi.getWeatherServiceStats(),
    staleTime: 5 * 60 * 1000, // 5 minutes
  })
}

export function useWeatherCacheStats() {
  return useQuery({
    queryKey: weatherKeys.cacheStats(),
    queryFn: () => weatherApi.getWeatherCacheStats(),
    staleTime: 30 * 1000, // 30 seconds
    refetchInterval: 60 * 1000, // 1 minute
  })
}

// Comprehensive weather data hooks
export function useComprehensiveWeatherData(fieldId: string) {
  return useQuery({
    queryKey: weatherKeys.comprehensive(fieldId),
    queryFn: () => weatherApi.getComprehensiveWeatherDataByField(fieldId),
    enabled: !!fieldId,
    staleTime: 5 * 60 * 1000, // 5 minutes
    refetchInterval: 10 * 60 * 1000, // 10 minutes
  })
}

export function useHourlyForecast(fieldId: string, hours: number = 24) {
  return useQuery({
    queryKey: weatherKeys.hourlyForecast(fieldId, hours),
    queryFn: () => weatherApi.getHourlyForecast(fieldId, hours),
    enabled: !!fieldId,
    staleTime: 30 * 60 * 1000, // 30 minutes
  })
}

export function useDailyForecast(fieldId: string, days: number = 7) {
  return useQuery({
    queryKey: weatherKeys.dailyForecast(fieldId, days),
    queryFn: () => weatherApi.getDailyForecast(fieldId, days),
    enabled: !!fieldId,
    staleTime: 60 * 60 * 1000, // 1 hour
  })
}

// Field weather hooks
export function useFieldWeatherSummary(fieldId: string) {
  return useQuery({
    queryKey: weatherKeys.fieldSummary(fieldId),
    queryFn: () => weatherApi.getFieldWeatherSummary(fieldId),
    enabled: !!fieldId,
    staleTime: 10 * 60 * 1000, // 10 minutes
  })
}

export function useTenantWeatherOverview(tenantId: string) {
  return useQuery({
    queryKey: weatherKeys.tenantOverview(tenantId),
    queryFn: () => weatherApi.getTenantWeatherOverview(tenantId),
    enabled: !!tenantId,
    staleTime: 5 * 60 * 1000, // 5 minutes
    refetchInterval: 10 * 60 * 1000, // 10 minutes
  })
}

export function useBulkWeatherData(fieldIds: string[]) {
  return useQuery({
    queryKey: weatherKeys.bulkWeather(fieldIds),
    queryFn: () => weatherApi.getBulkWeatherData(fieldIds),
    enabled: fieldIds.length > 0,
    staleTime: 5 * 60 * 1000, // 5 minutes
  })
}

// Weather scheduler hooks
export function useWeatherSchedulerStatus() {
  return useQuery({
    queryKey: weatherKeys.schedulerStatus(),
    queryFn: () => weatherApi.getWeatherSchedulerStatus(),
    staleTime: 30 * 1000, // 30 seconds
    refetchInterval: 60 * 1000, // 1 minute
  })
}

// ======================
// MUTATION HOOKS
// ======================

// Location link mutations
export function useCreateLocationLink() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: {
      fieldId: string
      name: string
      latitude: number
      longitude: number
      timezone?: string
    }) => weatherApi.createLocationLink(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: weatherKeys.locationLinks() })
      queryClient.invalidateQueries({ queryKey: weatherKeys.locationStats(getCurrentTenantId()) })
    },
  })
}

export function useUpdateLocationLink() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<LocationLink> }) =>
      weatherApi.updateLocationLink(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: weatherKeys.locationLinks() })
    },
  })
}

export function useDeleteLocationLink() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => weatherApi.deleteLocationLink(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: weatherKeys.locationLinks() })
      queryClient.invalidateQueries({ queryKey: weatherKeys.locationStats(getCurrentTenantId()) })
    },
  })
}

// Field weather mutations
export function useAssociateFieldWithWeatherLocation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: {
      fieldId: string
      latitude: number
      longitude: number
      name?: string
    }) => weatherApi.associateFieldWithWeatherLocation(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: weatherKeys.tenantOverview(getCurrentTenantId()) })
      queryClient.invalidateQueries({ queryKey: weatherKeys.locationLinks() })
    },
  })
}

export function useBulkAssociateFields() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: Array<{
      fieldId: string
      latitude: number
      longitude: number
      name?: string
    }>) => weatherApi.bulkAssociateFieldsWithWeatherLocations(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: weatherKeys.tenantOverview(getCurrentTenantId()) })
      queryClient.invalidateQueries({ queryKey: weatherKeys.locationLinks() })
    },
  })
}

export function useSyncWeatherData() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (fieldIds: string[]) => weatherApi.syncWeatherDataForFields(fieldIds),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: weatherKeys.tenantOverview(getCurrentTenantId()) })
      // Invalidate all field-specific queries
      fieldIds.forEach(fieldId => {
        queryClient.invalidateQueries({ queryKey: weatherKeys.fieldSummary(fieldId) })
        queryClient.invalidateQueries({ queryKey: weatherKeys.comprehensive(fieldId) })
      })
    },
  })
}

// Cache management mutations
export function usePreloadWeatherData() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (tenantId: string) => weatherApi.preloadWeatherData(tenantId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: weatherKeys.cacheStats() })
    },
  })
}

export function useClearWeatherCache() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (fieldId: string) => weatherApi.clearWeatherCache(fieldId),
    onSuccess: (_, fieldId) => {
      queryClient.invalidateQueries({ queryKey: weatherKeys.cacheStats() })
      queryClient.invalidateQueries({ queryKey: weatherKeys.comprehensive(fieldId) })
      queryClient.invalidateQueries({ queryKey: weatherKeys.fieldSummary(fieldId) })
    },
  })
}

// Scheduler mutations
export function useConfigureWeatherScheduler() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (config: {
      currentWeatherInterval?: number
      forecastUpdateInterval?: number
      alertsCheckInterval?: number
      cleanupInterval?: number
    }) => weatherApi.configureWeatherScheduler(config),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: weatherKeys.schedulerStatus() })
    },
  })
}

export function useTriggerManualWeatherUpdate() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: () => weatherApi.triggerManualWeatherUpdate(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: weatherKeys.schedulerStatus() })
      // Invalidate all weather data
      queryClient.invalidateQueries({ queryKey: weatherKeys.all })
    },
  })
}

export function useTriggerSchedulerAction() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (action: 'current-weather' | 'forecast-update' | 'alerts-check' | 'cleanup' | 'stats-generation') => {
      switch (action) {
        case 'current-weather': return weatherApi.triggerCurrentWeatherUpdate()
        case 'forecast-update': return weatherApi.triggerForecastUpdate()
        case 'alerts-check': return weatherApi.triggerAlertsCheck()
        case 'cleanup': return weatherApi.triggerCleanup()
        case 'stats-generation': return weatherApi.triggerStatsGeneration()
        default: throw new Error(`Unknown action: ${action}`)
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: weatherKeys.schedulerStatus() })
    },
  })
}
