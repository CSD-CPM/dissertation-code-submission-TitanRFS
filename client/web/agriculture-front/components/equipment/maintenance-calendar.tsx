"use client"

import { useState } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon } from "lucide-react"
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameMonth, isSameDay, addMonths, subMonths, startOfWeek, endOfWeek, parseISO } from "date-fns"

interface MaintenanceRecord {
  id: string
  equipmentId: string
  type: "preventive" | "corrective" | "emergency" | "inspection" | "calibration"
  title: string
  description: string
  scheduledDate: string
  completedDate?: string
  cost?: number
  performedBy?: string
  status: "scheduled" | "in_progress" | "completed" | "cancelled"
  notes?: string
  nextServiceDate?: string
  createdAt: string
}

interface MaintenanceCalendarProps {
  maintenance: MaintenanceRecord[]
  onMaintenanceClick?: (maintenanceId: string) => void
}

export function MaintenanceCalendar({ maintenance, onMaintenanceClick }: MaintenanceCalendarProps) {
  const [currentDate, setCurrentDate] = useState(new Date())
  
  const monthStart = startOfMonth(currentDate)
  const monthEnd = endOfMonth(currentDate)
  const calendarStart = startOfWeek(monthStart)
  const calendarEnd = endOfWeek(monthEnd)
  
  const days = eachDayOfInterval({ start: calendarStart, end: calendarEnd })
  const weekDays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]

  const getMaintenanceForDate = (date: Date) => {
    return maintenance.filter((m) => {
      const scheduledDate = parseISO(m.scheduledDate)
      const nextServiceDate = m.nextServiceDate ? parseISO(m.nextServiceDate) : null
      
      return (
        (isSameDay(scheduledDate, date) && m.status !== 'completed' && m.status !== 'cancelled') ||
        (nextServiceDate && isSameDay(nextServiceDate, date))
      )
    })
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "scheduled":
        return "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200"
      case "in_progress":
        return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200"
      case "completed":
        return "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
      case "cancelled":
        return "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200"
      default:
        return "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200"
    }
  }

  const getTypeColor = (type: string) => {
    switch (type) {
      case "preventive":
        return "bg-green-500"
      case "corrective":
        return "bg-orange-500"
      case "emergency":
        return "bg-red-500"
      case "inspection":
        return "bg-blue-500"
      case "calibration":
        return "bg-purple-500"
      default:
        return "bg-gray-500"
    }
  }

  const previousMonth = () => setCurrentDate(subMonths(currentDate, 1))
  const nextMonth = () => setCurrentDate(addMonths(currentDate, 1))
  const today = () => setCurrentDate(new Date())

  return (
    <div className="space-y-4">
      {/* Calendar Header */}
      <div className="flex items-center justify-between">
        <h3 className="text-2xl font-bold">{format(currentDate, "MMMM yyyy")}</h3>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={today}>
            Today
          </Button>
          <Button variant="outline" size="icon" onClick={previousMonth}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button variant="outline" size="icon" onClick={nextMonth}>
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Legend */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-wrap gap-4 text-sm">
            <div className="flex items-center gap-2">
              <div className={`w-3 h-3 rounded-full ${getTypeColor("preventive")}`}></div>
              <span>Preventive</span>
            </div>
            <div className="flex items-center gap-2">
              <div className={`w-3 h-3 rounded-full ${getTypeColor("corrective")}`}></div>
              <span>Corrective</span>
            </div>
            <div className="flex items-center gap-2">
              <div className={`w-3 h-3 rounded-full ${getTypeColor("emergency")}`}></div>
              <span>Emergency</span>
            </div>
            <div className="flex items-center gap-2">
              <div className={`w-3 h-3 rounded-full ${getTypeColor("inspection")}`}></div>
              <span>Inspection</span>
            </div>
            <div className="flex items-center gap-2">
              <div className={`w-3 h-3 rounded-full ${getTypeColor("calibration")}`}></div>
              <span>Calibration</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Calendar Grid */}
      <Card>
        <CardContent className="pt-6">
          <div className="grid grid-cols-7 gap-2">
            {/* Week day headers */}
            {weekDays.map((day) => (
              <div key={day} className="text-center text-sm font-semibold text-muted-foreground p-2">
                {day}
              </div>
            ))}

            {/* Calendar days */}
            {days.map((day, index) => {
              const dayMaintenance = getMaintenanceForDate(day)
              const isCurrentMonth = isSameMonth(day, currentDate)
              const isToday = isSameDay(day, new Date())

              return (
                <div
                  key={index}
                  className={`
                    min-h-[100px] p-2 border rounded-lg
                    ${!isCurrentMonth ? "bg-muted/50 text-muted-foreground" : "bg-background"}
                    ${isToday ? "border-primary border-2" : "border-border"}
                  `}
                >
                  <div className={`text-sm font-medium mb-1 ${isToday ? "text-primary" : ""}`}>
                    {format(day, "d")}
                  </div>
                  
                  <div className="space-y-1">
                    {dayMaintenance.map((m) => (
                      <div
                        key={m.id}
                        className={`text-xs p-1 rounded cursor-pointer hover:opacity-80 hover:shadow-sm transition-all`}
                        title={`${m.title} - ${m.type}\nClick to view details`}
                        onClick={() => onMaintenanceClick?.(m.id)}
                      >
                        <div className="flex items-center gap-1">
                          <div className={`w-2 h-2 rounded-full ${getTypeColor(m.type)}`}></div>
                          <span className="truncate font-medium">{m.title}</span>
                        </div>
                        <Badge variant="outline" className={`text-[10px] mt-0.5 ${getStatusColor(m.status)}`}>
                          {m.status}
                        </Badge>
                      </div>
                    ))}
                  </div>
                </div>
              )
            })}
          </div>
        </CardContent>
      </Card>

      {/* Upcoming Maintenance List */}
      <Card>
        <CardContent className="pt-6">
          <h4 className="font-semibold mb-4 flex items-center gap-2">
            <CalendarIcon className="h-4 w-4" />
            Upcoming Maintenance
          </h4>
          {maintenance
            .filter((m) => m.status === 'scheduled' || m.status === 'in_progress')
            .sort((a, b) => new Date(a.scheduledDate).getTime() - new Date(b.scheduledDate).getTime())
            .slice(0, 5)
            .map((m) => (
              <div 
                key={m.id} 
                className="flex items-start justify-between py-3 border-b last:border-0 cursor-pointer hover:bg-muted/50 rounded px-2 -mx-2 transition-colors"
                onClick={() => onMaintenanceClick?.(m.id)}
                title="Click to view details"
              >
                <div className="flex items-start gap-3">
                  <div className={`w-3 h-3 rounded-full mt-1 ${getTypeColor(m.type)}`}></div>
                  <div>
                    <div className="font-medium">{m.title}</div>
                    <div className="text-sm text-muted-foreground">{m.description}</div>
                    <div className="text-xs text-muted-foreground mt-1">
                      {format(parseISO(m.scheduledDate), "MMM dd, yyyy")}
                    </div>
                  </div>
                </div>
                <Badge className={getStatusColor(m.status)}>{m.status}</Badge>
              </div>
            ))}
          {maintenance.filter((m) => m.status === 'scheduled' || m.status === 'in_progress').length === 0 && (
            <div className="text-center py-8 text-muted-foreground">
              <CalendarIcon className="mx-auto h-8 w-8 mb-2 opacity-50" />
              <p>No upcoming maintenance scheduled</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

