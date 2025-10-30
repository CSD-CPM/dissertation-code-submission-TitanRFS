"use client"

import React from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { notificationApi } from "@/lib/api/notifications-complete"
import type { PaginationQuery } from "@/lib/api/schemas"

// Query keys
export const notificationKeys = {
  all: ["notifications"] as const,
  list: () => [...notificationKeys.all, "list"] as const,
  notification: (id: string) => [...notificationKeys.all, "notification", id] as const,
  unreadCount: () => [...notificationKeys.all, "unreadCount"] as const,
  preferences: () => [...notificationKeys.all, "preferences"] as const,
  templates: () => [...notificationKeys.all, "templates"] as const,
  template: (id: string) => [...notificationKeys.templates(), id] as const,
  stats: () => [...notificationKeys.all, "stats"] as const,
}

// Notifications hooks
export function useNotifications(params?: PaginationQuery & {
  read?: boolean
  type?: string
  priority?: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT'
}) {
  return useQuery({
    queryKey: [...notificationKeys.list(), params],
    queryFn: () => notificationApi.getNotifications(params),
    staleTime: 2 * 60 * 1000, // 2 minutes - notifications change frequently
    refetchInterval: 5 * 60 * 1000, // Refetch every 5 minutes for new notifications
  })
}

export function useNotification(id: string) {
  return useQuery({
    queryKey: notificationKeys.notification(id),
    queryFn: () => notificationApi.getNotification(id),
    enabled: !!id,
    staleTime: 5 * 60 * 1000,
  })
}

export function useUnreadCount() {
  return useQuery({
    queryKey: notificationKeys.unreadCount(),
    queryFn: () => notificationApi.getUnreadCount(),
    staleTime: 1 * 60 * 1000, // 1 minute
    refetchInterval: 2 * 60 * 1000, // Check every 2 minutes
  })
}

export function useMarkAsRead() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => notificationApi.markAsRead(id),
    onSuccess: (_, id) => {
      // Update the specific notification
      queryClient.invalidateQueries({ queryKey: notificationKeys.notification(id) })
      // Update the notifications list
      queryClient.invalidateQueries({ queryKey: notificationKeys.list() })
      // Update unread count
      queryClient.invalidateQueries({ queryKey: notificationKeys.unreadCount() })
    },
    onError: (error) => {
      console.error("Failed to mark notification as read:", error)
    },
  })
}

export function useMarkAllAsRead() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: () => notificationApi.markAllAsRead(),
    onSuccess: () => {
      // Invalidate all notification queries
      queryClient.invalidateQueries({ queryKey: notificationKeys.list() })
      queryClient.invalidateQueries({ queryKey: notificationKeys.unreadCount() })
    },
    onError: (error) => {
      console.error("Failed to mark all notifications as read:", error)
    },
  })
}

export function useDeleteNotification() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => notificationApi.deleteNotification(id),
    onSuccess: (_, id) => {
      queryClient.removeQueries({ queryKey: notificationKeys.notification(id) })
      queryClient.invalidateQueries({ queryKey: notificationKeys.list() })
      queryClient.invalidateQueries({ queryKey: notificationKeys.unreadCount() })
    },
    onError: (error) => {
      console.error("Failed to delete notification:", error)
    },
  })
}

// Notification preferences hooks
export function useNotificationPreferences() {
  return useQuery({
    queryKey: notificationKeys.preferences(),
    queryFn: () => notificationApi.getNotificationPreferences(),
    staleTime: 30 * 60 * 1000, // 30 minutes - preferences don't change often
  })
}

export function useUpdateNotificationPreferences() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (preferences: {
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
    }) => notificationApi.updateNotificationPreferences(preferences),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: notificationKeys.preferences() })
    },
    onError: (error) => {
      console.error("Failed to update notification preferences:", error)
    },
  })
}

// Push notification hooks
export function useSubscribeToPush() {
  return useMutation({
    mutationFn: (subscription: {
      endpoint: string
      keys: {
        p256dh: string
        auth: string
      }
    }) => notificationApi.subscribeToPush(subscription),
    onError: (error) => {
      console.error("Failed to subscribe to push notifications:", error)
    },
  })
}

export function useUnsubscribeFromPush() {
  return useMutation({
    mutationFn: () => notificationApi.unsubscribeFromPush(),
    onError: (error) => {
      console.error("Failed to unsubscribe from push notifications:", error)
    },
  })
}

// Send notifications hook (admin/system only)
export function useSendNotification() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: {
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
    }) => notificationApi.sendNotification(data),
    onSuccess: () => {
      // Invalidate notification lists as new notifications may have been sent
      queryClient.invalidateQueries({ queryKey: notificationKeys.list() })
      queryClient.invalidateQueries({ queryKey: notificationKeys.unreadCount() })
      queryClient.invalidateQueries({ queryKey: notificationKeys.stats() })
    },
    onError: (error) => {
      console.error("Failed to send notification:", error)
    },
  })
}

// Notification analytics hooks
export function useNotificationStats(params?: {
  startDate?: string
  endDate?: string
  type?: string
}) {
  return useQuery({
    queryKey: [...notificationKeys.stats(), params],
    queryFn: () => notificationApi.getNotificationStats(params),
    staleTime: 15 * 60 * 1000,
  })
}

// Real-time notifications hook
export function useRealTimeNotifications(
  onNotification: (notification: {
    id: string
    title: string
    message: string
    type: string
    priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT'
    data?: Record<string, any>
    createdAt: string
  }) => void,
  enabled = true
) {
  const queryClient = useQueryClient()

  React.useEffect(() => {
    if (!enabled) return

    const cleanup = notificationApi.connectToRealTime((notification) => {
      // Update unread count
      queryClient.invalidateQueries({ queryKey: notificationKeys.unreadCount() })
      // Update notifications list
      queryClient.invalidateQueries({ queryKey: notificationKeys.list() })
      // Call the callback
      onNotification(notification)
    })

    return cleanup
  }, [enabled, onNotification, queryClient])
}
