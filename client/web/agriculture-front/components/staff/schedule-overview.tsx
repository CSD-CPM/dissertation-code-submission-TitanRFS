"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Skeleton } from "@/components/ui/skeleton"
import { 
  Calendar, 
  Clock, 
  Plus, 
  Users, 
  CalendarDays,
  Timer,
  PlayCircle,
  PauseCircle,
  StopCircle,
  Edit,
  Trash2
} from "lucide-react"
import { StaffAPI, type StaffDisplay, type Shift, type Timesheet } from "@/lib/api/staff"
import { CreateShiftForm } from "./create-shift-form"
import { CreateTimesheetForm } from "./create-timesheet-form"
import { EditShiftForm } from "./edit-shift-form"
import { DeleteConfirmationDialog } from "./delete-confirmation-dialog"

export function ScheduleOverview() {
  const [staff, setStaff] = useState<StaffDisplay[]>([])
  const [shifts, setShifts] = useState<Shift[]>([])
  const [timesheets, setTimesheets] = useState<Timesheet[]>([])
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0])
  const [selectedStaff, setSelectedStaff] = useState<string>("all")
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  useEffect(() => {
    loadData()
  }, [selectedDate, selectedStaff])

  const loadData = async () => {
    try {
      setLoading(true)
      const [staffData, shiftsData, timesheetsData] = await Promise.all([
        StaffAPI.getStaff(),
        StaffAPI.getShifts({
          date: selectedDate,
          ...(selectedStaff !== "all" && { staffId: selectedStaff })
        }),
        StaffAPI.getTimesheets({
          date: selectedDate,
          ...(selectedStaff !== "all" && { staffId: selectedStaff })
        })
      ])
      
      setStaff(staffData.staff || [])
      setShifts(shiftsData || [])
      setTimesheets(timesheetsData || [])
    } catch (err) {
      setError("Failed to load schedule data")
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const handleDeleteShift = async (shiftId: string) => {
    await StaffAPI.deleteShift(shiftId)
  }

  const handleDeleteTimesheet = async (timesheetId: string) => {
    await StaffAPI.deleteTimesheet(timesheetId)
  }

  const getShiftStatusColor = (status: string) => {
    switch (status) {
      case "scheduled":
        return "bg-blue-100 text-blue-800"
      case "active":
      case "started":
        return "bg-green-100 text-green-800"
      case "break":
        return "bg-yellow-100 text-yellow-800"
      case "completed":
        return "bg-gray-100 text-gray-800"
      case "cancelled":
        return "bg-red-100 text-red-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  const getTimesheetStatusColor = (status: string) => {
    switch (status) {
      case "draft":
        return "bg-gray-100 text-gray-800"
      case "submitted":
        return "bg-blue-100 text-blue-800"
      case "approved":
        return "bg-green-100 text-green-800"
      case "rejected":
        return "bg-red-100 text-red-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  const getStaffName = (staffId: string) => {
    const staffMember = staff.find(s => s.id === staffId)
    return staffMember ? staffMember.name : "Unknown Staff"
  }

  const formatTime = (dateString: string) => {
    return new Date(dateString).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  }

  const formatDuration = (hours: number) => {
    const h = Math.floor(hours)
    const m = Math.round((hours - h) * 60)
    return `${h}h ${m}m`
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-10 w-32" />
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Card key={i}>
              <CardHeader>
                <Skeleton className="h-6 w-32" />
                <Skeleton className="h-4 w-48" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-20 w-full" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Schedule Management</h2>
          <p className="text-muted-foreground">Manage work schedules, shifts, and time tracking</p>
        </div>
        <div className="flex gap-2">
          <CreateTimesheetForm staff={staff} onSuccess={loadData} />
          <CreateShiftForm staff={staff} onSuccess={loadData} />
        </div>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* Filters */}
      <div className="flex gap-4 items-end">
        <div className="space-y-2">
          <Label htmlFor="date">Date</Label>
          <Input
            id="date"
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="w-auto"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="staff">Staff Member</Label>
          <Select value={selectedStaff} onValueChange={setSelectedStaff}>
            <SelectTrigger className="w-48">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Staff</SelectItem>
              {staff.map((member) => (
                <SelectItem key={member.id} value={member.id}>
                  {member.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <Tabs defaultValue="shifts" className="space-y-4">
        <TabsList>
          <TabsTrigger value="shifts">Shifts</TabsTrigger>
          <TabsTrigger value="timesheets">Timesheets</TabsTrigger>
          <TabsTrigger value="overview">Daily Overview</TabsTrigger>
        </TabsList>

        <TabsContent value="shifts" className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold">Scheduled Shifts</h3>
            <CreateShiftForm staff={staff} onSuccess={loadData} />
          </div>

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {shifts.map((shift) => (
              <Card key={shift.id}>
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div>
                      <CardTitle className="text-lg">{getStaffName(shift.staffId)}</CardTitle>
                      <CardDescription>
                        {formatTime(shift.startTime)} - {formatTime(shift.endTime)}
                      </CardDescription>
                    </div>
                    <div className="flex gap-1">
                      <EditShiftForm shift={shift} staff={staff} onSuccess={loadData} />
                      <DeleteConfirmationDialog
                        title="Delete Shift"
                        description="Are you sure you want to delete this shift?"
                        itemName={`${getStaffName(shift.staffId)} shift`}
                        onConfirm={() => handleDeleteShift(shift.id)}
                        onSuccess={loadData}
                      />
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <Badge className={getShiftStatusColor(shift.status)}>
                      {shift.status}
                    </Badge>
                    {shift.type && (
                      <p className="text-sm text-muted-foreground">
                        Type: {shift.type}
                      </p>
                    )}
                    {shift.totalHours && (
                      <p className="text-sm text-muted-foreground">
                        Duration: {formatDuration(shift.totalHours)}
                      </p>
                    )}
                    {shift.notes && (
                      <p className="text-sm text-muted-foreground">
                        Notes: {shift.notes}
                      </p>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {shifts.length === 0 && (
            <div className="text-center py-12">
              <CalendarDays className="mx-auto h-12 w-12 text-muted-foreground" />
              <h3 className="mt-4 text-lg font-semibold">No shifts scheduled</h3>
              <p className="text-muted-foreground">Schedule shifts for your team members.</p>
              <div className="mt-4">
                <CreateShiftForm staff={staff} onSuccess={loadData} />
              </div>
            </div>
          )}
        </TabsContent>

        <TabsContent value="timesheets" className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold">Time Tracking</h3>
            <CreateTimesheetForm staff={staff} onSuccess={loadData} />
          </div>

          <div className="space-y-4">
            {timesheets.map((timesheet) => (
              <Card key={timesheet.id}>
                <CardContent className="pt-6">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <h4 className="font-medium">{getStaffName(timesheet.staffId)}</h4>
                        <Badge className={getTimesheetStatusColor(timesheet.status)}>
                          {timesheet.status}
                        </Badge>
                      </div>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm text-muted-foreground">
                        <div>
                          <span className="font-medium">Start:</span> {formatTime(timesheet.startTime)}
                        </div>
                        <div>
                          <span className="font-medium">End:</span> {formatTime(timesheet.endTime)}
                        </div>
                        <div>
                          <span className="font-medium">Total:</span> {formatDuration(timesheet.totalHours)}
                        </div>
                        {timesheet.breakDuration > 0 && (
                          <div>
                            <span className="font-medium">Break:</span> {timesheet.breakDuration}m
                          </div>
                        )}
                      </div>
                      {timesheet.description && (
                        <p className="text-sm text-muted-foreground mt-2">
                          {timesheet.description}
                        </p>
                      )}
                    </div>
                    <div className="flex gap-1">
                      <Button variant="outline" size="sm">
                        <Edit className="h-4 w-4" />
                      </Button>
                      <DeleteConfirmationDialog
                        title="Delete Timesheet"
                        description="Are you sure you want to delete this timesheet?"
                        itemName={`${getStaffName(timesheet.staffId)} timesheet`}
                        onConfirm={() => handleDeleteTimesheet(timesheet.id)}
                        onSuccess={loadData}
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {timesheets.length === 0 && (
            <div className="text-center py-12">
              <Timer className="mx-auto h-12 w-12 text-muted-foreground" />
              <h3 className="mt-4 text-lg font-semibold">No time entries</h3>
              <p className="text-muted-foreground">Start tracking work hours for your team.</p>
              <div className="mt-4">
                <CreateTimesheetForm staff={staff} onSuccess={loadData} />
              </div>
            </div>
          )}
        </TabsContent>

        <TabsContent value="overview" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Daily Overview</CardTitle>
              <CardDescription>
                Summary for {new Date(selectedDate).toLocaleDateString()}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="text-center">
                  <div className="text-2xl font-bold">{shifts.length}</div>
                  <div className="text-sm text-muted-foreground">Scheduled Shifts</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold">{timesheets.length}</div>
                  <div className="text-sm text-muted-foreground">Time Entries</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold">
                    {shifts.filter(s => s.status === "active" || s.status === "started").length}
                  </div>
                  <div className="text-sm text-muted-foreground">Active Shifts</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold">
                    {Math.round(timesheets.reduce((sum, t) => sum + t.totalHours, 0))}h
                  </div>
                  <div className="text-sm text-muted-foreground">Total Hours</div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}

