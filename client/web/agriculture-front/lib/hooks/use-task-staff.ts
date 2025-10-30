"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { taskStaffApi } from "@/lib/api/task-staff"
import type { Staff, Task, PaginationQuery } from "@/lib/api/schemas"

// Query keys
export const taskStaffKeys = {
  all: ["taskStaff"] as const,
  staff: () => [...taskStaffKeys.all, "staff"] as const,
  staffMember: (id: string) => [...taskStaffKeys.staff(), id] as const,
  tasks: () => [...taskStaffKeys.all, "tasks"] as const,
  task: (id: string) => [...taskStaffKeys.tasks(), id] as const,
}

// Staff hooks
export function useStaff(params?: PaginationQuery) {
  return useQuery({
    queryKey: [...taskStaffKeys.staff(), params],
    queryFn: () => taskStaffApi.getStaff(params),
    staleTime: 5 * 60 * 1000,
  })
}

export function useStaffMember(id: string) {
  return useQuery({
    queryKey: taskStaffKeys.staffMember(id),
    queryFn: () => taskStaffApi.getStaffMember(id),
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
    }) => taskStaffApi.createStaff(data),
    onSuccess: (newStaff) => {
      queryClient.invalidateQueries({ queryKey: taskStaffKeys.staff() })
      queryClient.setQueryData(taskStaffKeys.staffMember(newStaff.id), newStaff)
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
    }) => taskStaffApi.updateStaff(id, data),
    onSuccess: (updatedStaff, { id }) => {
      queryClient.setQueryData(taskStaffKeys.staffMember(id), updatedStaff)
      queryClient.invalidateQueries({ queryKey: taskStaffKeys.staff() })
    },
    onError: (error) => {
      console.error("Failed to update staff member:", error)
    },
  })
}

export function useDeleteStaff() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => taskStaffApi.deleteStaff(id),
    onSuccess: (_, id) => {
      queryClient.removeQueries({ queryKey: taskStaffKeys.staffMember(id) })
      queryClient.invalidateQueries({ queryKey: taskStaffKeys.staff() })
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
  status?: string
  priority?: string
}) {
  return useQuery({
    queryKey: [...taskStaffKeys.tasks(), params],
    queryFn: () => taskStaffApi.getTasks(params),
    staleTime: 2 * 60 * 1000, // 2 minutes (tasks change more frequently)
  })
}

export function useTask(id: string) {
  return useQuery({
    queryKey: taskStaffKeys.task(id),
    queryFn: () => taskStaffApi.getTask(id),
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
    }) => taskStaffApi.createTask(data),
    onSuccess: (newTask) => {
      queryClient.invalidateQueries({ queryKey: taskStaffKeys.tasks() })
      queryClient.setQueryData(taskStaffKeys.task(newTask.id), newTask)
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
    }) => taskStaffApi.updateTask(id, data),
    onSuccess: (updatedTask, { id }) => {
      queryClient.setQueryData(taskStaffKeys.task(id), updatedTask)
      queryClient.invalidateQueries({ queryKey: taskStaffKeys.tasks() })
    },
    onError: (error) => {
      console.error("Failed to update task:", error)
    },
  })
}

export function useDeleteTask() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => taskStaffApi.deleteTask(id),
    onSuccess: (_, id) => {
      queryClient.removeQueries({ queryKey: taskStaffKeys.task(id) })
      queryClient.invalidateQueries({ queryKey: taskStaffKeys.tasks() })
    },
    onError: (error) => {
      console.error("Failed to delete task:", error)
    },
  })
}

export function useCompleteTask() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, actualHours }: { id: string; actualHours?: number }) => 
      taskStaffApi.completeTask(id, actualHours),
    onSuccess: (completedTask, { id }) => {
      queryClient.setQueryData(taskStaffKeys.task(id), completedTask)
      queryClient.invalidateQueries({ queryKey: taskStaffKeys.tasks() })
    },
    onError: (error) => {
      console.error("Failed to complete task:", error)
    },
  })
}

export function useAssignTask() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, staffId }: { id: string; staffId: string }) => 
      taskStaffApi.assignTask(id, staffId),
    onSuccess: (assignedTask, { id }) => {
      queryClient.setQueryData(taskStaffKeys.task(id), assignedTask)
      queryClient.invalidateQueries({ queryKey: taskStaffKeys.tasks() })
    },
    onError: (error) => {
      console.error("Failed to assign task:", error)
    },
  })
}
