"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { authFetch } from "@/lib/api/auth"

export interface Staff {
  id: string
  name: string
  email: string
  phone?: string
  role: "manager" | "supervisor" | "worker" | "specialist"
  department?: string
  hireDate: string
  status: "active" | "inactive" | "on-leave"
  skills: string[]
  createdAt: string
  updatedAt: string
}

export interface Task {
  id: string
  title: string
  description: string
  type: "field-work" | "maintenance" | "planning" | "inspection" | "other"
  priority: "low" | "medium" | "high" | "urgent"
  status: "pending" | "assigned" | "in-progress" | "completed" | "cancelled"
  assignedStaffId?: string
  fieldId?: string
  dueDate: string
  estimatedHours?: number
  actualHours?: number
  notes?: string
  createdAt: string
  updatedAt: string
}

export interface Shift {
  id: string
  staffId: string
  startTime: string
  endTime: string
  date: string
  type: "regular" | "overtime" | "weekend" | "holiday"
  status: "scheduled" | "active" | "completed" | "cancelled"
  notes?: string
  createdAt: string
}

export interface Timesheet {
  id: string
  staffId: string
  date: string
  clockIn: string
  clockOut?: string
  breakDuration?: number
  totalHours?: number
  taskId?: string
  notes?: string
  status: "active" | "completed" | "approved" | "rejected"
  createdAt: string
}

export const staffKeys = {
  all: ["staff"] as const,
  lists: () => [...staffKeys.all, "list"] as const,
  list: (params?: { page?: number; limit?: number; role?: string }) => [...staffKeys.lists(), params] as const,
  details: () => [...staffKeys.all, "detail"] as const,
  detail: (id: string) => [...staffKeys.details(), id] as const,
  tasks: () => [...staffKeys.all, "tasks"] as const,
  tasksList: (params?: { fieldId?: string; assignedStaffId?: string; status?: string }) =>
    [...staffKeys.tasks(), params] as const,
  task: (id: string) => [...staffKeys.tasks(), id] as const,
  shifts: () => [...staffKeys.all, "shifts"] as const,
  shiftsList: (params?: { staffId?: string; date?: string }) => [...staffKeys.shifts(), params] as const,
  timesheets: () => [...staffKeys.all, "timesheets"] as const,
  timesheetsList: (params?: { staffId?: string; date?: string }) => [...staffKeys.timesheets(), params] as const,
}

const staffApi = {
  getStaff: async (params?: { page?: number; limit?: number; role?: string }): Promise<{
    staff: Staff[]
    total: number
  }> => {
    const searchParams = new URLSearchParams()
    if (params?.page) searchParams.set("page", params.page.toString())
    if (params?.limit) searchParams.set("limit", params.limit.toString())
    if (params?.role) searchParams.set("role", params.role)

    const response = await authFetch(`/v1/staff?${searchParams}`)
    if (!response.ok) throw new Error("Failed to fetch staff")
    return response.json()
  },

  getStaffMember: async (id: string): Promise<Staff> => {
    const response = await authFetch(`/v1/staff/${id}`)
    if (!response.ok) throw new Error("Failed to fetch staff member")
    return response.json()
  },

  createStaff: async (staff: Omit<Staff, "id" | "createdAt" | "updatedAt">): Promise<Staff> => {
    const response = await authFetch(`/v1/staff`, {
      method: "POST",
      body: JSON.stringify(staff),
    })
    if (!response.ok) throw new Error("Failed to create staff member")
    return response.json()
  },

  updateStaff: async (id: string, staff: Partial<Staff>): Promise<Staff> => {
    const response = await authFetch(`/v1/staff/${id}`, {
      method: "PATCH",
      body: JSON.stringify(staff),
    })
    if (!response.ok) throw new Error("Failed to update staff member")
    return response.json()
  },

  getTasks: async (params?: { fieldId?: string; assignedStaffId?: string; status?: string }): Promise<Task[]> => {
    const searchParams = new URLSearchParams()
    if (params?.fieldId) searchParams.set("fieldId", params.fieldId)
    if (params?.assignedStaffId) searchParams.set("assignedStaffId", params.assignedStaffId)
    if (params?.status) searchParams.set("status", params.status)

    const response = await authFetch(`/v1/tasks?${searchParams}`)
    if (!response.ok) throw new Error("Failed to fetch tasks")
    return response.json()
  },

  getTask: async (id: string): Promise<Task> => {
    const response = await authFetch(`/v1/tasks/${id}`)
    if (!response.ok) throw new Error("Failed to fetch task")
    return response.json()
  },

  createTask: async (task: Omit<Task, "id" | "createdAt" | "updatedAt">): Promise<Task> => {
    const response = await authFetch(`/v1/tasks`, {
      method: "POST",
      body: JSON.stringify(task),
    })
    if (!response.ok) throw new Error("Failed to create task")
    return response.json()
  },

  updateTask: async (id: string, task: Partial<Task>): Promise<Task> => {
    const response = await authFetch(`/v1/tasks/${id}`, {
      method: "PATCH",
      body: JSON.stringify(task),
    })
    if (!response.ok) throw new Error("Failed to update task")
    return response.json()
  },

  assignTask: async (taskId: string, staffId: string): Promise<Task> => {
    const response = await authFetch(`/v1/tasks/${taskId}/assign`, {
      method: "POST",
      body: JSON.stringify({ staffId }),
    })
    if (!response.ok) throw new Error("Failed to assign task")
    return response.json()
  },

  completeTask: async (taskId: string, actualHours?: number, notes?: string): Promise<Task> => {
    const response = await authFetch(`/v1/tasks/${taskId}/complete`, {
      method: "POST",
      body: JSON.stringify({ actualHours, notes }),
    })
    if (!response.ok) throw new Error("Failed to complete task")
    return response.json()
  },

  getShifts: async (params?: { staffId?: string; date?: string }): Promise<Shift[]> => {
    const searchParams = new URLSearchParams()
    if (params?.staffId) searchParams.set("staffId", params.staffId)
    if (params?.date) searchParams.set("date", params.date)

    const response = await authFetch(`/v1/shifts?${searchParams}`)
    if (!response.ok) throw new Error("Failed to fetch shifts")
    return response.json()
  },

  createShift: async (shift: Omit<Shift, "id" | "createdAt">): Promise<Shift> => {
    const response = await authFetch(`/v1/shifts`, {
      method: "POST",
      body: JSON.stringify(shift),
    })
    if (!response.ok) throw new Error("Failed to create shift")
    return response.json()
  },

  getTimesheets: async (params?: { staffId?: string; date?: string }): Promise<Timesheet[]> => {
    const searchParams = new URLSearchParams()
    if (params?.staffId) searchParams.set("staffId", params.staffId)
    if (params?.date) searchParams.set("date", params.date)

    const response = await authFetch(`/v1/timesheets?${searchParams}`)
    if (!response.ok) throw new Error("Failed to fetch timesheets")
    return response.json()
  },

  createTimesheet: async (timesheet: Omit<Timesheet, "id" | "createdAt">): Promise<Timesheet> => {
    const response = await authFetch(`/v1/timesheets`, {
      method: "POST",
      body: JSON.stringify(timesheet),
    })
    if (!response.ok) throw new Error("Failed to create timesheet")
    return response.json()
  },

  updateTimesheet: async (id: string, timesheet: Partial<Timesheet>): Promise<Timesheet> => {
    const response = await authFetch(`/v1/timesheets/${id}`, {
      method: "PATCH",
      body: JSON.stringify(timesheet),
    })
    if (!response.ok) throw new Error("Failed to update timesheet")
    return response.json()
  },
}

// Staff hooks
export function useStaff(params?: { page?: number; limit?: number; role?: string }) {
  return useQuery({
    queryKey: staffKeys.list(params),
    queryFn: () => staffApi.getStaff(params),
  })
}

export function useStaffMember(id: string) {
  return useQuery({
    queryKey: staffKeys.detail(id),
    queryFn: () => staffApi.getStaffMember(id),
    enabled: !!id,
  })
}

export function useCreateStaff() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: staffApi.createStaff,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: staffKeys.lists() })
    },
  })
}

export function useUpdateStaff() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, staff }: { id: string; staff: Partial<Staff> }) => staffApi.updateStaff(id, staff),
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: staffKeys.detail(id) })
      queryClient.invalidateQueries({ queryKey: staffKeys.lists() })
    },
  })
}

// Task hooks
export function useTasks(params?: { fieldId?: string; assignedStaffId?: string; status?: string }) {
  return useQuery({
    queryKey: staffKeys.tasksList(params),
    queryFn: () => staffApi.getTasks(params),
  })
}

export function useTask(id: string) {
  return useQuery({
    queryKey: staffKeys.task(id),
    queryFn: () => staffApi.getTask(id),
    enabled: !!id,
  })
}

export function useCreateTask() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: staffApi.createTask,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: staffKeys.tasks() })
    },
  })
}

export function useUpdateTask() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, task }: { id: string; task: Partial<Task> }) => staffApi.updateTask(id, task),
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: staffKeys.task(id) })
      queryClient.invalidateQueries({ queryKey: staffKeys.tasks() })
    },
  })
}

export function useAssignTask() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ taskId, staffId }: { taskId: string; staffId: string }) => staffApi.assignTask(taskId, staffId),
    onSuccess: (_, { taskId }) => {
      queryClient.invalidateQueries({ queryKey: staffKeys.task(taskId) })
      queryClient.invalidateQueries({ queryKey: staffKeys.tasks() })
    },
  })
}

export function useCompleteTask() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ taskId, actualHours, notes }: { taskId: string; actualHours?: number; notes?: string }) =>
      staffApi.completeTask(taskId, actualHours, notes),
    onSuccess: (_, { taskId }) => {
      queryClient.invalidateQueries({ queryKey: staffKeys.task(taskId) })
      queryClient.invalidateQueries({ queryKey: staffKeys.tasks() })
    },
  })
}

// Shift hooks
export function useShifts(params?: { staffId?: string; date?: string }) {
  return useQuery({
    queryKey: staffKeys.shiftsList(params),
    queryFn: () => staffApi.getShifts(params),
  })
}

export function useCreateShift() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: staffApi.createShift,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: staffKeys.shifts() })
    },
  })
}

// Timesheet hooks
export function useTimesheets(params?: { staffId?: string; date?: string }) {
  return useQuery({
    queryKey: staffKeys.timesheetsList(params),
    queryFn: () => staffApi.getTimesheets(params),
  })
}

export function useCreateTimesheet() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: staffApi.createTimesheet,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: staffKeys.timesheets() })
    },
  })
}

export function useUpdateTimesheet() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, timesheet }: { id: string; timesheet: Partial<Timesheet> }) =>
      staffApi.updateTimesheet(id, timesheet),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: staffKeys.timesheets() })
    },
  })
}
