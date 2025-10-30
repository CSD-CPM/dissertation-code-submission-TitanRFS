import axiosClient from "@/lib/axios-client"
import { type AxiosResponse } from "@/lib/axios-client"

export interface NotificationTemplate {
  id: string
  name: string
  type: 'EMAIL' | 'SMS' | 'PUSH'
  subject?: string
  body: string
  variables: string[]
  createdAt: string
  updatedAt: string
}

export interface NotificationChannel {
  id: string
  userId: string
  type: 'EMAIL' | 'SMS' | 'PUSH'
  address: string
  verified: boolean
  preferences: {
    enabled: boolean
    categories: string[]
  }
}

export interface Notification {
  id: string
  userId: string
  type: 'EMAIL' | 'SMS' | 'PUSH'
  category: string
  title: string
  content: string
  status: 'PENDING' | 'SENT' | 'DELIVERED' | 'FAILED'
  scheduledAt?: string
  sentAt?: string
  metadata?: Record<string, any>
  createdAt: string
  updatedAt: string
}

class NotificationApiService {
  // Notifications API
  async getNotifications(params?: {
    page?: number
    limit?: number
    userId?: string
    type?: 'EMAIL' | 'SMS' | 'PUSH'
    status?: 'PENDING' | 'SENT' | 'DELIVERED' | 'FAILED'
    category?: string
  }): Promise<{
    items: Notification[]
    totalItems: number
    totalPages: number
    currentPage: number
  }> {
    const response = await axiosClient.get("/v1/notifications", { params })
    return response.data
  }

  async getNotification(id: string): Promise<Notification> {
    const response: AxiosResponse<Notification> = await axiosClient.get(`/v1/notifications/${id}`)
    return response.data
  }

  async sendNotification(data: {
    userId: string
    type: 'EMAIL' | 'SMS' | 'PUSH'
    category: string
    title: string
    content: string
    scheduledAt?: string
    metadata?: Record<string, any>
  }): Promise<Notification> {
    const response: AxiosResponse<Notification> = await axiosClient.post("/v1/notifications", data)
    return response.data
  }

  async sendBulkNotification(data: {
    userIds: string[]
    type: 'EMAIL' | 'SMS' | 'PUSH'
    category: string
    title: string
    content: string
    scheduledAt?: string
    metadata?: Record<string, any>
  }): Promise<{ notifications: Notification[]; failed: string[] }> {
    const response = await axiosClient.post("/v1/notifications/bulk", data)
    return response.data
  }

  async markAsRead(id: string): Promise<void> {
    await axiosClient.patch(`/v1/notifications/${id}/read`)
  }

  async markAllAsRead(userId: string): Promise<void> {
    await axiosClient.patch(`/v1/notifications/mark-all-read/${userId}`)
  }

  // Templates API
  async getTemplates(params?: {
    page?: number
    limit?: number
    type?: 'EMAIL' | 'SMS' | 'PUSH'
  }): Promise<{
    items: NotificationTemplate[]
    totalItems: number
    totalPages: number
    currentPage: number
  }> {
    const response = await axiosClient.get("/v1/templates", { params })
    return response.data
  }

  async getTemplate(id: string): Promise<NotificationTemplate> {
    const response: AxiosResponse<NotificationTemplate> = await axiosClient.get(`/v1/templates/${id}`)
    return response.data
  }

  async createTemplate(data: {
    name: string
    type: 'EMAIL' | 'SMS' | 'PUSH'
    subject?: string
    body: string
    variables?: string[]
  }): Promise<NotificationTemplate> {
    const response: AxiosResponse<NotificationTemplate> = await axiosClient.post("/v1/templates", data)
    return response.data
  }

  async updateTemplate(id: string, data: {
    name?: string
    subject?: string
    body?: string
    variables?: string[]
  }): Promise<NotificationTemplate> {
    const response: AxiosResponse<NotificationTemplate> = await axiosClient.patch(`/v1/templates/${id}`, data)
    return response.data
  }

  async deleteTemplate(id: string): Promise<void> {
    await axiosClient.delete(`/v1/templates/${id}`)
  }

  async sendTemplateNotification(templateId: string, data: {
    userId: string
    variables: Record<string, any>
    scheduledAt?: string
    metadata?: Record<string, any>
  }): Promise<Notification> {
    const response: AxiosResponse<Notification> = await axiosClient.post(`/v1/templates/${templateId}/send`, data)
    return response.data
  }

  // Channels API (user notification preferences)
  async getUserChannels(userId: string): Promise<NotificationChannel[]> {
    const response: AxiosResponse<NotificationChannel[]> = await axiosClient.get(`/v1/channels/user/${userId}`)
    return response.data
  }

  async createChannel(data: {
    userId: string
    type: 'EMAIL' | 'SMS' | 'PUSH'
    address: string
    preferences?: {
      enabled?: boolean
      categories?: string[]
    }
  }): Promise<NotificationChannel> {
    const response: AxiosResponse<NotificationChannel> = await axiosClient.post("/v1/channels", data)
    return response.data
  }

  async updateChannel(id: string, data: {
    address?: string
    preferences?: {
      enabled?: boolean
      categories?: string[]
    }
  }): Promise<NotificationChannel> {
    const response: AxiosResponse<NotificationChannel> = await axiosClient.patch(`/v1/channels/${id}`, data)
    return response.data
  }

  async deleteChannel(id: string): Promise<void> {
    await axiosClient.delete(`/v1/channels/${id}`)
  }

  async verifyChannel(id: string, code: string): Promise<NotificationChannel> {
    const response: AxiosResponse<NotificationChannel> = await axiosClient.post(`/v1/channels/${id}/verify`, { code })
    return response.data
  }

  // Statistics
  async getNotificationStats(params?: {
    startDate?: string
    endDate?: string
    userId?: string
    type?: 'EMAIL' | 'SMS' | 'PUSH'
  }): Promise<{
    total: number
    sent: number
    delivered: number
    failed: number
    byType: Record<string, number>
    byCategory: Record<string, number>
  }> {
    const response = await axiosClient.get("/v1/notifications/stats", { params })
    return response.data
  }
}

export const notificationApi = new NotificationApiService()
