"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { authFetch } from "@/lib/api/auth"

export interface Field {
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

export interface Crop {
  id: string
  name: string
  category: string
  description?: string
  growingSeasonDays: number
  createdAt: string
}

export interface CropVariety {
  id: string
  cropId: string
  name: string
  description?: string
  characteristics: string[]
  yieldPotential: number
  createdAt: string
}

export interface CropSchedule {
  id: string
  fieldId: string
  cropId: string
  varietyId?: string
  plantingDate: string
  expectedHarvestDate: string
  status: "planned" | "active" | "completed" | "cancelled"
  notes?: string
  createdAt: string
}

export interface FieldOperation {
  id: string
  scheduleId: string
  type: "planting" | "irrigation" | "fertilizing" | "harvesting" | "maintenance"
  description: string
  scheduledDate: string
  completedDate?: string
  status: "scheduled" | "in-progress" | "completed" | "cancelled"
  assignedStaffId?: string
  notes?: string
  createdAt: string
}

export const fieldsKeys = {
  all: ["fields"] as const,
  lists: () => [...fieldsKeys.all, "list"] as const,
  list: (params?: { page?: number; limit?: number }) => [...fieldsKeys.lists(), params] as const,
  details: () => [...fieldsKeys.all, "detail"] as const,
  detail: (id: string) => [...fieldsKeys.details(), id] as const,
  crops: () => [...fieldsKeys.all, "crops"] as const,
  varieties: (cropId: string) => [...fieldsKeys.all, "varieties", cropId] as const,
  schedules: (fieldId?: string) => [...fieldsKeys.all, "schedules", fieldId] as const,
  operations: (scheduleId?: string) => [...fieldsKeys.all, "operations", scheduleId] as const,
}

const fieldsApi = {
  getFields: async (params?: { page?: number; limit?: number }): Promise<{ fields: Field[]; total: number }> => {
    const searchParams = new URLSearchParams()
    if (params?.page) searchParams.set("page", params.page.toString())
    if (params?.limit) searchParams.set("limit", params.limit.toString())

    const response = await authFetch(`/v1/fields?${searchParams}`)
    if (!response.ok) throw new Error("Failed to fetch fields")
    const data = await response.json()
    
    // Transform the API response to match the expected format
    return {
      fields: data.data || [],
      total: data.total || 0
    }
  },

  getField: async (id: string): Promise<Field> => {
    const response = await authFetch(`/v1/fields/${id}`)
    if (!response.ok) throw new Error("Failed to fetch field")
    return response.json()
  },

  createField: async (field: {
    name: string
    geometry: {
      type: "Polygon"
      coordinates: number[][][]
    }
    soilType?: string
    metadata?: Record<string, any>
  }): Promise<Field> => {
    const response = await authFetch(`/v1/fields`, {
      method: "POST",
      body: JSON.stringify(field),
    })
    if (!response.ok) throw new Error("Failed to create field")
    return response.json()
  },

  updateField: async (id: string, field: Partial<Field>): Promise<Field> => {
    const response = await authFetch(`/v1/fields/${id}`, {
      method: "PATCH",
      body: JSON.stringify(field),
    })
    if (!response.ok) throw new Error("Failed to update field")
    return response.json()
  },

  deleteField: async (id: string): Promise<void> => {
    const response = await authFetch(`/v1/fields/${id}`, {
      method: "DELETE",
    })
    if (!response.ok) throw new Error("Failed to delete field")
  },

  getCrops: async (): Promise<Crop[]> => {
    const response = await authFetch(`/v1/crops`)
    if (!response.ok) throw new Error("Failed to fetch crops")
    const data = await response.json()
    return data.data || data.crops || data
  },

  getCropVarieties: async (cropId: string): Promise<CropVariety[]> => {
    const response = await authFetch(`/v1/varieties/crop/${cropId}`)
    if (!response.ok) throw new Error("Failed to fetch crop varieties")
    return response.json()
  },

  getCropSchedules: async (fieldId?: string): Promise<CropSchedule[]> => {
    const url = fieldId ? `/v1/crop-schedules/field/${fieldId}` : `/v1/crop-schedules`
    const response = await authFetch(url)
    if (!response.ok) throw new Error("Failed to fetch crop schedules")
    return response.json()
  },

  createCropSchedule: async (schedule: Omit<CropSchedule, "id" | "createdAt">): Promise<CropSchedule> => {
    const response = await authFetch(`/v1/crop-schedules`, {
      method: "POST",
      body: JSON.stringify(schedule),
    })
    if (!response.ok) throw new Error("Failed to create crop schedule")
    return response.json()
  },

  getFieldOperations: async (scheduleId?: string): Promise<FieldOperation[]> => {
    const url = scheduleId ? `/v1/operations/schedule/${scheduleId}` : `/v1/operations`
    const response = await authFetch(url)
    if (!response.ok) throw new Error("Failed to fetch field operations")
    return response.json()
  },

  createFieldOperation: async (operation: Omit<FieldOperation, "id" | "createdAt">): Promise<FieldOperation> => {
    const response = await authFetch(`/v1/operations`, {
      method: "POST",
      body: JSON.stringify(operation),
    })
    if (!response.ok) throw new Error("Failed to create field operation")
    return response.json()
  },

  updateFieldOperation: async (id: string, operation: Partial<FieldOperation>): Promise<FieldOperation> => {
    const response = await authFetch(`/v1/operations/${id}`, {
      method: "PATCH",
      body: JSON.stringify(operation),
    })
    if (!response.ok) throw new Error("Failed to update field operation")
    return response.json()
  },
}

export function useFields(params?: { page?: number; limit?: number }) {
  return useQuery({
    queryKey: fieldsKeys.list(params),
    queryFn: () => fieldsApi.getFields(params),
  })
}

export function useField(id: string) {
  return useQuery({
    queryKey: fieldsKeys.detail(id),
    queryFn: () => fieldsApi.getField(id),
    enabled: !!id,
  })
}

export function useCreateField() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: fieldsApi.createField,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: fieldsKeys.lists() })
    },
  })
}

export function useUpdateField() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, field }: { id: string; field: Partial<Field> }) => fieldsApi.updateField(id, field),
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: fieldsKeys.detail(id) })
      queryClient.invalidateQueries({ queryKey: fieldsKeys.lists() })
    },
  })
}

export function useDeleteField() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: fieldsApi.deleteField,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: fieldsKeys.lists() })
    },
  })
}

export function useCrops() {
  return useQuery({
    queryKey: fieldsKeys.crops(),
    queryFn: fieldsApi.getCrops,
  })
}

export function useCropVarieties(cropId: string) {
  return useQuery({
    queryKey: fieldsKeys.varieties(cropId),
    queryFn: () => fieldsApi.getCropVarieties(cropId),
    enabled: !!cropId,
  })
}

export function useCropSchedules(fieldId?: string) {
  return useQuery({
    queryKey: fieldsKeys.schedules(fieldId),
    queryFn: () => fieldsApi.getCropSchedules(fieldId),
  })
}

export function useCreateCropSchedule() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: fieldsApi.createCropSchedule,
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: fieldsKeys.schedules() })
      queryClient.invalidateQueries({ queryKey: fieldsKeys.schedules(variables.fieldId) })
    },
  })
}

export function useFieldOperations(scheduleId?: string) {
  return useQuery({
    queryKey: fieldsKeys.operations(scheduleId),
    queryFn: () => fieldsApi.getFieldOperations(scheduleId),
  })
}

export function useCreateFieldOperation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: fieldsApi.createFieldOperation,
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: fieldsKeys.operations() })
      queryClient.invalidateQueries({ queryKey: fieldsKeys.operations(variables.scheduleId) })
    },
  })
}

export function useUpdateFieldOperation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, operation }: { id: string; operation: Partial<FieldOperation> }) =>
      fieldsApi.updateFieldOperation(id, operation),
    onSuccess: (_, { operation }) => {
      queryClient.invalidateQueries({ queryKey: fieldsKeys.operations() })
      if (operation.scheduleId) {
        queryClient.invalidateQueries({ queryKey: fieldsKeys.operations(operation.scheduleId) })
      }
    },
  })
}
