"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { CheckCircle, Clock, AlertCircle, Search, Calendar, Filter } from "lucide-react"
import { StaffAPI, type Task } from "@/lib/api/staff"

interface MyTasksViewProps {
  staffId: string
}

export function MyTasksView({ staffId }: MyTasksViewProps) {
  const [tasks, setTasks] = useState<Task[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [statusFilter, setStatusFilter] = useState<string>("all")
  const [priorityFilter, setPriorityFilter] = useState<string>("all")
  const [error, setError] = useState("")

  useEffect(() => {
    loadTasks()
  }, [staffId])

  const loadTasks = async () => {
    try {
      setLoading(true)
      const tasksData = await StaffAPI.getStaffTasks(staffId)
      setTasks(tasksData)
    } catch (err) {
      setError("Failed to load tasks")
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const filteredTasks = tasks.filter((task) => {
    const matchesSearch = 
      task.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (task.description && task.description.toLowerCase().includes(searchTerm.toLowerCase()))
    const matchesStatus = statusFilter === "all" || task.status === statusFilter
    const matchesPriority = priorityFilter === "all" || task.priority === priorityFilter
    return matchesSearch && matchesStatus && matchesPriority
  })

  const groupedTasks = {
    pending: filteredTasks.filter(t => t.status === "OPEN"),
    inProgress: filteredTasks.filter(t => t.status === "IN_PROGRESS"),
    blocked: filteredTasks.filter(t => t.status === "BLOCKED"),
    completed: filteredTasks.filter(t => t.status === "DONE"),
    overdue: filteredTasks.filter(t => {
      if (!t.dueDate) return false
      const dueDate = new Date(t.dueDate)
      const now = new Date()
      return dueDate < now && (t.status === "OPEN" || t.status === "IN_PROGRESS")
    })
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

  const getStatusColor = (status: string) => {
    switch (status) {
      case "DONE":
        return "bg-green-100 text-green-800"
      case "IN_PROGRESS":
        return "bg-blue-100 text-blue-800"
      case "OPEN":
        return "bg-yellow-100 text-yellow-800"
      case "BLOCKED":
        return "bg-red-100 text-red-800"
      case "CANCELLED":
        return "bg-gray-100 text-gray-800"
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
        return <AlertCircle className="h-4 w-4 text-orange-600" />
      case "BLOCKED":
        return <AlertCircle className="h-4 w-4 text-red-600" />
      case "CANCELLED":
        return <AlertCircle className="h-4 w-4 text-gray-600" />
      default:
        return <Clock className="h-4 w-4 text-gray-600" />
    }
  }

  const isOverdue = (task: Task) => {
    if (!task.dueDate) return false
    const dueDate = new Date(task.dueDate)
    const now = new Date()
    return dueDate < now && (task.status === "OPEN" || task.status === "IN_PROGRESS")
  }

  const TaskCard = ({ task }: { task: Task }) => (
    <Card key={task.id} className={`hover:shadow-md transition-shadow ${isOverdue(task) ? 'border-red-200 bg-red-50' : ''}`}>
      <CardContent className="pt-6">
        <div className="flex items-start gap-3">
          {getTaskStatusIcon(task.status)}
          <div className="flex-1">
            <div className="flex items-start justify-between gap-2">
              <div className="flex-1">
                <h4 className="font-medium">{task.title}</h4>
                <div className="flex gap-2 mt-1">
                  <Badge className={getPriorityColor(task.priority)}>{task.priority}</Badge>
                  <Badge className={getStatusColor(task.status)}>{task.status}</Badge>
                  {isOverdue(task) && <Badge variant="destructive">OVERDUE</Badge>}
                </div>
              </div>
            </div>
            {task.description && <p className="text-sm text-muted-foreground mt-1">{task.description}</p>}
            <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
              {task.dueDate && (
                <span className={isOverdue(task) ? 'text-red-600 font-medium' : ''}>
                  <Calendar className="inline h-3 w-3 mr-1" />
                  Due: {new Date(task.dueDate).toLocaleDateString()}
                </span>
              )}
              {task.estimatedHours && <span>Est: {task.estimatedHours}h</span>}
              {task.actualHours && <span>Actual: {task.actualHours}h</span>}
              {task.fieldId && <span>Field Task</span>}
            </div>
            {task.assignments && task.assignments.length > 0 && (
              <div className="mt-2">
                {task.assignments.map((assignment) => (
                  <Badge key={assignment.id} variant="outline" className="text-xs mr-1">
                    Status: {assignment.status.toLowerCase()}
                  </Badge>
                ))}
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  )

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <Skeleton className="h-8 w-48" />
            <Skeleton className="h-4 w-64 mt-2" />
          </div>
        </div>
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <Card key={i}>
              <CardContent className="pt-6">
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
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">My Tasks</h2>
          <p className="text-muted-foreground">Manage your assigned tasks and track your progress</p>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending</CardTitle>
            <AlertCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{groupedTasks.pending.length}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">In Progress</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{groupedTasks.inProgress.length}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Completed</CardTitle>
            <CheckCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{groupedTasks.completed.length}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Overdue</CardTitle>
            <AlertCircle className="h-4 w-4 text-red-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">{groupedTasks.overdue.length}</div>
          </CardContent>
        </Card>
      </div>

      {error && (
        <div className="rounded-md bg-destructive/15 p-4">
          <p className="text-sm text-destructive">{error}</p>
        </div>
      )}

      {/* Filters */}
      <div className="flex items-center gap-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search tasks..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-40">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="OPEN">Open</SelectItem>
            <SelectItem value="IN_PROGRESS">In Progress</SelectItem>
            <SelectItem value="BLOCKED">Blocked</SelectItem>
            <SelectItem value="DONE">Done</SelectItem>
          </SelectContent>
        </Select>
        <Select value={priorityFilter} onValueChange={setPriorityFilter}>
          <SelectTrigger className="w-40">
            <SelectValue placeholder="Priority" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Priority</SelectItem>
            <SelectItem value="URGENT">Urgent</SelectItem>
            <SelectItem value="HIGH">High</SelectItem>
            <SelectItem value="MEDIUM">Medium</SelectItem>
            <SelectItem value="LOW">Low</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Task Tabs */}
      <Tabs defaultValue="all" className="space-y-4">
        <TabsList>
          <TabsTrigger value="all">All Tasks ({filteredTasks.length})</TabsTrigger>
          <TabsTrigger value="pending">Pending ({groupedTasks.pending.length})</TabsTrigger>
          <TabsTrigger value="active">Active ({groupedTasks.inProgress.length})</TabsTrigger>
          <TabsTrigger value="overdue">Overdue ({groupedTasks.overdue.length})</TabsTrigger>
          <TabsTrigger value="completed">Completed ({groupedTasks.completed.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="all" className="space-y-4">
          {filteredTasks.length === 0 ? (
            <div className="text-center py-12">
              <CheckCircle className="mx-auto h-12 w-12 text-muted-foreground" />
              <h3 className="mt-4 text-lg font-semibold">No tasks found</h3>
              <p className="text-muted-foreground">
                {searchTerm ? "Try adjusting your search terms." : "You have no assigned tasks."}
              </p>
            </div>
          ) : (
            filteredTasks.map((task) => <TaskCard key={task.id} task={task} />)
          )}
        </TabsContent>

        <TabsContent value="pending" className="space-y-4">
          {groupedTasks.pending.length === 0 ? (
            <div className="text-center py-12">
              <AlertCircle className="mx-auto h-12 w-12 text-muted-foreground" />
              <h3 className="mt-4 text-lg font-semibold">No pending tasks</h3>
              <p className="text-muted-foreground">Great! You have no pending tasks.</p>
            </div>
          ) : (
            groupedTasks.pending.map((task) => <TaskCard key={task.id} task={task} />)
          )}
        </TabsContent>

        <TabsContent value="active" className="space-y-4">
          {groupedTasks.inProgress.length === 0 ? (
            <div className="text-center py-12">
              <Clock className="mx-auto h-12 w-12 text-muted-foreground" />
              <h3 className="mt-4 text-lg font-semibold">No active tasks</h3>
              <p className="text-muted-foreground">Start working on a pending task.</p>
            </div>
          ) : (
            groupedTasks.inProgress.map((task) => <TaskCard key={task.id} task={task} />)
          )}
        </TabsContent>

        <TabsContent value="overdue" className="space-y-4">
          {groupedTasks.overdue.length === 0 ? (
            <div className="text-center py-12">
              <CheckCircle className="mx-auto h-12 w-12 text-green-600" />
              <h3 className="mt-4 text-lg font-semibold">No overdue tasks</h3>
              <p className="text-muted-foreground">Excellent! You're on track with all your tasks.</p>
            </div>
          ) : (
            groupedTasks.overdue.map((task) => <TaskCard key={task.id} task={task} />)
          )}
        </TabsContent>

        <TabsContent value="completed" className="space-y-4">
          {groupedTasks.completed.length === 0 ? (
            <div className="text-center py-12">
              <CheckCircle className="mx-auto h-12 w-12 text-muted-foreground" />
              <h3 className="mt-4 text-lg font-semibold">No completed tasks</h3>
              <p className="text-muted-foreground">Completed tasks will appear here.</p>
            </div>
          ) : (
            groupedTasks.completed.map((task) => <TaskCard key={task.id} task={task} />)
          )}
        </TabsContent>
      </Tabs>
    </div>
  )
}
