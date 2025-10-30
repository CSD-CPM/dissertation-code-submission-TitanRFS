interface Field {
  id: string
  name: string
  geom: {
    type: "Polygon"
    coordinates: number[][][]
  }
  areaHa: string
  soilType?: string
  tenantId: string
  createdAt: string
  updatedAt: string
  metadata?: Record<string, any>
}

interface Crop {
  id: string
  name: string
  category: string
  description?: string
  growingSeasonDays: number
  createdAt: string
}

interface CropVariety {
  id: string
  cropId: string
  name: string
  description?: string
  characteristics: string[]
  yieldPotential: number
  createdAt: string
}

interface CropSchedule {
  id: string
  fieldId: string
  cropId: string
  varietyId?: string
  season: string
  plantingDate: string
  expectedHarvestDate: string
  status: "planned" | "active" | "completed" | "cancelled"
  notes?: string
  createdAt: string
}

interface CreateCropScheduleRequest {
  fieldId: string
  cropId: string
  varietyId?: string
  season: string
  plantingDate: string
  expectedHarvestDate: string
  notes?: string
}

interface CreateFieldOperationRequest {
  scheduleId: string
  type: "PLANTING" | "IRRIGATION" | "FERTILIZATION" | "PESTICIDE" | "HARVEST" | "OTHER"
  date: string
  notes?: string
  cost?: number
  duration?: number
  weather?: string
  metadata?: Record<string, any>
}

interface FieldOperation {
  id: string
  scheduleId: string
  type: "PLANTING" | "IRRIGATION" | "FERTILIZATION" | "PESTICIDE" | "HARVEST" | "OTHER"
  date: string
  notes?: string
  cost?: number
  duration?: number
  weather?: string
  metadata?: Record<string, any>
  createdAt: string
  updatedAt: string
  tenantId: string
}

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000"

export class FieldsAPI {
  private static async getAuthHeaders() {
    const token = localStorage.getItem("accessToken")
    return {
      "Content-Type": "application/json",
      ...(token && { Authorization: `Bearer ${token}` }),
    }
  }

  // Field Management
  static async getFields(params?: { page?: number; limit?: number }): Promise<{ fields: Field[]; total: number }> {
    const searchParams = new URLSearchParams()
    if (params?.page) searchParams.set("page", params.page.toString())
    if (params?.limit) searchParams.set("limit", params.limit.toString())

    const response = await fetch(`${API_BASE_URL}/v1/fields?${searchParams}`, {
      headers: await this.getAuthHeaders(),
    })

    if (!response.ok) throw new Error("Failed to fetch fields")
    const data = await response.json()
    
    // Transform the API response to match the expected format
    return {
      fields: data.data || [],
      total: data.total || 0
    }
  }

  static async getField(id: string): Promise<Field> {
    const response = await fetch(`${API_BASE_URL}/v1/fields/${id}`, {
      headers: await this.getAuthHeaders(),
    })

    if (!response.ok) throw new Error("Failed to fetch field")
    return response.json()
  }

  static async createField(field: {
    name: string
    geometry: {
      type: "Polygon"
      coordinates: number[][][]
    }
    soilType?: string
    metadata?: Record<string, any>
  }): Promise<Field> {
    const response = await fetch(`${API_BASE_URL}/v1/fields`, {
      method: "POST",
      headers: await this.getAuthHeaders(),
      body: JSON.stringify(field),
    })

    if (!response.ok) throw new Error("Failed to create field")
    return response.json()
  }

  static async updateField(id: string, field: Partial<Field>): Promise<Field> {
    const response = await fetch(`${API_BASE_URL}/v1/fields/${id}`, {
      method: "PATCH",
      headers: await this.getAuthHeaders(),
      body: JSON.stringify(field),
    })

    if (!response.ok) throw new Error("Failed to update field")
    return response.json()
  }

  static async deleteField(id: string): Promise<void> {
    const response = await fetch(`${API_BASE_URL}/v1/fields/${id}`, {
      method: "DELETE",
      headers: await this.getAuthHeaders(),
    })

    if (!response.ok) throw new Error("Failed to delete field")
  }

  // Crop Management
  static async getCrops(): Promise<Crop[]> {
    const response = await fetch(`${API_BASE_URL}/v1/crops`, {
      headers: await this.getAuthHeaders(),
    })

    if (!response.ok) throw new Error("Failed to fetch crops")
    const data = await response.json()
    return data.data || data.crops || data
  }

  static async getCropVarieties(cropId: string): Promise<CropVariety[]> {
    const response = await fetch(`${API_BASE_URL}/v1/varieties/crop/${cropId}`, {
      headers: await this.getAuthHeaders(),
    })

    if (!response.ok) throw new Error("Failed to fetch crop varieties")
    return response.json()
  }

  // Crop Scheduling
  static async getCropSchedules(fieldId?: string): Promise<CropSchedule[]> {
    const url = fieldId ? `${API_BASE_URL}/v1/crop-schedules/field/${fieldId}` : `${API_BASE_URL}/v1/crop-schedules`

    const response = await fetch(url, {
      headers: await this.getAuthHeaders(),
    })

    if (!response.ok) throw new Error("Failed to fetch crop schedules")
    return response.json()
  }

  static async createCropSchedule(schedule: CreateCropScheduleRequest): Promise<CropSchedule> {
    const response = await fetch(`${API_BASE_URL}/v1/crop-schedules`, {
      method: "POST",
      headers: await this.getAuthHeaders(),
      body: JSON.stringify(schedule),
    })

    if (!response.ok) throw new Error("Failed to create crop schedule")
    return response.json()
  }

  static async updateCropSchedule(id: string, schedule: Partial<CreateCropScheduleRequest>): Promise<CropSchedule> {
    const response = await fetch(`${API_BASE_URL}/v1/crop-schedules/${id}`, {
      method: "PATCH",
      headers: await this.getAuthHeaders(),
      body: JSON.stringify(schedule),
    })

    if (!response.ok) throw new Error("Failed to update crop schedule")
    return response.json()
  }

  static async deleteCropSchedule(id: string): Promise<void> {
    const response = await fetch(`${API_BASE_URL}/v1/crop-schedules/${id}`, {
      method: "DELETE",
      headers: await this.getAuthHeaders(),
    })

    if (!response.ok) throw new Error("Failed to delete crop schedule")
  }

  // Field Operations
  static async getFieldOperations(scheduleId?: string): Promise<FieldOperation[]> {
    const url = scheduleId ? `${API_BASE_URL}/v1/operations/schedule/${scheduleId}` : `${API_BASE_URL}/v1/operations`

    const response = await fetch(url, {
      headers: await this.getAuthHeaders(),
    })

    if (!response.ok) throw new Error("Failed to fetch field operations")
    const data = await response.json()
    return data.data || data.operations || data || []
  }

  static async createFieldOperation(operation: CreateFieldOperationRequest): Promise<FieldOperation> {
    const response = await fetch(`${API_BASE_URL}/v1/operations`, {
      method: "POST",
      headers: await this.getAuthHeaders(),
      body: JSON.stringify(operation),
    })

    if (!response.ok) throw new Error("Failed to create field operation")
    return response.json()
  }

  static async updateFieldOperation(id: string, operation: Partial<FieldOperation>): Promise<FieldOperation> {
    const response = await fetch(`${API_BASE_URL}/v1/operations/${id}`, {
      method: "PATCH",
      headers: await this.getAuthHeaders(),
      body: JSON.stringify(operation),
    })

    if (!response.ok) throw new Error("Failed to update field operation")
    return response.json()
  }

  // Bulk associate all fields with weather tracking
  static async bulkAssociateFieldsWithWeather(): Promise<{ success: boolean; message: string; associatedCount: number }> {
    const response = await fetch(`${API_BASE_URL}/v1/fields/associate-weather/bulk`, {
      method: "POST",
      headers: await this.getAuthHeaders(),
    })

    if (!response.ok) {
      const error = await response.text()
      throw new Error(`Failed to associate fields with weather: ${error}`)
    }
    return response.json()
  }
}

export type { Field, Crop, CropVariety, CropSchedule, FieldOperation, CreateCropScheduleRequest, CreateFieldOperationRequest }
