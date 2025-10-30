"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { staffTaskApi } from "@/lib/api/staff-task"
import type { Staff, Task, PaginationQuery } from "@/lib/api/schemas"

// Query keys
export const staffTaskKeys = {
  all: ["staffTask"] as const,
  staff: () => [...staffTaskKeys.all, "staff"] as const,
  staffMember: (id: string) => [...staffTaskKeys.staff(), id] as const,
  tasks: () => [...staffTaskKeys.all, "tasks"] as const,
  task: (id: string) => [...staffTaskKeys.tasks(), id] as const,
  timesheets: () => [...staffTaskKeys.all, "timesheets"] as const,
  shifts: () => [...staffTaskKeys.all, "shifts"] as const,
  staffStats: (id: string) => [...staffTaskKeys.all, "stats", "staff", id] as const,
  taskStats: () => [...staffTaskKeys.all, "stats", "tasks"] as const,
}

// Staff hooks
export function useStaff(params?: PaginationQuery & {
  status?: 'ACTIVE' | 'INACTIVE'
  position?: string
  skills?: string[]
}) {
  return useQuery({
    queryKey: [...staffTaskKeys.staff(), params],
    queryFn: () => staffTaskApi.getStaff(params),
    staleTime: 5 * 60 * 1000,
  })
}

export function useStaffMember(id: string) {
  return useQuery({
    queryKey: staffTaskKeys.staffMember(id),
    queryFn: () => staffTaskApi.getStaffMember(id),
    enabled: !!id,
    staleTime: 5 * 60 * 1000,
  })
}

export function useCreateStaff() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: {
      firstName: string
      lastName: string
      email?: string
      phone?: string
      position?: string
      hourlyRate?: number
      skills?: string[]
      status?: 'ACTIVE' | 'INACTIVE'
    }) => staffTaskApi.createStaff(data),
    onSuccess: (newStaff) => {
      queryClient.invalidateQueries({ queryKey: staffTaskKeys.staff() })
      queryClient.setQueryData(staffTaskKeys.staffMember(newStaff.id), newStaff)
    },
    onError: (error) => {
      console.error("Failed to create staff member:", error)
    },
  })
}

export function useUpdateStaff() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, data }: { 
      id: string 
      data: {
        firstName?: string
        lastName?: string
        email?: string
        phone?: string
        position?: string
        hourlyRate?: number
        skills?: string[]
        status?: 'ACTIVE' | 'INACTIVE'
      }
    }) => staffTaskApi.updateStaff(id, data),
    onSuccess: (updatedStaff, { id }) => {
      queryClient.setQueryData(staffTaskKeys.staffMember(id), updatedStaff)
      queryClient.invalidateQueries({ queryKey: staffTaskKeys.staff() })
    },
    onError: (error) => {
      console.error("Failed to update staff member:", error)
    },
  })
}

export function useDeleteStaff() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => staffTaskApi.deleteStaff(id),
    onSuccess: (_, id) => {
      queryClient.removeQueries({ queryKey: staffTaskKeys.staffMember(id) })
      queryClient.invalidateQueries({ queryKey: staffTaskKeys.staff() })
      queryClient.invalidateQueries({ queryKey: staffTaskKeys.tasks() })
    },
    onError: (error) => {
      console.error("Failed to delete staff member:", error)
    },
  })
}

// Task hooks
export function useTasks(params?: PaginationQuery & {
  assignedTo?: string
  fieldId?: string
  priority?: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT'
  status?: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED'
  scheduledDate?: string
  dueDate?: string
}) {
  return useQuery({
    queryKey: [...staffTaskKeys.tasks(), params],
    queryFn: () => staffTaskApi.getTasks(params),
    staleTime: 2 * 60 * 1000, // 2 minutes - tasks change more frequently
  })
}

export function useTask(id: string) {
  return useQuery({
    queryKey: staffTaskKeys.task(id),
    queryFn: () => staffTaskApi.getTask(id),
    enabled: !!id,
    staleTime: 2 * 60 * 1000,
  })
}

export function useCreateTask() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: {
      title: string
      description?: string
      assignedTo?: string
      fieldId?: string
      priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT'
      scheduledDate: string
      dueDate?: string
      estimatedHours?: number
    }) => staffTaskApi.createTask(data),
    onSuccess: (newTask) => {
      queryClient.invalidateQueries({ queryKey: staffTaskKeys.tasks() })
      queryClient.setQueryData(staffTaskKeys.task(newTask.id), newTask)
    },
    onError: (error) => {
      console.error("Failed to create task:", error)
    },
  })
}

export function useUpdateTask() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, data }: { 
      id: string 
      data: {
        title?: string
        description?: string
        assignedTo?: string
        fieldId?: string
        priority?: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT'
        status?: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED'
        scheduledDate?: string
        dueDate?: string
        completedAt?: string
        estimatedHours?: number
        actualHours?: number
      }
    }) => staffTaskApi.updateTask(id, data),
    onSuccess: (updatedTask, { id }) => {
      queryClient.setQueryData(staffTaskKeys.task(id), updatedTask)
      queryClient.invalidateQueries({ queryKey: staffTaskKeys.tasks() })
    },
    onError: (error) => {
      console.error("Failed to update task:", error)
    },
  })
}

export function useDeleteTask() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => staffTaskApi.deleteTask(id),
    onSuccess: (_, id) => {
      queryClient.removeQueries({ queryKey: staffTaskKeys.task(id) })
      queryClient.invalidateQueries({ queryKey: staffTaskKeys.tasks() })
    },
    onError: (error) => {
      console.error("Failed to delete task:", error)
    },
  })
}

export function useAssignTask() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, staffId }: { id: string; staffId: string }) =>
      staffTaskApi.assignTask(id, staffId),
    onSuccess: (updatedTask, { id }) => {
      queryClient.setQueryData(staffTaskKeys.task(id), updatedTask)
      queryClient.invalidateQueries({ queryKey: staffTaskKeys.tasks() })
    },
    onError: (error) => {
      console.error("Failed to assign task:", error)
    },
  })
}

export function useCompleteTask() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, actualHours }: { id: string; actualHours?: number }) =>
      staffTaskApi.completeTask(id, actualHours),
    onSuccess: (updatedTask, { id }) => {
      queryClient.setQueryData(staffTaskKeys.task(id), updatedTask)
      queryClient.invalidateQueries({ queryKey: staffTaskKeys.tasks() })
      queryClient.invalidateQueries({ queryKey: staffTaskKeys.taskStats() })
    },
    onError: (error) => {
      console.error("Failed to complete task:", error)
    },
  })
}

// Timesheet hooks
export function useTimesheets(params?: PaginationQuery & {
  staffId?: string
  startDate?: string
  endDate?: string
}) {
  return useQuery({
    queryKey: [...staffTaskKeys.timesheets(), params],
    queryFn: () => staffTaskApi.getTimesheets(params),
    staleTime: 5 * 60 * 1000,
  })
}

export function useCreateTimesheet() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: {
      staffId: string
      taskId: string
      date: string
      hoursWorked: number
      description?: string
    }) => staffTaskApi.createTimesheet(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: staffTaskKeys.timesheets() })
    },
    onError: (error) => {
      console.error("Failed to create timesheet:", error)
    },
  })
}

// Shift hooks
export function useShifts(params?: PaginationQuery & {
  staffId?: string
  startDate?: string
  endDate?: string
}) {
  return useQuery({
    queryKey: [...staffTaskKeys.shifts(), params],
    queryFn: () => staffTaskApi.getShifts(params),
    staleTime: 5 * 60 * 1000,
  })
}

export function useCreateShift() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: {
      staffId: string
      startTime: string
      endTime: string
      breakDuration?: number
    }) => staffTaskApi.createShift(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: staffTaskKeys.shifts() })
    },
    onError: (error) => {
      console.error("Failed to create shift:", error)
    },
  })
}

export function useStartShift() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => staffTaskApi.startShift(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: staffTaskKeys.shifts() })
    },
    onError: (error) => {
      console.error("Failed to start shift:", error)
    },
  })
}

export function useEndShift() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => staffTaskApi.endShift(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: staffTaskKeys.shifts() })
    },
    onError: (error) => {
      console.error("Failed to end shift:", error)
    },
  })
}

// Analytics hooks
export function useStaffStats(staffId: string, params?: {
  startDate?: string
  endDate?: string
}) {
  return useQuery({
    queryKey: [...staffTaskKeys.staffStats(staffId), params],
    queryFn: () => staffTaskApi.getStaffStats(staffId, params),
    enabled: !!staffId,
    staleTime: 15 * 60 * 1000, // 15 minutes
  })
}

export function useTaskStats(params?: {
  startDate?: string
  endDate?: string
  fieldId?: string
}) {
  return useQuery({
    queryKey: [...staffTaskKeys.taskStats(), params],
    queryFn: () => staffTaskApi.getTaskStats(params),
    staleTime: 15 * 60 * 1000,
  })
}
