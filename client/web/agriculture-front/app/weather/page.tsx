"use client"

import React, { useState } from "react"
import { ProtectedRoute } from "@/components/auth/protected-route"
import { MainLayout } from "@/components/main-layout"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"
import { Cloud, MapPin, AlertTriangle, Settings, BarChart, Database } from "lucide-react"

// Import consolidated weather components
import { WeatherDashboard } from "@/components/weather/weather-dashboard"
import { FieldSetup } from "@/components/weather/field-setup"
import { WeatherAlerts } from "@/components/weather/weather-alerts"
import { WeatherAdmin } from "@/components/weather/weather-admin"

export default function WeatherPage() {
  const [activeTab, setActiveTab] = useState("dashboard")

  // Handle URL tab parameter
  React.useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search)
    const tabParam = urlParams.get('tab')
    // Map old tab names to new consolidated structure
    const tabMapping: { [key: string]: string } = {
      'overview': 'dashboard',
      'field-weather': 'dashboard', 
      'locations': 'field-setup',
      'weather-data': 'field-setup',
      'alerts': 'alerts',
      'scheduler': 'admin',
      'statistics': 'admin'
    }
    const mappedTab = tabMapping[tabParam || ''] || tabParam
    if (mappedTab && ['dashboard', 'field-setup', 'alerts', 'admin'].includes(mappedTab)) {
      setActiveTab(mappedTab)
    }
  }, [])

  return (
    <ProtectedRoute>
      <MainLayout>
        <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Weather Center</h1>
          <p className="text-muted-foreground">
            Comprehensive weather management for your agricultural operations
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="flex items-center gap-1">
            <Cloud className="h-3 w-3" />
            Weather Service Active
          </Badge>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="dashboard" className="flex items-center gap-2">
            <Cloud className="h-4 w-4" />
            Weather Dashboard
          </TabsTrigger>
          <TabsTrigger value="field-setup" className="flex items-center gap-2">
            <MapPin className="h-4 w-4" />
            Field Setup
          </TabsTrigger>
          <TabsTrigger value="alerts" className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4" />
            Alerts & Monitoring
          </TabsTrigger>
          <TabsTrigger value="admin" className="flex items-center gap-2">
            <Settings className="h-4 w-4" />
            Administration
          </TabsTrigger>
        </TabsList>

        <TabsContent value="dashboard" className="space-y-4">
          <WeatherDashboard />
        </TabsContent>

        <TabsContent value="field-setup" className="space-y-4">
          <FieldSetup />
        </TabsContent>

        <TabsContent value="alerts" className="space-y-4">
          <WeatherAlerts />
        </TabsContent>

        <TabsContent value="admin" className="space-y-4">
          <WeatherAdmin />
        </TabsContent>
      </Tabs>
        </div>
      </MainLayout>
    </ProtectedRoute>
  )
}
