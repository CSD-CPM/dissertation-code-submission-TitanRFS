"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { StaffAPI, type StaffDisplay, type TaskDisplay } from "@/lib/api/staff"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Users, Plus, Search, Calendar, CheckCircle, Clock, AlertCircle, UserPlus } from "lucide-react"
import { CreateStaffForm } from "./create-staff-form"
import { CreateTaskForm } from "./create-task-form"
import { EditStaffForm } from "./edit-staff-form"
import { EditTaskForm } from "./edit-task-form"
import { AssignTaskForm } from "./assign-task-form"
import { DeleteConfirmationDialog } from "./delete-confirmation-dialog"
import { ScheduleOverview } from "./schedule-overview"

export function StaffOverview() {
  const [staff, setStaff] = useState<StaffDisplay[]>([])
  const [tasks, setTasks] = useState<TaskDisplay[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedRole, setSelectedRole] = useState<string>("all")
  const [error, setError] = useState("")

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      setLoading(true)
      const [staffData, tasksData] = await Promise.all([StaffAPI.getStaff(), StaffAPI.getTasks()])
      setStaff(staffData.staff || [])
      setTasks(tasksData || [])
    } catch (err) {
      setError("Failed to load staff data")
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const filteredStaff = staff.filter((member) => {
    const matchesSearch =
      member.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      member.email.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesRole = selectedRole === "all" || member.role === selectedRole
    return matchesSearch && matchesRole
  })

  const getStatusColor = (status: string) => {
    switch (status) {
      case "ACTIVE":
        return "bg-green-100 text-green-800"
      case "INACTIVE":
        return "bg-gray-100 text-gray-800"
      case "ON_LEAVE":
        return "bg-yellow-100 text-yellow-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  const getRoleColor = (role: string) => {
    switch (role.toLowerCase()) {
      case "manager":
        return "bg-purple-100 text-purple-800"
      case "supervisor":
        return "bg-blue-100 text-blue-800"
      case "specialist":
        return "bg-orange-100 text-orange-800"
      case "worker":
        return "bg-green-100 text-green-800"
      case "technician":
        return "bg-indigo-100 text-indigo-800"
      case "driver":
        return "bg-yellow-100 text-yellow-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "URGENT":
        return "bg-red-100 text-red-800"
      case "HIGH":
        return "bg-orange-100 text-orange-800"
      case "MEDIUM":
        return "bg-yellow-100 text-yellow-800"
      case "LOW":
        return "bg-green-100 text-green-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  const getTaskStatusIcon = (status: string) => {
    switch (status) {
      case "DONE":
        return <CheckCircle className="h-4 w-4 text-green-600" />
      case "IN_PROGRESS":
        return <Clock className="h-4 w-4 text-blue-600" />
      case "OPEN":
      case "BLOCKED":
        return <AlertCircle className="h-4 w-4 text-orange-600" />
      case "CANCELLED":
        return <AlertCircle className="h-4 w-4 text-red-600" />
      default:
        return <Clock className="h-4 w-4 text-gray-600" />
    }
  }

  const handleDeleteStaff = async (staffId: string) => {
    await StaffAPI.deleteStaff(staffId)
  }

  const handleDeleteTask = async (taskId: string) => {
    await StaffAPI.deleteTask(taskId)
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <Skeleton className="h-8 w-48" />
            <Skeleton className="h-4 w-64 mt-2" />
          </div>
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
          <h2 className="text-2xl font-bold tracking-tight">Staff & Task Management</h2>
          <p className="text-muted-foreground">Manage your team and coordinate work assignments</p>
        </div>
        <div className="flex gap-2">
          <CreateTaskForm onSuccess={loadData} />
          <CreateStaffForm onSuccess={loadData} />
        </div>
      </div>

      {error && (
        <div className="rounded-md bg-destructive/15 p-4">
          <p className="text-sm text-destructive">{error}</p>
        </div>
      )}

      <Tabs defaultValue="staff" className="space-y-4">
        <TabsList>
          <TabsTrigger value="staff">Staff Members</TabsTrigger>
          <TabsTrigger value="tasks">Tasks</TabsTrigger>
          <TabsTrigger value="schedule">Schedule</TabsTrigger>
        </TabsList>

        <TabsContent value="staff" className="space-y-4">
          {/* Search and Filters */}
          <div className="flex items-center gap-4">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search staff..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9"
              />
            </div>
            <div className="flex gap-2">
              {["all", "manager", "supervisor", "specialist", "worker", "technician", "driver"].map((role) => (
                <Button
                  key={role}
                  variant={selectedRole === role ? "default" : "outline"}
                  size="sm"
                  onClick={() => setSelectedRole(role)}
                >
                  {role === "all" ? "All" : role.charAt(0).toUpperCase() + role.slice(1)}
                </Button>
              ))}
            </div>
          </div>

          {/* Staff Grid */}
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filteredStaff.map((member) => (
              <Card key={member.id} className="hover:shadow-md transition-shadow">
                <CardHeader>
                  <div className="flex items-start gap-3">
                    <Avatar className="h-10 w-10">
                      <AvatarFallback className="bg-primary text-primary-foreground">
                        {member.name
                          .split(" ")
                          .map((n) => n[0])
                          .join("")
                          .toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1">
                      <CardTitle className="text-lg">{member.name}</CardTitle>
                      <CardDescription>{member.email}</CardDescription>
                      <div className="flex gap-2 mt-2">
                        <Badge className={getRoleColor(member.role)}>{member.role}</Badge>
                        <Badge className={getStatusColor(member.status)}>{member.status}</Badge>
                      </div>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {member.phone && <p className="text-sm text-muted-foreground">Phone: {member.phone}</p>}
                    {member.department && (
                      <p className="text-sm text-muted-foreground">Department: {member.department}</p>
                    )}
                    {member.hireDate && (
                      <p className="text-sm text-muted-foreground">
                        Hired: {new Date(member.hireDate).toLocaleDateString()}
                      </p>
                    )}
                    {member.hourlyRate && (
                      <p className="text-sm text-muted-foreground">
                        Rate: €{member.hourlyRate}/hr
                      </p>
                    )}
                    <div className="pt-2 space-y-2">
                      <div className="flex gap-2">
                        <EditStaffForm staff={member} onSuccess={loadData} />
                        <DeleteConfirmationDialog
                          title="Delete Staff Member"
                          description="Are you sure you want to delete this staff member?"
                          itemName={member.name}
                          onConfirm={() => handleDeleteStaff(member.id)}
                          onSuccess={loadData}
                        />
                      </div>
                      <Button asChild variant="outline" className="w-full bg-transparent">
                        <Link href={`/staff/${member.id}`}>View Profile</Link>
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {filteredStaff.length === 0 && (
            <div className="text-center py-12">
              <Users className="mx-auto h-12 w-12 text-muted-foreground" />
              <h3 className="mt-4 text-lg font-semibold">No staff members found</h3>
              <p className="text-muted-foreground">
                {searchTerm ? "Try adjusting your search terms." : "Get started by adding your first staff member."}
              </p>
            </div>
          )}
        </TabsContent>

        <TabsContent value="tasks" className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold">Active Tasks</h3>
            <CreateTaskForm onSuccess={loadData} />
          </div>

          <div className="space-y-4">
            {tasks.slice(0, 10).map((task) => (
              <Card key={task.id}>
                <CardContent className="pt-6">
                  <div className="flex items-start gap-3">
                    {getTaskStatusIcon(task.status)}
                    <div className="flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex-1">
                          <h4 className="font-medium">{task.title}</h4>
                          <div className="flex gap-2 mt-1">
                            <Badge className={getPriorityColor(task.priority)}>{task.priority}</Badge>
                            <Badge variant="outline">{task.status}</Badge>
                          </div>
                        </div>
                        <div className="flex gap-1">
                          <AssignTaskForm task={task} onSuccess={loadData} />
                          <EditTaskForm task={task} onSuccess={loadData} />
                          <DeleteConfirmationDialog
                            title="Delete Task"
                            description="Are you sure you want to delete this task?"
                            itemName={task.title}
                            onConfirm={() => handleDeleteTask(task.id)}
                            onSuccess={loadData}
                          />
                        </div>
                      </div>
                      {task.description && <p className="text-sm text-muted-foreground mt-1">{task.description}</p>}
                      <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
                        {task.dueDate && <span>Due: {new Date(task.dueDate).toLocaleDateString()}</span>}
                        {task.estimatedHours && <span>Est: {task.estimatedHours}h</span>}
                        {task.fieldId && <span>Field Task</span>}
                      </div>
                      {task.assignments && task.assignments.length > 0 && (
                        <div className="mt-3 pt-3 border-t">
                          <p className="text-xs text-muted-foreground mb-2">Assigned to:</p>
                          <div className="flex flex-wrap gap-2">
                            {task.assignments.map((assignment) => {
                              const assignedStaff = staff.find(s => s.id === assignment.staffId)
                              return assignedStaff ? (
                                <div key={assignment.id} className="flex items-center gap-1">
                                  <Avatar className="h-5 w-5">
                                    <AvatarFallback className="bg-primary text-primary-foreground text-xs">
                                      {assignedStaff.name
                                        .split(" ")
                                        .map((n) => n[0])
                                        .join("")
                                        .toUpperCase()}
                                    </AvatarFallback>
                                  </Avatar>
                                  <span className="text-xs">{assignedStaff.name}</span>
                                  <Badge variant="outline" className="text-xs">
                                    {assignment.status.toLowerCase()}
                                  </Badge>
                                </div>
                              ) : null
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {tasks.length === 0 && (
            <div className="text-center py-12">
              <CheckCircle className="mx-auto h-12 w-12 text-muted-foreground" />
              <h3 className="mt-4 text-lg font-semibold">No tasks found</h3>
              <p className="text-muted-foreground">Create your first task to get started.</p>
              <div className="mt-4">
                <CreateTaskForm onSuccess={loadData} />
              </div>
            </div>
          )}
        </TabsContent>

        <TabsContent value="schedule" className="space-y-4">
          <ScheduleOverview />
        </TabsContent>
      </Tabs>
    </div>
  )
}
