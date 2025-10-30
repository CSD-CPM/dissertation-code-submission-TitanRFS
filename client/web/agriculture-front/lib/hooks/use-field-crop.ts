"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { fieldCropApi } from "@/lib/api/field-crop"
import type { Field, Crop, CropSchedule, CreateFieldRequest, UpdateFieldRequest, PaginationQuery } from "@/lib/api/schemas"

// Query keys
export const fieldCropKeys = {
  all: ["fieldCrop"] as const,
  fields: () => [...fieldCropKeys.all, "fields"] as const,
  field: (id: string) => [...fieldCropKeys.fields(), id] as const,
  crops: () => [...fieldCropKeys.all, "crops"] as const,
  crop: (id: string) => [...fieldCropKeys.crops(), id] as const,
  cropSchedules: () => [...fieldCropKeys.all, "cropSchedules"] as const,
  cropSchedule: (id: string) => [...fieldCropKeys.cropSchedules(), id] as const,
}

// Fields hooks
export function useFields(params?: PaginationQuery) {
  return useQuery({
    queryKey: [...fieldCropKeys.fields(), params],
    queryFn: () => fieldCropApi.getFields(params),
    staleTime: 5 * 60 * 1000, // 5 minutes
  })
}

export function useField(id: string) {
  return useQuery({
    queryKey: fieldCropKeys.field(id),
    queryFn: () => fieldCropApi.getField(id),
    enabled: !!id,
    staleTime: 5 * 60 * 1000,
  })
}

export function useCreateField() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: CreateFieldRequest) => fieldCropApi.createField(data),
    onSuccess: (newField) => {
      // Invalidate fields list
      queryClient.invalidateQueries({ queryKey: fieldCropKeys.fields() })
      // Set the new field in cache
      queryClient.setQueryData(fieldCropKeys.field(newField.id), newField)
    },
    onError: (error) => {
      console.error("Failed to create field:", error)
    },
  })
}

export function useUpdateField() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateFieldRequest }) => 
      fieldCropApi.updateField(id, data),
    onSuccess: (updatedField, { id }) => {
      // Update the field in cache
      queryClient.setQueryData(fieldCropKeys.field(id), updatedField)
      // Invalidate fields list
      queryClient.invalidateQueries({ queryKey: fieldCropKeys.fields() })
    },
    onError: (error) => {
      console.error("Failed to update field:", error)
    },
  })
}

export function useDeleteField() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => fieldCropApi.deleteField(id),
    onSuccess: (_, id) => {
      // Remove field from cache
      queryClient.removeQueries({ queryKey: fieldCropKeys.field(id) })
      // Invalidate fields list
      queryClient.invalidateQueries({ queryKey: fieldCropKeys.fields() })
    },
    onError: (error) => {
      console.error("Failed to delete field:", error)
    },
  })
}

// Crops hooks
export function useCrops(params?: PaginationQuery) {
  return useQuery({
    queryKey: [...fieldCropKeys.crops(), params],
    queryFn: () => fieldCropApi.getCrops(params),
    staleTime: 5 * 60 * 1000,
  })
}

export function useCrop(id: string) {
  return useQuery({
    queryKey: fieldCropKeys.crop(id),
    queryFn: () => fieldCropApi.getCrop(id),
    enabled: !!id,
    staleTime: 5 * 60 * 1000,
  })
}

export function useCreateCrop() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: { name: string; description?: string; category?: string }) => 
      fieldCropApi.createCrop(data),
    onSuccess: (newCrop) => {
      queryClient.invalidateQueries({ queryKey: fieldCropKeys.crops() })
      queryClient.setQueryData(fieldCropKeys.crop(newCrop.id), newCrop)
    },
    onError: (error) => {
      console.error("Failed to create crop:", error)
    },
  })
}

export function useUpdateCrop() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, data }: { 
      id: string 
      data: { name?: string; description?: string; category?: string } 
    }) => fieldCropApi.updateCrop(id, data),
    onSuccess: (updatedCrop, { id }) => {
      queryClient.setQueryData(fieldCropKeys.crop(id), updatedCrop)
      queryClient.invalidateQueries({ queryKey: fieldCropKeys.crops() })
    },
    onError: (error) => {
      console.error("Failed to update crop:", error)
    },
  })
}

export function useDeleteCrop() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => fieldCropApi.deleteCrop(id),
    onSuccess: (_, id) => {
      queryClient.removeQueries({ queryKey: fieldCropKeys.crop(id) })
      queryClient.invalidateQueries({ queryKey: fieldCropKeys.crops() })
    },
    onError: (error) => {
      console.error("Failed to delete crop:", error)
    },
  })
}

// Crop schedules hooks
export function useCropSchedules(params?: PaginationQuery) {
  return useQuery({
    queryKey: [...fieldCropKeys.cropSchedules(), params],
    queryFn: () => fieldCropApi.getCropSchedules(params),
    staleTime: 5 * 60 * 1000,
  })
}

export function useCropSchedule(id: string) {
  return useQuery({
    queryKey: fieldCropKeys.cropSchedule(id),
    queryFn: () => fieldCropApi.getCropSchedule(id),
    enabled: !!id,
    staleTime: 5 * 60 * 1000,
  })
}

export function useCreateCropSchedule() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: {
      fieldId: string
      cropId: string
      varietyId?: string
      season: string
      plantingDate: string
      expectedHarvestDate: string
      notes?: string
    }) => fieldCropApi.createCropSchedule(data),
    onSuccess: (newSchedule) => {
      queryClient.invalidateQueries({ queryKey: fieldCropKeys.cropSchedules() })
      queryClient.setQueryData(fieldCropKeys.cropSchedule(newSchedule.id), newSchedule)
    },
    onError: (error) => {
      console.error("Failed to create crop schedule:", error)
    },
  })
}

export function useUpdateCropSchedule() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, data }: { 
      id: string 
      data: {
        fieldId?: string
        cropId?: string
        varietyId?: string
        season?: string
        plantingDate?: string
        expectedHarvestDate?: string
        actualHarvestDate?: string
        status?: 'PLANNED' | 'PLANTED' | 'GROWING' | 'HARVESTED' | 'CANCELLED'
        notes?: string
      }
    }) => fieldCropApi.updateCropSchedule(id, data),
    onSuccess: (updatedSchedule, { id }) => {
      queryClient.setQueryData(fieldCropKeys.cropSchedule(id), updatedSchedule)
      queryClient.invalidateQueries({ queryKey: fieldCropKeys.cropSchedules() })
    },
    onError: (error) => {
      console.error("Failed to update crop schedule:", error)
    },
  })
}

export function useDeleteCropSchedule() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => fieldCropApi.deleteCropSchedule(id),
    onSuccess: (_, id) => {
      queryClient.removeQueries({ queryKey: fieldCropKeys.cropSchedule(id) })
      queryClient.invalidateQueries({ queryKey: fieldCropKeys.cropSchedules() })
    },
    onError: (error) => {
      console.error("Failed to delete crop schedule:", error)
    },
  })
}
