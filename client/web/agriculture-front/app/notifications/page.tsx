"use client"

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { NotificationCenter } from "@/components/notifications/notification-center"
import { TestNotificationPanel } from "@/components/notifications/test-notification-panel"

export default function NotificationsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Notifications</h1>
        <p className="text-muted-foreground">Manage your farm alerts and notifications</p>
      </div>

      <div className="grid gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Notification Center</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-4">
              All your farm notifications are accessible through the notification bell in the header. You can also
              manage notification preferences and view detailed alerts here.
            </p>
            <div className="flex justify-center">
              <NotificationCenter />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Test Notifications</CardTitle>
            <CardDescription>
              Send test notifications to verify your email and SMS configuration
            </CardDescription>
          </CardHeader>
          <CardContent>
            <TestNotificationPanel />
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
