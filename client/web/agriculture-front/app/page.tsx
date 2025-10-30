"use client"

import { useEffect, useState } from "react"
import { ProtectedRoute } from "@/components/auth/protected-route"
import { MainLayout } from "@/components/main-layout"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { WeatherWidget } from "@/components/weather/weather-widget"
import { Button } from "@/components/ui/button"
import {
  MapPin,
  Users,
  Wrench,
  DollarSign,
  TrendingUp,
  AlertTriangle,
  Loader2,
} from "lucide-react"
import { FieldsAPI } from "@/lib/api/fields"
import { StaffAPI } from "@/lib/api/staff"
import { EquipmentAPI } from "@/lib/api/equipment"
import { financialApi } from "@/lib/api/financial"
import { useRouter } from "next/navigation"

interface DashboardStats {
  fieldsCount: number
  activeStaffCount: number
  totalStaffCount: number
  operationalEquipment: number
  totalEquipment: number
  monthlyRevenue: number
  notifications: any[]
}

export default function DashboardPage() {
  const router = useRouter()
  const [stats, setStats] = useState<DashboardStats>({
    fieldsCount: 0,
    activeStaffCount: 0,
    totalStaffCount: 0,
    operationalEquipment: 0,
    totalEquipment: 0,
    monthlyRevenue: 0,
    notifications: [],
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    loadDashboardData()
  }, [])

  async function loadDashboardData() {
    try {
      setLoading(true)
      setError(null)

      // Fetch all data in parallel
      const [fieldsData, staffData, equipmentData] = await Promise.all([
        FieldsAPI.getFields({ limit: 1000 }).catch(() => ({ fields: [], total: 0 })),
        StaffAPI.getStaff({ limit: 1000 }).catch(() => ({ staff: [], total: 0 })),
        EquipmentAPI.getEquipment({ limit: 1000 }).catch(() => ({ equipment: [], total: 0 })),
      ])

      // Calculate active staff (those with status ACTIVE)
      const activeStaff = staffData.staff.filter(s => s.status === "ACTIVE").length

      // Calculate operational equipment (not in maintenance or out_of_service)
      const operationalEquipment = equipmentData.equipment.filter(
        e => e.status === "active"
      ).length

      // Try to get financial data for current month
      let monthlyRevenue = 0
      try {
        const now = new Date()
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0]
        const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString().split('T')[0]
        
        const incomeStatement = await financialApi.getIncomeStatement(startOfMonth, endOfMonth)
        // Sum all revenue categories
        monthlyRevenue = Object.values(incomeStatement.revenue || {}).reduce((sum, val) => sum + val, 0)
      } catch (err) {
        console.log("Could not load financial data:", err)
      }

      setStats({
        fieldsCount: fieldsData.total || fieldsData.fields.length,
        activeStaffCount: activeStaff,
        totalStaffCount: staffData.total || staffData.staff.length,
        operationalEquipment,
        totalEquipment: equipmentData.total || equipmentData.equipment.length,
        monthlyRevenue,
        notifications: [],
      })
    } catch (err) {
      console.error("Failed to load dashboard data:", err)
      setError("Failed to load dashboard data. Please try again.")
    } finally {
      setLoading(false)
    }
  }

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(value)
  }

  const calculatePercentage = (value: number, total: number) => {
    if (total === 0) return 0
    return Math.round((value / total) * 100)
  }

  if (loading) {
    return (
      <ProtectedRoute>
        <MainLayout>
          <div className="flex items-center justify-center h-64">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        </MainLayout>
      </ProtectedRoute>
    )
  }

  return (
    <ProtectedRoute>
      <MainLayout>
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold tracking-tight">Dashboard</h2>
              <p className="text-muted-foreground">Overview of your agricultural operations</p>
            </div>
            <Button onClick={loadDashboardData} variant="outline">
              Refresh
            </Button>
          </div>

          {error && (
            <div className="bg-destructive/15 text-destructive px-4 py-3 rounded-md">
              {error}
            </div>
          )}

          {/* Key Metrics */}
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <Card className="cursor-pointer hover:bg-accent/50 transition-colors" onClick={() => router.push('/fields')}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Active Fields</CardTitle>
                <MapPin className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stats.fieldsCount}</div>
                <p className="text-xs text-muted-foreground">
                  {stats.fieldsCount === 0 ? "No fields yet" : "Registered fields"}
                </p>
                {stats.fieldsCount > 0 && (
                  <Progress value={85} className="mt-2" />
                )}
              </CardContent>
            </Card>

            <Card className="cursor-pointer hover:bg-accent/50 transition-colors" onClick={() => router.push('/staff')}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Staff Members</CardTitle>
                <Users className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stats.totalStaffCount}</div>
                <p className="text-xs text-muted-foreground">
                  {stats.activeStaffCount} active
                </p>
                {stats.totalStaffCount > 0 && (
                  <Progress 
                    value={calculatePercentage(stats.activeStaffCount, stats.totalStaffCount)} 
                    className="mt-2" 
                  />
                )}
              </CardContent>
            </Card>

            <Card className="cursor-pointer hover:bg-accent/50 transition-colors" onClick={() => router.push('/equipment')}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Equipment Status</CardTitle>
                <Wrench className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {stats.operationalEquipment}/{stats.totalEquipment}
                </div>
                <p className="text-xs text-muted-foreground">Operational equipment</p>
                {stats.totalEquipment > 0 && (
                  <Progress 
                    value={calculatePercentage(stats.operationalEquipment, stats.totalEquipment)} 
                    className="mt-2" 
                  />
                )}
              </CardContent>
            </Card>

            <Card className="cursor-pointer hover:bg-accent/50 transition-colors" onClick={() => router.push('/financial')}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Monthly Revenue</CardTitle>
                <DollarSign className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{formatCurrency(stats.monthlyRevenue)}</div>
                <p className="text-xs text-muted-foreground">Current month</p>
                {stats.monthlyRevenue > 0 && (
                  <div className="flex items-center gap-1 mt-2 text-xs text-green-600">
                    <TrendingUp className="h-3 w-3" />
                    <span>Revenue tracked</span>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Weather & Quick Actions */}
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <WeatherWidget />
            </div>

            <Card>
              <CardHeader>
                <CardTitle>Quick Actions</CardTitle>
                <CardDescription>Quickly navigate to common tasks</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2">
                <Button 
                  variant="ghost" 
                  className="w-full justify-start" 
                  onClick={() => router.push('/fields/new')}
                >
                  Add New Field
                </Button>
                <Button 
                  variant="ghost" 
                  className="w-full justify-start" 
                  onClick={() => router.push('/equipment')}
                >
                  Schedule Equipment Maintenance
                </Button>
                <Button 
                  variant="ghost" 
                  className="w-full justify-start" 
                  onClick={() => router.push('/staff')}
                >
                  Create Staff Assignment
                </Button>
                <Button 
                  variant="ghost" 
                  className="w-full justify-start" 
                  onClick={() => router.push('/financial')}
                >
                  View Financial Reports
                </Button>
              </CardContent>
            </Card>
          </div>

          {/* System Status */}
          <Card>
            <CardHeader>
              <CardTitle>System Overview</CardTitle>
              <CardDescription>Current system status and alerts</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {stats.fieldsCount === 0 && (
                  <div className="flex items-center gap-3 p-3 bg-blue-50 dark:bg-blue-950 rounded-lg">
                    <MapPin className="h-5 w-5 text-blue-600" />
                    <div className="flex-1">
                      <p className="text-sm font-medium">No fields registered</p>
                      <p className="text-xs text-muted-foreground">
                        Start by adding your first field to begin managing your farm
                      </p>
                    </div>
                    <Button size="sm" onClick={() => router.push('/fields/new')}>
                      Add Field
                    </Button>
                  </div>
                )}

                {stats.totalStaffCount === 0 && (
                  <div className="flex items-center gap-3 p-3 bg-amber-50 dark:bg-amber-950 rounded-lg">
                    <Users className="h-5 w-5 text-amber-600" />
                    <div className="flex-1">
                      <p className="text-sm font-medium">No staff members</p>
                      <p className="text-xs text-muted-foreground">
                        Add staff members to assign tasks and manage workforce
                      </p>
                    </div>
                    <Button size="sm" onClick={() => router.push('/staff')}>
                      Add Staff
                    </Button>
                  </div>
                )}

                {stats.operationalEquipment < stats.totalEquipment && stats.totalEquipment > 0 && (
                  <div className="flex items-center gap-3 p-3 bg-orange-50 dark:bg-orange-950 rounded-lg">
                    <AlertTriangle className="h-5 w-5 text-orange-600" />
                    <div className="flex-1">
                      <p className="text-sm font-medium">
                        {stats.totalEquipment - stats.operationalEquipment} equipment needs attention
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Some equipment is in maintenance or out of service
                      </p>
                    </div>
                    <Button size="sm" onClick={() => router.push('/equipment')}>
                      View Equipment
                    </Button>
                  </div>
                )}

                {stats.fieldsCount > 0 && stats.totalStaffCount > 0 && stats.operationalEquipment === stats.totalEquipment && (
                  <div className="flex items-center gap-3 p-3 bg-green-50 dark:bg-green-950 rounded-lg">
                    <TrendingUp className="h-5 w-5 text-green-600" />
                    <div className="flex-1">
                      <p className="text-sm font-medium">All systems operational</p>
                      <p className="text-xs text-muted-foreground">
                        Your farm operations are running smoothly
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </MainLayout>
    </ProtectedRoute>
  )
}
