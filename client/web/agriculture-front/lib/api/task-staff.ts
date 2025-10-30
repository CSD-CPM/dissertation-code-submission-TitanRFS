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

class TaskStaffApiService {
  // Staff API
  async getStaff(params?: PaginationQuery): Promise<PaginatedResponse<Staff>> {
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
    status?: string
    priority?: string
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

  async completeTask(id: string, actualHours?: number): Promise<Task> {
    const response: AxiosResponse<Task> = await axiosClient.patch(`/v1/tasks/${id}/complete`, {
      actualHours
    })
    
    const validatedTask = TaskSchema.parse(response.data)
    return validatedTask
  }

  async assignTask(id: string, staffId: string): Promise<Task> {
    const response: AxiosResponse<Task> = await axiosClient.patch(`/v1/tasks/${id}/assign`, {
      assignedTo: staffId
    })
    
    const validatedTask = TaskSchema.parse(response.data)
    return validatedTask
  }
}

export const taskStaffApi = new TaskStaffApiService()
