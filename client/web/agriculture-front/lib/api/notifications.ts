import { authFetch } from "./auth"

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

export const notificationApi = {
  getNotifications: async (): Promise<Notification[]> => {
    const response = await authFetch("/v1/notifications")
    return response.json()
  },

  markAsRead: async (id: string): Promise<void> => {
    await authFetch(`/v1/notifications/${id}/read`, {
      method: "PATCH",
    })
  },

  markAllAsRead: async (): Promise<void> => {
    await authFetch("/v1/notifications/read-all", {
      method: "PATCH",
    })
  },

  deleteNotification: async (id: string): Promise<void> => {
    await authFetch(`/v1/notifications/${id}`, {
      method: "DELETE",
    })
  },
}

export const weatherApi = {
  getCurrentWeather: async (): Promise<WeatherData> => {
    const response = await authFetch("/v1/weather/current")
    return response.json()
  },

  getForecast: async (days = 7): Promise<WeatherData> => {
    const response = await authFetch(`/v1/weather/forecast?days=${days}`)
    return response.json()
  },

  getWeatherAlerts: async (): Promise<WeatherData["alerts"]> => {
    const response = await authFetch("/v1/weather/alerts")
    return response.json()
  },
}
