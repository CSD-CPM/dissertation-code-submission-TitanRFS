interface Staff {
  id: string
  employeeId: string
  firstName: string
  lastName: string
  email: string
  phone?: string
  position?: string
  department?: string
  hireDate?: string
  status: "ACTIVE" | "INACTIVE" | "ON_LEAVE"
  hourlyRate?: number
  skills?: string[]
  isActive: boolean
  metadata?: Record<string, any>
  createdAt: string
  updatedAt: string
  tenantId: string
}

// Helper interface for UI display
interface StaffDisplay extends Staff {
  name: string // computed from firstName + lastName
  role: string // alias for position
}

interface CreateStaffRequest {
  employeeId: string
  firstName: string
  lastName: string
  email: string
  phone?: string
  position?: string
  department?: string
  hireDate?: string
  hourlyRate?: number
  skills?: string[]
  metadata?: Record<string, any>
}

interface TaskAssignment {
  id: string
  taskId: string
  staffId: string
  status: "ASSIGNED" | "ACCEPTED" | "IN_PROGRESS" | "COMPLETED" | "DECLINED"
  assignedAt: string
  assignedBy: string
  acceptedAt?: string
  completedAt?: string
  notes?: string
}

interface Task {
  id: string
  title: string
  description?: string
  fieldId?: string
  scheduleId?: string
  priority: "LOW" | "MEDIUM" | "HIGH" | "URGENT"
  status: "OPEN" | "IN_PROGRESS" | "BLOCKED" | "DONE" | "CANCELLED"
  dueDate?: string
  startDate?: string
  completedDate?: string
  estimatedHours?: number
  actualHours?: number
  createdBy: string
  assignedBy?: string
  assignments?: TaskAssignment[]
  assignedStaff?: StaffDisplay[]
  metadata?: Record<string, any>
  createdAt: string
  updatedAt: string
  tenantId: string
}

// Helper interface for UI display
interface TaskDisplay extends Task {
  // Add computed fields if needed
  type?: "field-work" | "maintenance" | "planning" | "inspection" | "other" // For UI compatibility
  assignedStaffId?: string // For UI compatibility
  notes?: string // For UI compatibility
}

interface CreateTaskRequest {
  title: string
  description?: string
  fieldId?: string
  scheduleId?: string
  priority: "LOW" | "MEDIUM" | "HIGH" | "URGENT"
  dueDate?: string
  estimatedHours?: number
  metadata?: Record<string, any>
}

interface Shift {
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

interface Timesheet {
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

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000"

export class StaffAPI {
  private static async getAuthHeaders() {
    const token = localStorage.getItem("accessToken")
    const headers = {
      "Content-Type": "application/json",
      ...(token && { Authorization: `Bearer ${token}` }),
    }
    
    if (!token) {
      console.warn('No access token found in localStorage')
    }
    
    return headers
  }

  private static transformStaffForDisplay(staff: Staff): StaffDisplay {
    return {
      ...staff,
      name: `${staff.firstName} ${staff.lastName}`.trim(),
      role: staff.position || "unassigned",
      skills: staff.skills || [],
    }
  }

  // Staff Management
  static async getStaff(params?: { page?: number; limit?: number; role?: string }): Promise<{
    staff: StaffDisplay[]
    total: number
  }> {
    const searchParams = new URLSearchParams()
    if (params?.page) searchParams.set("page", params.page.toString())
    if (params?.limit) searchParams.set("limit", params.limit.toString())
    if (params?.role) searchParams.set("role", params.role)

    const response = await fetch(`${API_BASE_URL}/v1/staff?${searchParams}`, {
      headers: await this.getAuthHeaders(),
    })

    if (!response.ok) throw new Error("Failed to fetch staff")
    const data = await response.json()
    const rawStaff = data.data || data.staff || data || []
    return {
      staff: rawStaff.map((staff: Staff) => this.transformStaffForDisplay(staff)),
      total: data.total || 0
    }
  }

  static async getStaffMember(id: string): Promise<StaffDisplay> {
    const response = await fetch(`${API_BASE_URL}/v1/staff/${id}`, {
      headers: await this.getAuthHeaders(),
    })

    if (!response.ok) throw new Error("Failed to fetch staff member")
    const staff: Staff = await response.json()
    return this.transformStaffForDisplay(staff)
  }

  static async createStaff(staff: CreateStaffRequest): Promise<Staff> {
    const response = await fetch(`${API_BASE_URL}/v1/staff`, {
      method: "POST",
      headers: await this.getAuthHeaders(),
      body: JSON.stringify(staff),
    })

    if (!response.ok) throw new Error("Failed to create staff member")
    return response.json()
  }

  static async updateStaff(id: string, staff: Partial<Staff>): Promise<Staff> {
    const response = await fetch(`${API_BASE_URL}/v1/staff/${id}`, {
      method: "PUT",
      headers: await this.getAuthHeaders(),
      body: JSON.stringify(staff),
    })

    if (!response.ok) throw new Error("Failed to update staff member")
    return response.json()
  }

  static async deleteStaff(id: string): Promise<void> {
    const response = await fetch(`${API_BASE_URL}/v1/staff/${id}`, {
      method: "DELETE",
      headers: await this.getAuthHeaders(),
    })

    if (!response.ok) throw new Error("Failed to delete staff member")
  }

  // Task Management
  static async getTasks(params?: { fieldId?: string; assignedStaffId?: string; status?: string }): Promise<Task[]> {
    const searchParams = new URLSearchParams()
    if (params?.fieldId) searchParams.set("fieldId", params.fieldId)
    if (params?.assignedStaffId) searchParams.set("assignedStaffId", params.assignedStaffId)
    if (params?.status) searchParams.set("status", params.status)

    const response = await fetch(`${API_BASE_URL}/v1/tasks?${searchParams}`, {
      headers: await this.getAuthHeaders(),
    })

    if (!response.ok) throw new Error("Failed to fetch tasks")
    const data = await response.json()
    return data.data || data.tasks || data || []
  }

  static async getTask(id: string): Promise<Task> {
    const response = await fetch(`${API_BASE_URL}/v1/tasks/${id}`, {
      headers: await this.getAuthHeaders(),
    })

    if (!response.ok) throw new Error("Failed to fetch task")
    return response.json()
  }

  static async createTask(task: CreateTaskRequest): Promise<Task> {
    const response = await fetch(`${API_BASE_URL}/v1/tasks`, {
      method: "POST",
      headers: await this.getAuthHeaders(),
      body: JSON.stringify(task),
    })

    if (!response.ok) throw new Error("Failed to create task")
    return response.json()
  }

  static async updateTask(id: string, task: Partial<Task>): Promise<Task> {
    const response = await fetch(`${API_BASE_URL}/v1/tasks/${id}`, {
      method: "PUT",
      headers: await this.getAuthHeaders(),
      body: JSON.stringify(task),
    })

    if (!response.ok) throw new Error("Failed to update task")
    return response.json()
  }

  static async deleteTask(id: string): Promise<void> {
    const response = await fetch(`${API_BASE_URL}/v1/tasks/${id}`, {
      method: "DELETE",
      headers: await this.getAuthHeaders(),
    })

    if (!response.ok) throw new Error("Failed to delete task")
  }

  static async assignTask(taskId: string, staffIds: string[], notes?: string): Promise<void> {
    const payload = { staffIds, notes }
    console.log('Assigning task:', { taskId, payload })
    
    const response = await fetch(`${API_BASE_URL}/v1/tasks/${taskId}/assign`, {
      method: "POST",
      headers: await this.getAuthHeaders(),
      body: JSON.stringify(payload),
    })

    if (!response.ok) {
      const errorText = await response.text()
      console.error('Task assignment failed:', {
        status: response.status,
        statusText: response.statusText,
        body: errorText
      })
      throw new Error(`Failed to assign task: ${response.status} ${response.statusText}`)
    }
  }

  static async removeTaskAssignment(assignmentId: string): Promise<void> {
    const response = await fetch(`${API_BASE_URL}/v1/tasks/assignments/${assignmentId}`, {
      method: "DELETE",
      headers: await this.getAuthHeaders(),
    })

    if (!response.ok) throw new Error("Failed to remove task assignment")
  }

  static async getTaskAssignments(taskId: string): Promise<TaskAssignment[]> {
    const response = await fetch(`${API_BASE_URL}/v1/tasks/${taskId}/assignments`, {
      headers: await this.getAuthHeaders(),
    })

    if (!response.ok) throw new Error("Failed to fetch task assignments")
    const data = await response.json()
    return data.data || data.assignments || data || []
  }

  static async getStaffTasks(staffId: string): Promise<Task[]> {
    const response = await fetch(`${API_BASE_URL}/v1/staff/${staffId}/tasks`, {
      headers: await this.getAuthHeaders(),
    })

    if (!response.ok) throw new Error("Failed to fetch staff tasks")
    const data = await response.json()
    return data.data || data.tasks || data || []
  }

  static async completeTask(taskId: string, actualHours?: number, notes?: string): Promise<Task> {
    const response = await fetch(`${API_BASE_URL}/v1/tasks/${taskId}/complete`, {
      method: "POST",
      headers: await this.getAuthHeaders(),
      body: JSON.stringify({ actualHours, notes }),
    })

    if (!response.ok) throw new Error("Failed to complete task")
    return response.json()
  }

  // Shift Management
  static async getShifts(params?: { staffId?: string; date?: string }): Promise<Shift[]> {
    const searchParams = new URLSearchParams()
    if (params?.staffId) searchParams.set("staffId", params.staffId)
    if (params?.date) searchParams.set("date", params.date)

    const response = await fetch(`${API_BASE_URL}/v1/shifts?${searchParams}`, {
      headers: await this.getAuthHeaders(),
    })

    if (!response.ok) throw new Error("Failed to fetch shifts")
    const data = await response.json()
    return data.data || data.shifts || data || []
  }

  static async createShift(shift: Omit<Shift, "id" | "createdAt">): Promise<Shift> {
    const response = await fetch(`${API_BASE_URL}/v1/shifts`, {
      method: "POST",
      headers: await this.getAuthHeaders(),
      body: JSON.stringify(shift),
    })

    if (!response.ok) throw new Error("Failed to create shift")
    return response.json()
  }

  static async updateShift(id: string, shift: Partial<Shift>): Promise<Shift> {
    const response = await fetch(`${API_BASE_URL}/v1/shifts/${id}`, {
      method: "PUT",
      headers: await this.getAuthHeaders(),
      body: JSON.stringify(shift),
    })

    if (!response.ok) throw new Error("Failed to update shift")
    return response.json()
  }

  static async deleteShift(id: string): Promise<void> {
    const response = await fetch(`${API_BASE_URL}/v1/shifts/${id}`, {
      method: "DELETE",
      headers: await this.getAuthHeaders(),
    })

    if (!response.ok) throw new Error("Failed to delete shift")
  }

  // Timesheet Management
  static async getTimesheets(params?: { staffId?: string; date?: string }): Promise<Timesheet[]> {
    const searchParams = new URLSearchParams()
    if (params?.staffId) searchParams.set("staffId", params.staffId)
    if (params?.date) searchParams.set("date", params.date)

    const response = await fetch(`${API_BASE_URL}/v1/timesheets?${searchParams}`, {
      headers: await this.getAuthHeaders(),
    })

    if (!response.ok) throw new Error("Failed to fetch timesheets")
    const data = await response.json()
    return data.data || data.timesheets || data || []
  }

  static async createTimesheet(timesheet: Omit<Timesheet, "id" | "createdAt">): Promise<Timesheet> {
    const response = await fetch(`${API_BASE_URL}/v1/timesheets`, {
      method: "POST",
      headers: await this.getAuthHeaders(),
      body: JSON.stringify(timesheet),
    })

    if (!response.ok) throw new Error("Failed to create timesheet")
    return response.json()
  }

  static async updateTimesheet(id: string, timesheet: Partial<Timesheet>): Promise<Timesheet> {
    const response = await fetch(`${API_BASE_URL}/v1/timesheets/${id}`, {
      method: "PUT",
      headers: await this.getAuthHeaders(),
      body: JSON.stringify(timesheet),
    })

    if (!response.ok) throw new Error("Failed to update timesheet")
    return response.json()
  }

  static async deleteTimesheet(id: string): Promise<void> {
    const response = await fetch(`${API_BASE_URL}/v1/timesheets/${id}`, {
      method: "DELETE",
      headers: await this.getAuthHeaders(),
    })

    if (!response.ok) throw new Error("Failed to delete timesheet")
  }
}

export type { Staff, StaffDisplay, CreateStaffRequest, Task, TaskDisplay, CreateTaskRequest, TaskAssignment, Shift, Timesheet }
