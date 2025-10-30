import axiosClient from "@/lib/axios-client"
import { type AxiosResponse } from "@/lib/axios-client"
import { 
  PaginatedResponse,
  PaginationQuery,
} from "./schemas"

class NotificationApiService {
  // Notifications API
  async getNotifications(params?: PaginationQuery & {
    read?: boolean
    type?: string
    priority?: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT'
  }): Promise<PaginatedResponse<{
    id: string
    userId: string
    title: string
    message: string
    type: string
    priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT'
    read: boolean
    readAt?: string
    data?: Record<string, any>
    createdAt: string
    updatedAt: string
  }>> {
    const response = await axiosClient.get("/v1/notifications", { params })
    return response.data
  }

  async getNotification(id: string): Promise<{
    id: string
    userId: string
    title: string
    message: string
    type: string
    priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT'
    read: boolean
    readAt?: string
    data?: Record<string, any>
    createdAt: string
    updatedAt: string
  }> {
    const response = await axiosClient.get(`/v1/notifications/${id}`)
    return response.data
  }

  async markAsRead(id: string): Promise<void> {
    await axiosClient.patch(`/v1/notifications/${id}/read`)
  }

  async markAllAsRead(): Promise<void> {
    await axiosClient.patch("/v1/notifications/read-all")
  }

  async deleteNotification(id: string): Promise<void> {
    await axiosClient.delete(`/v1/notifications/${id}`)
  }

  async getUnreadCount(): Promise<{ count: number }> {
    const response = await axiosClient.get("/v1/notifications/unread-count")
    return response.data
  }

  // Notification preferences
  async getNotificationPreferences(): Promise<{
    email: {
      enabled: boolean
      types: string[]
    }
    sms: {
      enabled: boolean
      types: string[]
    }
    push: {
      enabled: boolean
      types: string[]
    }
    inApp: {
      enabled: boolean
      types: string[]
    }
  }> {
    const response = await axiosClient.get("/v1/notifications/preferences")
    return response.data
  }

  async updateNotificationPreferences(preferences: {
    email?: {
      enabled: boolean
      types: string[]
    }
    sms?: {
      enabled: boolean
      types: string[]
    }
    push?: {
      enabled: boolean
      types: string[]
    }
    inApp?: {
      enabled: boolean
      types: string[]
    }
  }): Promise<void> {
    await axiosClient.patch("/v1/notifications/preferences", preferences)
  }

  // Push notification subscriptions
  async subscribeToPush(subscription: {
    endpoint: string
    keys: {
      p256dh: string
      auth: string
    }
  }): Promise<void> {
    await axiosClient.post("/v1/notifications/push-subscribe", subscription)
  }

  async unsubscribeFromPush(): Promise<void> {
    await axiosClient.post("/v1/notifications/push-unsubscribe")
  }

  // Template management (admin only)
  async getNotificationTemplates(params?: PaginationQuery): Promise<PaginatedResponse<{
    id: string
    name: string
    type: string
    subject?: string
    htmlContent: string
    textContent: string
    variables: string[]
    createdAt: string
    updatedAt: string
  }>> {
    const response = await axiosClient.get("/v1/notifications/templates", { params })
    return response.data
  }

  async createNotificationTemplate(data: {
    name: string
    type: string
    subject?: string
    htmlContent: string
    textContent: string
    variables?: string[]
  }): Promise<{
    id: string
    name: string
    type: string
    subject?: string
    htmlContent: string
    textContent: string
    variables: string[]
    createdAt: string
    updatedAt: string
  }> {
    const response = await axiosClient.post("/v1/notifications/templates", data)
    return response.data
  }

  async updateNotificationTemplate(id: string, data: {
    name?: string
    type?: string
    subject?: string
    htmlContent?: string
    textContent?: string
    variables?: string[]
  }): Promise<{
    id: string
    name: string
    type: string
    subject?: string
    htmlContent: string
    textContent: string
    variables: string[]
    createdAt: string
    updatedAt: string
  }> {
    const response = await axiosClient.patch(`/v1/notifications/templates/${id}`, data)
    return response.data
  }

  async deleteNotificationTemplate(id: string): Promise<void> {
    await axiosClient.delete(`/v1/notifications/templates/${id}`)
  }

  // Send notifications (admin/system only)
  async sendNotification(data: {
    userIds?: string[]
    allUsers?: boolean
    templateId?: string
    title?: string
    message?: string
    type: string
    priority?: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT'
    channels?: ('EMAIL' | 'SMS' | 'PUSH' | 'IN_APP')[]
    scheduleFor?: string
    variables?: Record<string, any>
  }): Promise<{
    id: string
    status: 'SENT' | 'SCHEDULED' | 'FAILED'
    recipientCount: number
    scheduledFor?: string
  }> {
    const response = await axiosClient.post("/v1/notifications/send", data)
    return response.data
  }

  // Notification analytics
  async getNotificationStats(params?: {
    startDate?: string
    endDate?: string
    type?: string
  }): Promise<{
    totalSent: number
    totalRead: number
    readRate: number
    byType: Array<{
      type: string
      sent: number
      read: number
      readRate: number
    }>
    byChannel: Array<{
      channel: 'EMAIL' | 'SMS' | 'PUSH' | 'IN_APP'
      sent: number
      delivered: number
      deliveryRate: number
    }>
  }> {
    const response = await axiosClient.get("/v1/notifications/stats", { params })
    return response.data
  }

  // Test notification channels
  async testChannel(data: {
    channel: 'email' | 'sms' | 'push'
    recipient: string
    subject?: string
    content: string
  }): Promise<{
    success: boolean
    message: string
    data: {
      channel: string
      recipient: string
      messageId?: string
      error?: string
      metadata?: Record<string, any>
    }
  }> {
    const response = await axiosClient.post(`/v1/messaging/test/${data.channel}`, {
      recipient: data.recipient,
      subject: data.subject,
      content: data.content
    })
    return response.data
  }

  // Real-time notifications (WebSocket connection)
  connectToRealTime(onNotification: (notification: {
    id: string
    title: string
    message: string
    type: string
    priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT'
    data?: Record<string, any>
    createdAt: string
  }) => void): () => void {
    // This would typically connect to a WebSocket
    // For now, return a cleanup function
    const eventSource = new EventSource(`${process.env.NEXT_PUBLIC_API_URL}/v1/notifications/stream`)
    
    eventSource.onmessage = (event) => {
      const notification = JSON.parse(event.data)
      onNotification(notification)
    }

    eventSource.onerror = (error) => {
      console.error('Notification stream error:', error)
    }

    return () => {
      eventSource.close()
    }
  }
}

export const notificationApi = new NotificationApiService()
