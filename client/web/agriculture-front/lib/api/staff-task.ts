import axiosClient from "@/lib/axios-client"
import { type AxiosResponse } from "@/lib/axios-client"
import { 
  Staff, 
  StaffSchema, 
  Task, 
  TaskSchema,
  PaginatedResponse,
  PaginationQuery,
  PaginatedResponseSchema
} from "./schemas"

class StaffTaskApiService {
  // Staff API
  async getStaff(params?: PaginationQuery & {
    status?: 'ACTIVE' | 'INACTIVE'
    position?: string
    skills?: string[]
  }): Promise<PaginatedResponse<Staff>> {
    const response: AxiosResponse<PaginatedResponse<Staff>> = await axiosClient.get("/v1/staff", {
      params
    })
    
    const validatedResponse = PaginatedResponseSchema(StaffSchema).parse(response.data)
    return validatedResponse
  }

  async getStaffMember(id: string): Promise<Staff> {
    const response: AxiosResponse<Staff> = await axiosClient.get(`/v1/staff/${id}`)
    
    const validatedStaff = StaffSchema.parse(response.data)
    return validatedStaff
  }

  async createStaff(data: {
    firstName: string
    lastName: string
    email?: string
    phone?: string
    position?: string
    hourlyRate?: number
    skills?: string[]
    status?: 'ACTIVE' | 'INACTIVE'
  }): Promise<Staff> {
    const response: AxiosResponse<Staff> = await axiosClient.post("/v1/staff", data)
    
    const validatedStaff = StaffSchema.parse(response.data)
    return validatedStaff
  }

  async updateStaff(id: string, data: {
    firstName?: string
    lastName?: string
    email?: string
    phone?: string
    position?: string
    hourlyRate?: number
    skills?: string[]
    status?: 'ACTIVE' | 'INACTIVE'
  }): Promise<Staff> {
    const response: AxiosResponse<Staff> = await axiosClient.patch(`/v1/staff/${id}`, data)
    
    const validatedStaff = StaffSchema.parse(response.data)
    return validatedStaff
  }

  async deleteStaff(id: string): Promise<void> {
    await axiosClient.delete(`/v1/staff/${id}`)
  }

  // Tasks API
  async getTasks(params?: PaginationQuery & {
    assignedTo?: string
    fieldId?: string
    priority?: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT'
    status?: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED'
    scheduledDate?: string
    dueDate?: string
  }): Promise<PaginatedResponse<Task>> {
    const response: AxiosResponse<PaginatedResponse<Task>> = await axiosClient.get("/v1/tasks", {
      params
    })
    
    const validatedResponse = PaginatedResponseSchema(TaskSchema).parse(response.data)
    return validatedResponse
  }

  async getTask(id: string): Promise<Task> {
    const response: AxiosResponse<Task> = await axiosClient.get(`/v1/tasks/${id}`)
    
    const validatedTask = TaskSchema.parse(response.data)
    return validatedTask
  }

  async createTask(data: {
    title: string
    description?: string
    assignedTo?: string
    fieldId?: string
    priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT'
    scheduledDate: string
    dueDate?: string
    estimatedHours?: number
  }): Promise<Task> {
    const response: AxiosResponse<Task> = await axiosClient.post("/v1/tasks", data)
    
    const validatedTask = TaskSchema.parse(response.data)
    return validatedTask
  }

  async updateTask(id: string, data: {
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
  }): Promise<Task> {
    const response: AxiosResponse<Task> = await axiosClient.patch(`/v1/tasks/${id}`, data)
    
    const validatedTask = TaskSchema.parse(response.data)
    return validatedTask
  }

  async deleteTask(id: string): Promise<void> {
    await axiosClient.delete(`/v1/tasks/${id}`)
  }

  async assignTask(id: string, staffId: string): Promise<Task> {
    const response: AxiosResponse<Task> = await axiosClient.patch(`/v1/tasks/${id}/assign`, {
      assignedTo: staffId
    })
    
    const validatedTask = TaskSchema.parse(response.data)
    return validatedTask
  }

  async completeTask(id: string, actualHours?: number): Promise<Task> {
    const response: AxiosResponse<Task> = await axiosClient.patch(`/v1/tasks/${id}/complete`, {
      actualHours,
      completedAt: new Date().toISOString()
    })
    
    const validatedTask = TaskSchema.parse(response.data)
    return validatedTask
  }

  // Timesheets API
  async getTimesheets(params?: PaginationQuery & {
    staffId?: string
    startDate?: string
    endDate?: string
  }): Promise<PaginatedResponse<{
    id: string
    staffId: string
    taskId: string
    date: string
    hoursWorked: number
    description?: string
    createdAt: string
    updatedAt: string
  }>> {
    const response = await axiosClient.get("/v1/timesheets", { params })
    return response.data
  }

  async createTimesheet(data: {
    staffId: string
    taskId: string
    date: string
    hoursWorked: number
    description?: string
  }): Promise<{
    id: string
    staffId: string
    taskId: string
    date: string
    hoursWorked: number
    description?: string
    createdAt: string
    updatedAt: string
  }> {
    const response = await axiosClient.post("/v1/timesheets", data)
    return response.data
  }

  // Shifts API
  async getShifts(params?: PaginationQuery & {
    staffId?: string
    startDate?: string
    endDate?: string
  }): Promise<PaginatedResponse<{
    id: string
    staffId: string
    startTime: string
    endTime: string
    breakDuration: number
    totalHours: number
    status: 'SCHEDULED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED'
    createdAt: string
    updatedAt: string
  }>> {
    const response = await axiosClient.get("/v1/shifts", { params })
    return response.data
  }

  async createShift(data: {
    staffId: string
    startTime: string
    endTime: string
    breakDuration?: number
  }): Promise<{
    id: string
    staffId: string
    startTime: string
    endTime: string
    breakDuration: number
    totalHours: number
    status: 'SCHEDULED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED'
    createdAt: string
    updatedAt: string
  }> {
    const response = await axiosClient.post("/v1/shifts", data)
    return response.data
  }

  async startShift(id: string): Promise<void> {
    await axiosClient.patch(`/v1/shifts/${id}/start`)
  }

  async endShift(id: string): Promise<void> {
    await axiosClient.patch(`/v1/shifts/${id}/end`)
  }

  // Analytics
  async getStaffStats(staffId: string, params?: {
    startDate?: string
    endDate?: string
  }): Promise<{
    totalHours: number
    tasksCompleted: number
    avgHoursPerTask: number
    efficiency: number
  }> {
    const response = await axiosClient.get(`/v1/staff/${staffId}/stats`, { params })
    return response.data
  }

  async getTaskStats(params?: {
    startDate?: string
    endDate?: string
    fieldId?: string
  }): Promise<{
    totalTasks: number
    completedTasks: number
    overdueTasks: number
    completionRate: number
    avgCompletionTime: number
  }> {
    const response = await axiosClient.get("/v1/tasks/stats", { params })
    return response.data
  }
}

export const staffTaskApi = new StaffTaskApiService()
