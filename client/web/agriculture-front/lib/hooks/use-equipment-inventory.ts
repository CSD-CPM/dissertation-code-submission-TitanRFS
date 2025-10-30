"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { equipmentInventoryApi } from "@/lib/api/equipment-inventory"
import type { Equipment, PaginationQuery } from "@/lib/api/schemas"

// Query keys
export const equipmentInventoryKeys = {
  all: ["equipmentInventory"] as const,
  equipment: () => [...equipmentInventoryKeys.all, "equipment"] as const,
  equipmentItem: (id: string) => [...equipmentInventoryKeys.equipment(), id] as const,
  equipmentTypes: () => [...equipmentInventoryKeys.all, "types"] as const,
  equipmentStats: () => [...equipmentInventoryKeys.all, "stats"] as const,
  maintenance: (equipmentId: string) => [...equipmentInventoryKeys.all, "maintenance", equipmentId] as const,
  maintenanceSchedule: () => [...equipmentInventoryKeys.all, "maintenanceSchedule"] as const,
  inventory: () => [...equipmentInventoryKeys.all, "inventory"] as const,
  inventoryItem: (id: string) => [...equipmentInventoryKeys.inventory(), id] as const,
  lowStock: () => [...equipmentInventoryKeys.all, "lowStock"] as const,
  inventoryValue: () => [...equipmentInventoryKeys.all, "inventoryValue"] as const,
}

// Equipment hooks
export function useEquipment(params?: PaginationQuery & {
  type?: string
  status?: 'ACTIVE' | 'MAINTENANCE' | 'REPAIR' | 'RETIRED'
  location?: string
}) {
  return useQuery({
    queryKey: [...equipmentInventoryKeys.equipment(), params],
    queryFn: () => equipmentInventoryApi.getEquipment(params),
    staleTime: 5 * 60 * 1000,
  })
}

export function useEquipmentItem(id: string) {
  return useQuery({
    queryKey: equipmentInventoryKeys.equipmentItem(id),
    queryFn: () => equipmentInventoryApi.getEquipmentItem(id),
    enabled: !!id,
    staleTime: 5 * 60 * 1000,
  })
}

export function useCreateEquipment() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: {
      name: string
      type: string
      brand?: string
      model?: string
      serialNumber?: string
      purchaseDate?: string
      purchasePrice?: number
      status?: 'ACTIVE' | 'MAINTENANCE' | 'REPAIR' | 'RETIRED'
      location?: string
    }) => equipmentInventoryApi.createEquipment(data),
    onSuccess: (newEquipment) => {
      queryClient.invalidateQueries({ queryKey: equipmentInventoryKeys.equipment() })
      queryClient.setQueryData(equipmentInventoryKeys.equipmentItem(newEquipment.id), newEquipment)
      queryClient.invalidateQueries({ queryKey: equipmentInventoryKeys.equipmentStats() })
    },
    onError: (error) => {
      console.error("Failed to create equipment:", error)
    },
  })
}

export function useUpdateEquipment() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, data }: {
      id: string
      data: {
        name?: string
        type?: string
        brand?: string
        model?: string
        serialNumber?: string
        purchaseDate?: string
        purchasePrice?: number
        status?: 'ACTIVE' | 'MAINTENANCE' | 'REPAIR' | 'RETIRED'
        location?: string
      }
    }) => equipmentInventoryApi.updateEquipment(id, data),
    onSuccess: (updatedEquipment, { id }) => {
      queryClient.setQueryData(equipmentInventoryKeys.equipmentItem(id), updatedEquipment)
      queryClient.invalidateQueries({ queryKey: equipmentInventoryKeys.equipment() })
      queryClient.invalidateQueries({ queryKey: equipmentInventoryKeys.equipmentStats() })
    },
    onError: (error) => {
      console.error("Failed to update equipment:", error)
    },
  })
}

export function useDeleteEquipment() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => equipmentInventoryApi.deleteEquipment(id),
    onSuccess: (_, id) => {
      queryClient.removeQueries({ queryKey: equipmentInventoryKeys.equipmentItem(id) })
      queryClient.invalidateQueries({ queryKey: equipmentInventoryKeys.equipment() })
      queryClient.invalidateQueries({ queryKey: equipmentInventoryKeys.equipmentStats() })
      queryClient.removeQueries({ queryKey: equipmentInventoryKeys.maintenance(id) })
    },
    onError: (error) => {
      console.error("Failed to delete equipment:", error)
    },
  })
}

// Equipment maintenance hooks
export function useMaintenanceRecords(equipmentId: string, params?: PaginationQuery) {
  return useQuery({
    queryKey: [...equipmentInventoryKeys.maintenance(equipmentId), params],
    queryFn: () => equipmentInventoryApi.getMaintenanceRecords(equipmentId, params),
    enabled: !!equipmentId,
    staleTime: 5 * 60 * 1000,
  })
}

export function useCreateMaintenanceRecord() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ equipmentId, data }: {
      equipmentId: string
      data: {
        type: 'ROUTINE' | 'REPAIR' | 'INSPECTION' | 'REPLACEMENT'
        description: string
        date: string
        cost: number
        performedBy: string
        nextMaintenanceDate?: string
        parts?: Array<{
          name: string
          quantity: number
          cost: number
        }>
      }
    }) => equipmentInventoryApi.createMaintenanceRecord(equipmentId, data),
    onSuccess: (_, { equipmentId }) => {
      queryClient.invalidateQueries({ queryKey: equipmentInventoryKeys.maintenance(equipmentId) })
      queryClient.invalidateQueries({ queryKey: equipmentInventoryKeys.maintenanceSchedule() })
    },
    onError: (error) => {
      console.error("Failed to create maintenance record:", error)
    },
  })
}

// Equipment types and stats
export function useEquipmentTypes() {
  return useQuery({
    queryKey: equipmentInventoryKeys.equipmentTypes(),
    queryFn: () => equipmentInventoryApi.getEquipmentTypes(),
    staleTime: 60 * 60 * 1000, // 1 hour - types don't change often
  })
}

export function useEquipmentStats() {
  return useQuery({
    queryKey: equipmentInventoryKeys.equipmentStats(),
    queryFn: () => equipmentInventoryApi.getEquipmentStats(),
    staleTime: 10 * 60 * 1000,
  })
}

export function useMaintenanceSchedule() {
  return useQuery({
    queryKey: equipmentInventoryKeys.maintenanceSchedule(),
    queryFn: () => equipmentInventoryApi.getMaintenanceSchedule(),
    staleTime: 5 * 60 * 1000,
  })
}

// Inventory hooks
export function useInventoryItems(params?: PaginationQuery & {
  category?: string
  lowStock?: boolean
  location?: string
}) {
  return useQuery({
    queryKey: [...equipmentInventoryKeys.inventory(), params],
    queryFn: () => equipmentInventoryApi.getInventoryItems(params),
    staleTime: 5 * 60 * 1000,
  })
}

export function useInventoryItem(id: string) {
  return useQuery({
    queryKey: equipmentInventoryKeys.inventoryItem(id),
    queryFn: () => equipmentInventoryApi.getInventoryItem(id),
    enabled: !!id,
    staleTime: 5 * 60 * 1000,
  })
}

export function useCreateInventoryItem() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: {
      name: string
      category: string
      description?: string
      unit: string
      currentStock: number
      minimumStock: number
      maximumStock: number
      unitCost: number
      location?: string
      supplier?: string
    }) => equipmentInventoryApi.createInventoryItem(data),
    onSuccess: (newItem) => {
      queryClient.invalidateQueries({ queryKey: equipmentInventoryKeys.inventory() })
      queryClient.setQueryData(equipmentInventoryKeys.inventoryItem(newItem.id), newItem)
      queryClient.invalidateQueries({ queryKey: equipmentInventoryKeys.inventoryValue() })
    },
    onError: (error) => {
      console.error("Failed to create inventory item:", error)
    },
  })
}

export function useUpdateInventoryItem() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, data }: {
      id: string
      data: {
        name?: string
        category?: string
        description?: string
        unit?: string
        currentStock?: number
        minimumStock?: number
        maximumStock?: number
        unitCost?: number
        location?: string
        supplier?: string
      }
    }) => equipmentInventoryApi.updateInventoryItem(id, data),
    onSuccess: (updatedItem, { id }) => {
      queryClient.setQueryData(equipmentInventoryKeys.inventoryItem(id), updatedItem)
      queryClient.invalidateQueries({ queryKey: equipmentInventoryKeys.inventory() })
      queryClient.invalidateQueries({ queryKey: equipmentInventoryKeys.inventoryValue() })
    },
    onError: (error) => {
      console.error("Failed to update inventory item:", error)
    },
  })
}

export function useDeleteInventoryItem() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => equipmentInventoryApi.deleteInventoryItem(id),
    onSuccess: (_, id) => {
      queryClient.removeQueries({ queryKey: equipmentInventoryKeys.inventoryItem(id) })
      queryClient.invalidateQueries({ queryKey: equipmentInventoryKeys.inventory() })
      queryClient.invalidateQueries({ queryKey: equipmentInventoryKeys.inventoryValue() })
      queryClient.invalidateQueries({ queryKey: equipmentInventoryKeys.lowStock() })
    },
    onError: (error) => {
      console.error("Failed to delete inventory item:", error)
    },
  })
}

// Stock management hooks
export function useAddStock() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ inventoryItemId, data }: {
      inventoryItemId: string
      data: {
        quantity: number
        unitCost: number
        reference?: string
        notes?: string
      }
    }) => equipmentInventoryApi.addStock(inventoryItemId, data),
    onSuccess: (_, { inventoryItemId }) => {
      queryClient.invalidateQueries({ queryKey: equipmentInventoryKeys.inventoryItem(inventoryItemId) })
      queryClient.invalidateQueries({ queryKey: equipmentInventoryKeys.inventory() })
      queryClient.invalidateQueries({ queryKey: equipmentInventoryKeys.inventoryValue() })
      queryClient.invalidateQueries({ queryKey: equipmentInventoryKeys.lowStock() })
    },
    onError: (error) => {
      console.error("Failed to add stock:", error)
    },
  })
}

export function useRemoveStock() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ inventoryItemId, data }: {
      inventoryItemId: string
      data: {
        quantity: number
        reference?: string
        notes?: string
      }
    }) => equipmentInventoryApi.removeStock(inventoryItemId, data),
    onSuccess: (_, { inventoryItemId }) => {
      queryClient.invalidateQueries({ queryKey: equipmentInventoryKeys.inventoryItem(inventoryItemId) })
      queryClient.invalidateQueries({ queryKey: equipmentInventoryKeys.inventory() })
      queryClient.invalidateQueries({ queryKey: equipmentInventoryKeys.inventoryValue() })
      queryClient.invalidateQueries({ queryKey: equipmentInventoryKeys.lowStock() })
    },
    onError: (error) => {
      console.error("Failed to remove stock:", error)
    },
  })
}

// Inventory analytics hooks
export function useLowStockItems() {
  return useQuery({
    queryKey: equipmentInventoryKeys.lowStock(),
    queryFn: () => equipmentInventoryApi.getLowStockItems(),
    staleTime: 5 * 60 * 1000,
    refetchInterval: 15 * 60 * 1000, // Check every 15 minutes for low stock alerts
  })
}

export function useInventoryValue() {
  return useQuery({
    queryKey: equipmentInventoryKeys.inventoryValue(),
    queryFn: () => equipmentInventoryApi.getInventoryValue(),
    staleTime: 10 * 60 * 1000,
  })
}
