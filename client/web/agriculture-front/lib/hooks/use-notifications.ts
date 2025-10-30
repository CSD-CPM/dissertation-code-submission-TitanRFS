"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { authFetch } from "@/lib/api/auth"

export interface Notification {
  id: string
  type: "maintenance" | "weather" | "inventory" | "task" | "system"
  title: string
  message: string
  priority: "low" | "medium" | "high" | "critical"
  read: boolean
  createdAt: string
  data?: any
}

export interface WeatherData {
  current: {
    temperature: number
    humidity: number
    windSpeed: number
    windDirection: string
    pressure: number
    condition: string
    icon: string
  }
  forecast: Array<{
    date: string
    high: number
    low: number
    condition: string
    icon: string
    precipitation: number
    humidity: number
  }>
  alerts: Array<{
    id: string
    type: string
    severity: string
    title: string
    description: string
    startTime: string
    endTime: string
  }>
}

export const notificationKeys = {
  all: ["notifications"] as const,
  lists: () => [...notificationKeys.all, "list"] as const,
  weather: () => [...notificationKeys.all, "weather"] as const,
  currentWeather: () => [...notificationKeys.weather(), "current"] as const,
  forecast: (days?: number) => [...notificationKeys.weather(), "forecast", days] as const,
  alerts: () => [...notificationKeys.weather(), "alerts"] as const,
}

const notificationApi = {
  getNotifications: async (): Promise<Notification[]> => {
    const response = await authFetch("/v1/notifications")
    if (!response.ok) throw new Error("Failed to fetch notifications")
    return response.json()
  },

  markAsRead: async (id: string): Promise<void> => {
    const response = await authFetch(`/v1/notifications/${id}/read`, {
      method: "PATCH",
    })
    if (!response.ok) throw new Error("Failed to mark notification as read")
  },

  markAllAsRead: async (): Promise<void> => {
    const response = await authFetch("/v1/notifications/read-all", {
      method: "PATCH",
    })
    if (!response.ok) throw new Error("Failed to mark all notifications as read")
  },

  deleteNotification: async (id: string): Promise<void> => {
    const response = await authFetch(`/v1/notifications/${id}`, {
      method: "DELETE",
    })
    if (!response.ok) throw new Error("Failed to delete notification")
  },
}

const weatherApi = {
  getCurrentWeather: async (): Promise<WeatherData> => {
    const response = await authFetch("/v1/weather/current")
    if (!response.ok) throw new Error("Failed to fetch current weather")
    return response.json()
  },

  getForecast: async (days = 7): Promise<WeatherData> => {
    const response = await authFetch(`/v1/weather/forecast?days=${days}`)
    if (!response.ok) throw new Error("Failed to fetch weather forecast")
    return response.json()
  },

  getWeatherAlerts: async (): Promise<WeatherData["alerts"]> => {
    const response = await authFetch("/v1/weather/alerts")
    if (!response.ok) throw new Error("Failed to fetch weather alerts")
    return response.json()
  },
}

// Notification hooks
export function useNotifications() {
  return useQuery({
    queryKey: notificationKeys.lists(),
    queryFn: notificationApi.getNotifications,
    refetchInterval: 30000, // Refetch every 30 seconds for real-time updates
  })
}

export function useMarkAsRead() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: notificationApi.markAsRead,
    onSuccess: (_, id) => {
      // Update the specific notification in cache
      queryClient.setQueryData<Notification[]>(notificationKeys.lists(), (old) => {
        if (!old) return old
        return old.map((notification) => (notification.id === id ? { ...notification, read: true } : notification))
      })
    },
  })
}

export function useMarkAllAsRead() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: notificationApi.markAllAsRead,
    onSuccess: () => {
      // Mark all notifications as read in cache
      queryClient.setQueryData<Notification[]>(notificationKeys.lists(), (old) => {
        if (!old) return old
        return old.map((notification) => ({ ...notification, read: true }))
      })
    },
  })
}

export function useDeleteNotification() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: notificationApi.deleteNotification,
    onSuccess: (_, id) => {
      // Remove the notification from cache
      queryClient.setQueryData<Notification[]>(notificationKeys.lists(), (old) => {
        if (!old) return old
        return old.filter((notification) => notification.id !== id)
      })
    },
  })
}

// Weather hooks
export function useCurrentWeather() {
  return useQuery({
    queryKey: notificationKeys.currentWeather(),
    queryFn: weatherApi.getCurrentWeather,
    refetchInterval: 10 * 60 * 1000, // Refetch every 10 minutes
    staleTime: 5 * 60 * 1000, // Consider data stale after 5 minutes
  })
}

export function useWeatherForecast(days = 7) {
  return useQuery({
    queryKey: notificationKeys.forecast(days),
    queryFn: () => weatherApi.getForecast(days),
    refetchInterval: 30 * 60 * 1000, // Refetch every 30 minutes
    staleTime: 15 * 60 * 1000, // Consider data stale after 15 minutes
  })
}

export function useWeatherAlerts() {
  return useQuery({
    queryKey: notificationKeys.alerts(),
    queryFn: weatherApi.getWeatherAlerts,
    refetchInterval: 5 * 60 * 1000, // Refetch every 5 minutes for alerts
    staleTime: 2 * 60 * 1000, // Consider data stale after 2 minutes
  })
}
