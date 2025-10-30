"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { authFetch } from "@/lib/api/auth"

export interface Equipment {
  id: string
  name: string
  type: "tractor" | "harvester" | "planter" | "sprayer" | "irrigation" | "tool" | "other"
  brand: string
  model: string
  serialNumber: string
  purchaseDate: string
  purchasePrice: number
  status: "operational" | "maintenance" | "repair" | "retired"
  location?: string
  operatingHours?: number
  fuelType?: string
  notes?: string
  createdAt: string
  updatedAt: string
}

export interface MaintenanceRecord {
  id: string
  equipmentId: string
  type: "preventive" | "corrective" | "emergency" | "inspection" | "calibration"
  title: string
  description: string
  scheduledDate: string
  completedDate?: string
  cost?: number
  performedBy?: string
  status: "scheduled" | "in_progress" | "completed" | "cancelled"
  notes?: string
  nextServiceDate?: string
  createdAt: string
}

export interface InventoryItem {
  id: string
  name: string
  category: "seeds" | "fertilizer" | "pesticide" | "fuel" | "parts" | "tools" | "supplies" | "other"
  description?: string
  unit: string
  currentStock: number
  minimumStock: number
  maximumStock?: number
  unitCost: number
  supplierId?: string
  location?: string
  expiryDate?: string
  createdAt: string
  updatedAt: string
}

export interface StockMovement {
  id: string
  itemId: string
  type: "in" | "out" | "adjustment"
  quantity: number
  reason: string
  reference?: string
  performedBy?: string
  date: string
  notes?: string
  createdAt: string
}

export interface Supplier {
  id: string
  name: string
  contactPerson?: string
  email?: string
  phone?: string
  address?: string
  category: "equipment" | "supplies" | "services" | "seeds" | "chemicals" | "other"
  status: "active" | "inactive"
  paymentTerms?: string
  notes?: string
  createdAt: string
  updatedAt: string
}

export const equipmentKeys = {
  all: ["equipment"] as const,
  lists: () => [...equipmentKeys.all, "list"] as const,
  list: (params?: { page?: number; limit?: number; type?: string; status?: string }) =>
    [...equipmentKeys.lists(), params] as const,
  details: () => [...equipmentKeys.all, "detail"] as const,
  detail: (id: string) => [...equipmentKeys.details(), id] as const,
  maintenance: () => [...equipmentKeys.all, "maintenance"] as const,
  maintenanceList: (equipmentId?: string) => [...equipmentKeys.maintenance(), equipmentId] as const,
  inventory: () => [...equipmentKeys.all, "inventory"] as const,
  inventoryList: (params?: { category?: string; lowStock?: boolean }) =>
    [...equipmentKeys.inventory(), params] as const,
  inventoryDetail: (id: string) => [...equipmentKeys.inventory(), id] as const,
  stockMovements: () => [...equipmentKeys.all, "stockMovements"] as const,
  stockMovementsList: (itemId?: string) => [...equipmentKeys.stockMovements(), itemId] as const,
  suppliers: () => [...equipmentKeys.all, "suppliers"] as const,
}

const equipmentApi = {
  getEquipment: async (params?: {
    page?: number
    limit?: number
    type?: string
    status?: string
  }): Promise<{ equipment: Equipment[]; total: number }> => {
    const searchParams = new URLSearchParams()
    if (params?.page) searchParams.set("page", params.page.toString())
    if (params?.limit) searchParams.set("limit", params.limit.toString())
    if (params?.type) searchParams.set("type", params.type)
    if (params?.status) searchParams.set("status", params.status)

    const response = await authFetch(`/v1/equipment?${searchParams}`)
    if (!response.ok) throw new Error("Failed to fetch equipment")
    return response.json()
  },

  getEquipmentItem: async (id: string): Promise<Equipment> => {
    const response = await authFetch(`/v1/equipment/${id}`)
    if (!response.ok) throw new Error("Failed to fetch equipment")
    return response.json()
  },

  createEquipment: async (equipment: Omit<Equipment, "id" | "createdAt" | "updatedAt">): Promise<Equipment> => {
    const response = await authFetch(`/v1/equipment`, {
      method: "POST",
      body: JSON.stringify(equipment),
    })
    if (!response.ok) throw new Error("Failed to create equipment")
    return response.json()
  },

  updateEquipment: async (id: string, equipment: Partial<Equipment>): Promise<Equipment> => {
    const response = await authFetch(`/v1/equipment/${id}`, {
      method: "PATCH",
      body: JSON.stringify(equipment),
    })
    if (!response.ok) throw new Error("Failed to update equipment")
    return response.json()
  },

  getMaintenanceRecords: async (equipmentId?: string): Promise<MaintenanceRecord[]> => {
    const url = equipmentId ? `/v1/maintenance/equipment/${equipmentId}` : `/v1/maintenance`
    const response = await authFetch(url)
    if (!response.ok) throw new Error("Failed to fetch maintenance records")
    return response.json()
  },

  createMaintenanceRecord: async (record: Omit<MaintenanceRecord, "id" | "createdAt">): Promise<MaintenanceRecord> => {
    const response = await authFetch(`/v1/maintenance`, {
      method: "POST",
      body: JSON.stringify(record),
    })
    if (!response.ok) throw new Error("Failed to create maintenance record")
    return response.json()
  },

  updateMaintenanceRecord: async (id: string, record: Partial<MaintenanceRecord>): Promise<MaintenanceRecord> => {
    const response = await authFetch(`/v1/maintenance/${id}`, {
      method: "PATCH",
      body: JSON.stringify(record),
    })
    if (!response.ok) throw new Error("Failed to update maintenance record")
    return response.json()
  },

  getInventory: async (params?: { category?: string; lowStock?: boolean }): Promise<InventoryItem[]> => {
    const searchParams = new URLSearchParams()
    if (params?.category) searchParams.set("category", params.category)
    if (params?.lowStock) searchParams.set("lowStock", "true")

    const response = await authFetch(`/v1/inventory?${searchParams}`)
    if (!response.ok) throw new Error("Failed to fetch inventory")
    return response.json()
  },

  getInventoryItem: async (id: string): Promise<InventoryItem> => {
    const response = await authFetch(`/v1/inventory/${id}`)
    if (!response.ok) throw new Error("Failed to fetch inventory item")
    return response.json()
  },

  createInventoryItem: async (item: Omit<InventoryItem, "id" | "createdAt" | "updatedAt">): Promise<InventoryItem> => {
    const response = await authFetch(`/v1/inventory`, {
      method: "POST",
      body: JSON.stringify(item),
    })
    if (!response.ok) throw new Error("Failed to create inventory item")
    return response.json()
  },

  updateInventoryItem: async (id: string, item: Partial<InventoryItem>): Promise<InventoryItem> => {
    const response = await authFetch(`/v1/inventory/${id}`, {
      method: "PATCH",
      body: JSON.stringify(item),
    })
    if (!response.ok) throw new Error("Failed to update inventory item")
    return response.json()
  },

  getStockMovements: async (itemId?: string): Promise<StockMovement[]> => {
    const url = itemId ? `/v1/stock-movements/item/${itemId}` : `/v1/stock-movements`
    const response = await authFetch(url)
    if (!response.ok) throw new Error("Failed to fetch stock movements")
    return response.json()
  },

  createStockMovement: async (movement: Omit<StockMovement, "id" | "createdAt">): Promise<StockMovement> => {
    const response = await authFetch(`/v1/stock-movements`, {
      method: "POST",
      body: JSON.stringify(movement),
    })
    if (!response.ok) throw new Error("Failed to create stock movement")
    return response.json()
  },

  getSuppliers: async (): Promise<Supplier[]> => {
    const response = await authFetch(`/v1/suppliers`)
    if (!response.ok) throw new Error("Failed to fetch suppliers")
    return response.json()
  },

  createSupplier: async (supplier: Omit<Supplier, "id" | "createdAt" | "updatedAt">): Promise<Supplier> => {
    const response = await authFetch(`/v1/suppliers`, {
      method: "POST",
      body: JSON.stringify(supplier),
    })
    if (!response.ok) throw new Error("Failed to create supplier")
    return response.json()
  },

  updateSupplier: async (id: string, supplier: Partial<Supplier>): Promise<Supplier> => {
    const response = await authFetch(`/v1/suppliers/${id}`, {
      method: "PATCH",
      body: JSON.stringify(supplier),
    })
    if (!response.ok) throw new Error("Failed to update supplier")
    return response.json()
  },
}

// Equipment hooks
export function useEquipment(params?: { page?: number; limit?: number; type?: string; status?: string }) {
  return useQuery({
    queryKey: equipmentKeys.list(params),
    queryFn: () => equipmentApi.getEquipment(params),
  })
}

export function useEquipmentItem(id: string) {
  return useQuery({
    queryKey: equipmentKeys.detail(id),
    queryFn: () => equipmentApi.getEquipmentItem(id),
    enabled: !!id,
  })
}

export function useCreateEquipment() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: equipmentApi.createEquipment,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: equipmentKeys.lists() })
    },
  })
}

export function useUpdateEquipment() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, equipment }: { id: string; equipment: Partial<Equipment> }) =>
      equipmentApi.updateEquipment(id, equipment),
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: equipmentKeys.detail(id) })
      queryClient.invalidateQueries({ queryKey: equipmentKeys.lists() })
    },
  })
}

// Maintenance hooks
export function useMaintenanceRecords(equipmentId?: string) {
  return useQuery({
    queryKey: equipmentKeys.maintenanceList(equipmentId),
    queryFn: () => equipmentApi.getMaintenanceRecords(equipmentId),
  })
}

export function useCreateMaintenanceRecord() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: equipmentApi.createMaintenanceRecord,
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: equipmentKeys.maintenance() })
      queryClient.invalidateQueries({ queryKey: equipmentKeys.maintenanceList(variables.equipmentId) })
    },
  })
}

export function useUpdateMaintenanceRecord() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, record }: { id: string; record: Partial<MaintenanceRecord> }) =>
      equipmentApi.updateMaintenanceRecord(id, record),
    onSuccess: (_, { record }) => {
      queryClient.invalidateQueries({ queryKey: equipmentKeys.maintenance() })
      if (record.equipmentId) {
        queryClient.invalidateQueries({ queryKey: equipmentKeys.maintenanceList(record.equipmentId) })
      }
    },
  })
}

// Inventory hooks
export function useInventory(params?: { category?: string; lowStock?: boolean }) {
  return useQuery({
    queryKey: equipmentKeys.inventoryList(params),
    queryFn: () => equipmentApi.getInventory(params),
  })
}

export function useInventoryItem(id: string) {
  return useQuery({
    queryKey: equipmentKeys.inventoryDetail(id),
    queryFn: () => equipmentApi.getInventoryItem(id),
    enabled: !!id,
  })
}

export function useCreateInventoryItem() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: equipmentApi.createInventoryItem,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: equipmentKeys.inventory() })
    },
  })
}

export function useUpdateInventoryItem() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, item }: { id: string; item: Partial<InventoryItem> }) =>
      equipmentApi.updateInventoryItem(id, item),
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: equipmentKeys.inventoryDetail(id) })
      queryClient.invalidateQueries({ queryKey: equipmentKeys.inventory() })
    },
  })
}

// Stock movement hooks
export function useStockMovements(itemId?: string) {
  return useQuery({
    queryKey: equipmentKeys.stockMovementsList(itemId),
    queryFn: () => equipmentApi.getStockMovements(itemId),
  })
}

export function useCreateStockMovement() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: equipmentApi.createStockMovement,
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: equipmentKeys.stockMovements() })
      queryClient.invalidateQueries({ queryKey: equipmentKeys.stockMovementsList(variables.itemId) })
      queryClient.invalidateQueries({ queryKey: equipmentKeys.inventoryDetail(variables.itemId) })
      queryClient.invalidateQueries({ queryKey: equipmentKeys.inventory() })
    },
  })
}

// Supplier hooks
export function useSuppliers() {
  return useQuery({
    queryKey: equipmentKeys.suppliers(),
    queryFn: equipmentApi.getSuppliers,
  })
}

export function useCreateSupplier() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: equipmentApi.createSupplier,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: equipmentKeys.suppliers() })
    },
  })
}

export function useUpdateSupplier() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, supplier }: { id: string; supplier: Partial<Supplier> }) =>
      equipmentApi.updateSupplier(id, supplier),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: equipmentKeys.suppliers() })
    },
  })
}
