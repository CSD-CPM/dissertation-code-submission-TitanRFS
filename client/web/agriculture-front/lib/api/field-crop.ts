import axiosClient from "@/lib/axios-client"
import { type AxiosResponse } from "@/lib/axios-client"
import { 
  Field, 
  FieldSchema, 
  Crop, 
  CropSchema, 
  CropSchedule, 
  CropScheduleSchema,
  CreateFieldRequest,
  UpdateFieldRequest,
  ApiResponse,
  PaginatedResponse,
  PaginationQuery,
  PaginatedResponseSchema
} from "./schemas"

class FieldCropApiService {
  // Fields API
  async getFields(params?: PaginationQuery): Promise<PaginatedResponse<Field>> {
    const response: AxiosResponse<PaginatedResponse<Field>> = await axiosClient.get("/v1/fields", {
      params
    })
    
    // Validate response with Zod
    const validatedResponse = PaginatedResponseSchema(FieldSchema).parse(response.data)
    return validatedResponse
  }

  async getField(id: string): Promise<Field> {
    const response: AxiosResponse<Field> = await axiosClient.get(`/v1/fields/${id}`)
    
    // Validate response with Zod
    const validatedField = FieldSchema.parse(response.data)
    return validatedField
  }

  async createField(data: CreateFieldRequest): Promise<Field> {
    const response: AxiosResponse<Field> = await axiosClient.post("/v1/fields", data)
    
    // Validate response with Zod
    const validatedField = FieldSchema.parse(response.data)
    return validatedField
  }

  async updateField(id: string, data: UpdateFieldRequest): Promise<Field> {
    const response: AxiosResponse<Field> = await axiosClient.patch(`/v1/fields/${id}`, data)
    
    // Validate response with Zod
    const validatedField = FieldSchema.parse(response.data)
    return validatedField
  }

  async deleteField(id: string): Promise<void> {
    await axiosClient.delete(`/v1/fields/${id}`)
  }

  // Crops API
  async getCrops(params?: PaginationQuery): Promise<PaginatedResponse<Crop>> {
    const response: AxiosResponse<PaginatedResponse<Crop>> = await axiosClient.get("/v1/crops", {
      params
    })
    
    const validatedResponse = PaginatedResponseSchema(CropSchema).parse(response.data)
    return validatedResponse
  }

  async getCrop(id: string): Promise<Crop> {
    const response: AxiosResponse<Crop> = await axiosClient.get(`/v1/crops/${id}`)
    
    const validatedCrop = CropSchema.parse(response.data)
    return validatedCrop
  }

  async createCrop(data: { name: string; description?: string; category?: string }): Promise<Crop> {
    const response: AxiosResponse<Crop> = await axiosClient.post("/v1/crops", data)
    
    const validatedCrop = CropSchema.parse(response.data)
    return validatedCrop
  }

  async updateCrop(id: string, data: { name?: string; description?: string; category?: string }): Promise<Crop> {
    const response: AxiosResponse<Crop> = await axiosClient.patch(`/v1/crops/${id}`, data)
    
    const validatedCrop = CropSchema.parse(response.data)
    return validatedCrop
  }

  async deleteCrop(id: string): Promise<void> {
    await axiosClient.delete(`/v1/crops/${id}`)
  }

  // Crop Schedules API
  async getCropSchedules(params?: PaginationQuery): Promise<PaginatedResponse<CropSchedule>> {
    const response: AxiosResponse<PaginatedResponse<CropSchedule>> = await axiosClient.get("/v1/crop-schedules", {
      params
    })
    
    const validatedResponse = PaginatedResponseSchema(CropScheduleSchema).parse(response.data)
    return validatedResponse
  }

  async getCropSchedule(id: string): Promise<CropSchedule> {
    const response: AxiosResponse<CropSchedule> = await axiosClient.get(`/v1/crop-schedules/${id}`)
    
    const validatedSchedule = CropScheduleSchema.parse(response.data)
    return validatedSchedule
  }

  async createCropSchedule(data: {
    fieldId: string
    cropId: string
    varietyId?: string
    season: string
    plantingDate: string
    expectedHarvestDate: string
    notes?: string
  }): Promise<CropSchedule> {
    const response: AxiosResponse<CropSchedule> = await axiosClient.post("/v1/crop-schedules", data)
    
    const validatedSchedule = CropScheduleSchema.parse(response.data)
    return validatedSchedule
  }

  async updateCropSchedule(id: string, data: {
    fieldId?: string
    cropId?: string
    varietyId?: string
    season?: string
    plantingDate?: string
    expectedHarvestDate?: string
    actualHarvestDate?: string
    status?: 'PLANNED' | 'PLANTED' | 'GROWING' | 'HARVESTED' | 'CANCELLED'
    notes?: string
  }): Promise<CropSchedule> {
    const response: AxiosResponse<CropSchedule> = await axiosClient.patch(`/v1/crop-schedules/${id}`, data)
    
    const validatedSchedule = CropScheduleSchema.parse(response.data)
    return validatedSchedule
  }

  async deleteCropSchedule(id: string): Promise<void> {
    await axiosClient.delete(`/v1/crop-schedules/${id}`)
  }
}

export const fieldCropApi = new FieldCropApiService()
