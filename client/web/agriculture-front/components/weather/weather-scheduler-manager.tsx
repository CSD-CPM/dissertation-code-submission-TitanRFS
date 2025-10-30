"use client"

import { useState } from "react"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { 
  Settings, 
  RefreshCw, 
  Play,
  Clock,
  Activity,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Zap,
  Database,
  Bell,
  Trash2,
  BarChart3
} from "lucide-react"
import { weatherApi, type SchedulerStatus } from "@/lib/api/weather"
import { toast } from "sonner"

export function WeatherSchedulerManager() {
  const [configValues, setConfigValues] = useState({
    currentWeatherInterval: "",
    forecastUpdateInterval: "",
    alertsCheckInterval: "",
    cleanupInterval: ""
  })
  
  const queryClient = useQueryClient()

  // Get scheduler status
  const { data: schedulerStatus, isLoading, refetch: refetchStatus } = useQuery({
    queryKey: ["weather-scheduler-status"],
    queryFn: () => weatherApi.getWeatherSchedulerStatus(),
    refetchInterval: 30000, // 30 seconds
  })

  // Configure scheduler mutation
  const configureMutation = useMutation({
    mutationFn: (config: {
      currentWeatherInterval?: number
      forecastUpdateInterval?: number
      alertsCheckInterval?: number
      cleanupInterval?: number
    }) => weatherApi.configureWeatherScheduler(config),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["weather-scheduler-status"] })
      toast.success("Scheduler configuration updated successfully")
      setConfigValues({
        currentWeatherInterval: "",
        forecastUpdateInterval: "",
        alertsCheckInterval: "",
        cleanupInterval: ""
      })
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || "Failed to update scheduler configuration")
    },
  })

  // Manual trigger mutations
  const manualUpdateMutation = useMutation({
    mutationFn: () => weatherApi.triggerManualWeatherUpdate(),
    onSuccess: (data) => {
      toast.success(data.message)
      refetchStatus()
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || "Failed to trigger manual update")
    },
  })

  const currentWeatherMutation = useMutation({
    mutationFn: () => weatherApi.triggerCurrentWeatherUpdate(),
    onSuccess: (data) => {
      toast.success(data.message)
      refetchStatus()
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || "Failed to trigger current weather update")
    },
  })

  const forecastUpdateMutation = useMutation({
    mutationFn: () => weatherApi.triggerForecastUpdate(),
    onSuccess: (data) => {
      toast.success(data.message)
      refetchStatus()
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || "Failed to trigger forecast update")
    },
  })

  const alertsCheckMutation = useMutation({
    mutationFn: () => weatherApi.triggerAlertsCheck(),
    onSuccess: (data) => {
      toast.success(data.message)
      refetchStatus()
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || "Failed to trigger alerts check")
    },
  })

  const cleanupMutation = useMutation({
    mutationFn: () => weatherApi.triggerCleanup(),
    onSuccess: (data) => {
      toast.success(data.message)
      refetchStatus()
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || "Failed to trigger cleanup")
    },
  })

  const statsGenerationMutation = useMutation({
    mutationFn: () => weatherApi.triggerStatsGeneration(),
    onSuccess: (data) => {
      toast.success(data.message)
      refetchStatus()
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || "Failed to trigger stats generation")
    },
  })

  const handleConfigSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    
    const config: any = {}
    if (configValues.currentWeatherInterval) {
      config.currentWeatherInterval = parseInt(configValues.currentWeatherInterval)
    }
    if (configValues.forecastUpdateInterval) {
      config.forecastUpdateInterval = parseInt(configValues.forecastUpdateInterval)
    }
    if (configValues.alertsCheckInterval) {
      config.alertsCheckInterval = parseInt(configValues.alertsCheckInterval)
    }
    if (configValues.cleanupInterval) {
      config.cleanupInterval = parseInt(configValues.cleanupInterval)
    }

    if (Object.keys(config).length === 0) {
      toast.error("Please provide at least one configuration value")
      return
    }

    configureMutation.mutate(config)
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'ACTIVE': return 'default'
      case 'INACTIVE': return 'secondary'
      case 'ERROR': return 'destructive'
      default: return 'secondary'
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'ACTIVE': return <CheckCircle className="h-4 w-4" />
      case 'INACTIVE': return <XCircle className="h-4 w-4" />
      case 'ERROR': return <AlertTriangle className="h-4 w-4" />
      default: return <Clock className="h-4 w-4" />
    }
  }

  const formatInterval = (minutes: number) => {
    if (minutes < 60) {
      return `${minutes} minutes`
    } else if (minutes < 1440) {
      const hours = Math.floor(minutes / 60)
      const remainingMinutes = minutes % 60
      return remainingMinutes > 0 ? `${hours}h ${remainingMinutes}m` : `${hours} hours`
    } else {
      const days = Math.floor(minutes / 1440)
      const remainingHours = Math.floor((minutes % 1440) / 60)
      return remainingHours > 0 ? `${days}d ${remainingHours}h` : `${days} days`
    }
  }

  return (
    <div className="space-y-6">
      {/* Status Overview */}
      {schedulerStatus && (
        <div className="grid gap-4 md:grid-cols-4">
          <Card>
            <CardContent className="flex items-center gap-3 pt-6">
              {getStatusIcon(schedulerStatus.status)}
              <div>
                <div className="text-lg font-bold">{schedulerStatus.status}</div>
                <div className="text-sm text-muted-foreground">Scheduler Status</div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="flex items-center gap-3 pt-6">
              <Clock className="h-8 w-8 text-blue-500" />
              <div>
                <div className="text-sm font-bold">
                  {schedulerStatus.lastRun 
                    ? new Date(schedulerStatus.lastRun).toLocaleString()
                    : "Never"
                  }
                </div>
                <div className="text-sm text-muted-foreground">Last Run</div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="flex items-center gap-3 pt-6">
              <Activity className="h-8 w-8 text-green-500" />
              <div>
                <div className="text-sm font-bold">
                  {schedulerStatus.nextRun 
                    ? new Date(schedulerStatus.nextRun).toLocaleString()
                    : "Not scheduled"
                  }
                </div>
                <div className="text-sm text-muted-foreground">Next Run</div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="flex items-center gap-3 pt-6">
              <Badge 
                variant={getStatusColor(schedulerStatus.status) as any}
                className="text-lg px-3 py-1"
              >
                {schedulerStatus.status}
              </Badge>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Status Alert */}
      {schedulerStatus?.status === 'ERROR' && (
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            Weather scheduler is experiencing errors. Check the configuration and logs for more details.
          </AlertDescription>
        </Alert>
      )}

      <Tabs defaultValue="status" className="space-y-4">
        <TabsList>
          <TabsTrigger value="status">Status & Configuration</TabsTrigger>
          <TabsTrigger value="manual-triggers">Manual Triggers</TabsTrigger>
          <TabsTrigger value="configure">Configure Scheduler</TabsTrigger>
        </TabsList>

        <TabsContent value="status" className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-medium">Scheduler Configuration</h3>
            <Button variant="outline" onClick={() => refetchStatus()}>
              <RefreshCw className="h-4 w-4 mr-2" />
              Refresh Status
            </Button>
          </div>

          {isLoading ? (
            <Card>
              <CardContent className="flex items-center justify-center py-12">
                <RefreshCw className="h-8 w-8 animate-spin text-muted-foreground" />
              </CardContent>
            </Card>
          ) : schedulerStatus ? (
            <div className="grid gap-4 md:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Settings className="h-5 w-5" />
                    Current Configuration
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium">Current Weather Updates:</span>
                      <Badge variant="outline">
                        {formatInterval(schedulerStatus.configuration.currentWeatherInterval)}
                      </Badge>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium">Forecast Updates:</span>
                      <Badge variant="outline">
                        {formatInterval(schedulerStatus.configuration.forecastUpdateInterval)}
                      </Badge>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium">Alerts Check:</span>
                      <Badge variant="outline">
                        {formatInterval(schedulerStatus.configuration.alertsCheckInterval)}
                      </Badge>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium">Data Cleanup:</span>
                      <Badge variant="outline">
                        {formatInterval(schedulerStatus.configuration.cleanupInterval)}
                      </Badge>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Scheduler Health</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center gap-3">
                    <Badge 
                      variant={getStatusColor(schedulerStatus.status) as any}
                      className="flex items-center gap-2"
                    >
                      {getStatusIcon(schedulerStatus.status)}
                      {schedulerStatus.status}
                    </Badge>
                  </div>
                  
                  <div className="space-y-2 text-sm">
                    <div className="flex items-center justify-between">
                      <span>Last execution:</span>
                      <span className="text-muted-foreground">
                        {schedulerStatus.lastRun 
                          ? new Date(schedulerStatus.lastRun).toLocaleString()
                          : "Never"
                        }
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>Next scheduled:</span>
                      <span className="text-muted-foreground">
                        {schedulerStatus.nextRun 
                          ? new Date(schedulerStatus.nextRun).toLocaleString()
                          : "Not scheduled"
                        }
                      </span>
                    </div>
                  </div>

                  {schedulerStatus.status === 'ACTIVE' && (
                    <div className="pt-3 border-t">
                      <div className="flex items-center gap-2 text-sm text-green-600">
                        <CheckCircle className="h-4 w-4" />
                        Scheduler is running normally
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          ) : (
            <Card>
              <CardContent className="text-center py-12">
                <AlertTriangle className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                <h3 className="text-lg font-medium mb-2">Scheduler Status Unavailable</h3>
                <p className="text-muted-foreground">
                  Unable to retrieve scheduler status. Please check the service connection.
                </p>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="manual-triggers" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Manual Scheduler Triggers</CardTitle>
              <p className="text-sm text-muted-foreground">
                Manually trigger weather operations outside of the scheduled intervals
              </p>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2">
                      <RefreshCw className="h-4 w-4" />
                      Full Manual Update
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground mb-4">
                      Trigger a complete weather update for all fields
                    </p>
                    <Button 
                      onClick={() => manualUpdateMutation.mutate()}
                      disabled={manualUpdateMutation.isPending}
                      className="w-full"
                    >
                      <Zap className="h-4 w-4 mr-2" />
                      {manualUpdateMutation.isPending ? "Triggering..." : "Trigger Update"}
                    </Button>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2">
                      <Activity className="h-4 w-4" />
                      Current Weather
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground mb-4">
                      Update current weather conditions only
                    </p>
                    <Button 
                      variant="outline"
                      onClick={() => currentWeatherMutation.mutate()}
                      disabled={currentWeatherMutation.isPending}
                      className="w-full"
                    >
                      <Clock className="h-4 w-4 mr-2" />
                      {currentWeatherMutation.isPending ? "Updating..." : "Update Current"}
                    </Button>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2">
                      <BarChart3 className="h-4 w-4" />
                      Forecast Update
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground mb-4">
                      Refresh weather forecasts for all fields
                    </p>
                    <Button 
                      variant="outline"
                      onClick={() => forecastUpdateMutation.mutate()}
                      disabled={forecastUpdateMutation.isPending}
                      className="w-full"
                    >
                      <Activity className="h-4 w-4 mr-2" />
                      {forecastUpdateMutation.isPending ? "Updating..." : "Update Forecasts"}
                    </Button>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2">
                      <Bell className="h-4 w-4" />
                      Alerts Check
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground mb-4">
                      Check for new weather alerts and warnings
                    </p>
                    <Button 
                      variant="outline"
                      onClick={() => alertsCheckMutation.mutate()}
                      disabled={alertsCheckMutation.isPending}
                      className="w-full"
                    >
                      <AlertTriangle className="h-4 w-4 mr-2" />
                      {alertsCheckMutation.isPending ? "Checking..." : "Check Alerts"}
                    </Button>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2">
                      <Trash2 className="h-4 w-4" />
                      Data Cleanup
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground mb-4">
                      Clean up expired weather records and cache
                    </p>
                    <Button 
                      variant="outline"
                      onClick={() => cleanupMutation.mutate()}
                      disabled={cleanupMutation.isPending}
                      className="w-full"
                    >
                      <Database className="h-4 w-4 mr-2" />
                      {cleanupMutation.isPending ? "Cleaning..." : "Run Cleanup"}
                    </Button>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2">
                      <BarChart3 className="h-4 w-4" />
                      Generate Statistics
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground mb-4">
                      Generate weather statistics and reports
                    </p>
                    <Button 
                      variant="outline"
                      onClick={() => statsGenerationMutation.mutate()}
                      disabled={statsGenerationMutation.isPending}
                      className="w-full"
                    >
                      <Activity className="h-4 w-4 mr-2" />
                      {statsGenerationMutation.isPending ? "Generating..." : "Generate Stats"}
                    </Button>
                  </CardContent>
                </Card>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="configure" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Configure Scheduler Intervals</CardTitle>
              <p className="text-sm text-muted-foreground">
                Set custom intervals for weather data updates. All intervals are in minutes.
              </p>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleConfigSubmit} className="space-y-6">
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="currentWeatherInterval">
                      Current Weather Update Interval (minutes)
                    </Label>
                    <Input
                      id="currentWeatherInterval"
                      type="number"
                      min="1"
                      placeholder={`Current: ${schedulerStatus?.configuration.currentWeatherInterval || 'Unknown'}`}
                      value={configValues.currentWeatherInterval}
                      onChange={(e) => setConfigValues(prev => ({ 
                        ...prev, 
                        currentWeatherInterval: e.target.value 
                      }))}
                    />
                    <p className="text-xs text-muted-foreground">
                      How often to update current weather conditions
                    </p>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="forecastUpdateInterval">
                      Forecast Update Interval (minutes)
                    </Label>
                    <Input
                      id="forecastUpdateInterval"
                      type="number"
                      min="1"
                      placeholder={`Current: ${schedulerStatus?.configuration.forecastUpdateInterval || 'Unknown'}`}
                      value={configValues.forecastUpdateInterval}
                      onChange={(e) => setConfigValues(prev => ({ 
                        ...prev, 
                        forecastUpdateInterval: e.target.value 
                      }))}
                    />
                    <p className="text-xs text-muted-foreground">
                      How often to update weather forecasts
                    </p>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="alertsCheckInterval">
                      Alerts Check Interval (minutes)
                    </Label>
                    <Input
                      id="alertsCheckInterval"
                      type="number"
                      min="1"
                      placeholder={`Current: ${schedulerStatus?.configuration.alertsCheckInterval || 'Unknown'}`}
                      value={configValues.alertsCheckInterval}
                      onChange={(e) => setConfigValues(prev => ({ 
                        ...prev, 
                        alertsCheckInterval: e.target.value 
                      }))}
                    />
                    <p className="text-xs text-muted-foreground">
                      How often to check for weather alerts
                    </p>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="cleanupInterval">
                      Cleanup Interval (minutes)
                    </Label>
                    <Input
                      id="cleanupInterval"
                      type="number"
                      min="1"
                      placeholder={`Current: ${schedulerStatus?.configuration.cleanupInterval || 'Unknown'}`}
                      value={configValues.cleanupInterval}
                      onChange={(e) => setConfigValues(prev => ({ 
                        ...prev, 
                        cleanupInterval: e.target.value 
                      }))}
                    />
                    <p className="text-xs text-muted-foreground">
                      How often to clean up old weather data
                    </p>
                  </div>
                </div>

                <div className="flex justify-end gap-2">
                  <Button 
                    type="button" 
                    variant="outline"
                    onClick={() => setConfigValues({
                      currentWeatherInterval: "",
                      forecastUpdateInterval: "",
                      alertsCheckInterval: "",
                      cleanupInterval: ""
                    })}
                  >
                    Reset
                  </Button>
                  <Button 
                    type="submit" 
                    disabled={configureMutation.isPending}
                  >
                    <Settings className="h-4 w-4 mr-2" />
                    {configureMutation.isPending ? "Configuring..." : "Update Configuration"}
                  </Button>
                </div>
              </form>

              <div className="mt-6 p-4 bg-muted rounded-lg">
                <h4 className="font-medium mb-2">Recommended Intervals:</h4>
                <div className="grid grid-cols-2 gap-2 text-sm text-muted-foreground">
                  <div>• Current Weather: 15-30 minutes</div>
                  <div>• Forecasts: 60-120 minutes</div>
                  <div>• Alerts Check: 10-15 minutes</div>
                  <div>• Cleanup: 1440 minutes (daily)</div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
