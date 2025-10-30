interface Equipment {
  id: string
  name: string
  type: "tractor" | "harvester" | "planter" | "sprayer" | "cultivator" | "mower" | "trailer" | "implement" | "tool" | "other"
  manufacturer: string
  model: string
  serialNumber: string
  purchaseDate: string
  purchasePrice: number
  status: "active" | "maintenance" | "retired" | "out_of_service"
  location?: string
  operatingHours?: number
  fuelType?: string
  notes?: string
  createdAt: string
  updatedAt: string
}

interface MaintenanceRecord {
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

interface InventoryItem {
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

interface StockMovement {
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

interface Supplier {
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

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000"

export class EquipmentAPI {
  private static async getAuthHeaders() {
    const token = localStorage.getItem("accessToken")
    const headers = {
      "Content-Type": "application/json",
      ...(token && { Authorization: `Bearer ${token}` }),
    }
    
    if (!token) {
      console.warn('No access token found in localStorage for equipment API')
    }
    
    return headers
  }

  // Equipment Management
  static async getEquipment(params?: {
    page?: number
    limit?: number
    type?: string
    status?: string
  }): Promise<{ equipment: Equipment[]; total: number }> {
    const searchParams = new URLSearchParams()
    // Provide default pagination values
    const page = (params?.page || 1).toString()
    const limit = (params?.limit || 50).toString()
    
    console.log('Equipment API params:', { page, limit, type: params?.type, status: params?.status })
    
    searchParams.set("page", page)
    searchParams.set("limit", limit)
    if (params?.type) searchParams.set("type", params.type)
    if (params?.status) searchParams.set("status", params.status)

    const fullUrl = `${API_BASE_URL}/v1/equipment?${searchParams}`
    console.log('Calling equipment API:', fullUrl)
    
    const response = await fetch(fullUrl, {
      headers: await this.getAuthHeaders(),
    })

    if (!response.ok) {
      const errorText = await response.text()
      console.error('Equipment fetch failed:', {
        status: response.status,
        statusText: response.statusText,
        body: errorText
      })
      throw new Error(`Failed to fetch equipment: ${response.status} ${response.statusText}`)
    }
    
    const result = await response.json()
    console.log('Equipment API response:', result)
    
    // Handle paginated response format
    if (result.data) {
      return { equipment: result.data, total: result.total || 0 }
    }
    // Fallback for non-paginated response
    return { equipment: result || [], total: 0 }
  }

  static async getEquipmentItem(id: string): Promise<Equipment> {
    const response = await fetch(`${API_BASE_URL}/v1/equipment/${id}`, {
      headers: await this.getAuthHeaders(),
    })

    if (!response.ok) throw new Error("Failed to fetch equipment")
    return response.json()
  }

  static async createEquipment(equipment: Omit<Equipment, "id" | "createdAt" | "updatedAt">): Promise<Equipment> {
    const response = await fetch(`${API_BASE_URL}/v1/equipment`, {
      method: "POST",
      headers: await this.getAuthHeaders(),
      body: JSON.stringify(equipment),
    })

    if (!response.ok) throw new Error("Failed to create equipment")
    return response.json()
  }

  static async updateEquipment(id: string, equipment: Partial<Equipment>): Promise<Equipment> {
    const response = await fetch(`${API_BASE_URL}/v1/equipment/${id}`, {
      method: "PATCH",
      headers: await this.getAuthHeaders(),
      body: JSON.stringify(equipment),
    })

    if (!response.ok) throw new Error("Failed to update equipment")
    return response.json()
  }

  // Maintenance Management
  static async getMaintenanceRecords(equipmentId?: string): Promise<MaintenanceRecord[]> {
    let url: string
    if (equipmentId) {
      url = `${API_BASE_URL}/v1/maintenance/equipment/${equipmentId}`
    } else {
      const searchParams = new URLSearchParams()
      searchParams.set("page", "1")
      searchParams.set("limit", "50")
      url = `${API_BASE_URL}/v1/maintenance?${searchParams}`
    }

    const response = await fetch(url, {
      headers: await this.getAuthHeaders(),
    })

    if (!response.ok) {
      const errorText = await response.text()
      console.error('Maintenance records fetch failed:', {
        status: response.status,
        statusText: response.statusText,
        body: errorText,
        url: url
      })
      throw new Error(`Failed to fetch maintenance records: ${response.status} ${response.statusText}`)
    }
    
    const result = await response.json()
    console.log('Maintenance API response:', result)
    
    // Extract the data array from the paginated response
    return result.data || result || []
  }

  static async createMaintenanceRecord(
    record: Omit<MaintenanceRecord, "id" | "createdAt">,
  ): Promise<MaintenanceRecord> {
    const response = await fetch(`${API_BASE_URL}/v1/maintenance`, {
      method: "POST",
      headers: await this.getAuthHeaders(),
      body: JSON.stringify(record),
    })

    if (!response.ok) throw new Error("Failed to create maintenance record")
    return response.json()
  }

  static async updateMaintenanceRecord(id: string, record: Partial<MaintenanceRecord>): Promise<MaintenanceRecord> {
    const response = await fetch(`${API_BASE_URL}/v1/maintenance/${id}`, {
      method: "PATCH",
      headers: await this.getAuthHeaders(),
      body: JSON.stringify(record),
    })

    if (!response.ok) throw new Error("Failed to update maintenance record")
    return response.json()
  }

  static async deleteMaintenanceRecord(id: string): Promise<void> {
    const response = await fetch(`${API_BASE_URL}/v1/maintenance/${id}`, {
      method: "DELETE",
      headers: await this.getAuthHeaders(),
    })

    if (!response.ok) throw new Error("Failed to delete maintenance record")
  }

  // Inventory Management
  static async getInventory(params?: { category?: string; lowStock?: boolean }): Promise<InventoryItem[]> {
    const searchParams = new URLSearchParams()
    // Provide default pagination values
    searchParams.set("page", "1")
    searchParams.set("limit", "50")
    if (params?.category) searchParams.set("category", params.category)
    if (params?.lowStock) searchParams.set("lowStock", "true")

    const fullUrl = `${API_BASE_URL}/v1/inventory?${searchParams}`
    console.log('Calling inventory API:', fullUrl)
    
    const response = await fetch(fullUrl, {
      headers: await this.getAuthHeaders(),
    })

    if (!response.ok) {
      const errorText = await response.text()
      console.error('Inventory fetch failed:', {
        status: response.status,
        statusText: response.statusText,
        body: errorText
      })
      throw new Error(`Failed to fetch inventory: ${response.status} ${response.statusText}`)
    }
    
    const result = await response.json()
    console.log('Inventory API response:', result)
    
    // Extract the data array from the paginated response
    return result.data || result || []
  }

  static async getInventoryItem(id: string): Promise<InventoryItem> {
    const response = await fetch(`${API_BASE_URL}/v1/inventory/${id}`, {
      headers: await this.getAuthHeaders(),
    })

    if (!response.ok) throw new Error("Failed to fetch inventory item")
    return response.json()
  }

  static async createInventoryItem(
    item: Omit<InventoryItem, "id" | "createdAt" | "updatedAt">,
  ): Promise<InventoryItem> {
    const response = await fetch(`${API_BASE_URL}/v1/inventory`, {
      method: "POST",
      headers: await this.getAuthHeaders(),
      body: JSON.stringify(item),
    })

    if (!response.ok) throw new Error("Failed to create inventory item")
    return response.json()
  }

  static async updateInventoryItem(id: string, item: Partial<InventoryItem>): Promise<InventoryItem> {
    const response = await fetch(`${API_BASE_URL}/v1/inventory/${id}`, {
      method: "PATCH",
      headers: await this.getAuthHeaders(),
      body: JSON.stringify(item),
    })

    if (!response.ok) throw new Error("Failed to update inventory item")
    return response.json()
  }

  static async deleteInventoryItem(id: string): Promise<void> {
    const response = await fetch(`${API_BASE_URL}/v1/inventory/${id}`, {
      method: "DELETE",
      headers: await this.getAuthHeaders(),
    })

    if (!response.ok) throw new Error("Failed to delete inventory item")
  }

  // Stock Movements
  static async getStockMovements(itemId?: string): Promise<StockMovement[]> {
    const url = itemId ? `${API_BASE_URL}/v1/stock-movements/item/${itemId}` : `${API_BASE_URL}/v1/stock-movements`

    const response = await fetch(url, {
      headers: await this.getAuthHeaders(),
    })

    if (!response.ok) throw new Error("Failed to fetch stock movements")
    return response.json()
  }

  static async createStockMovement(movement: Omit<StockMovement, "id" | "createdAt">): Promise<StockMovement> {
    const response = await fetch(`${API_BASE_URL}/v1/stock-movements`, {
      method: "POST",
      headers: await this.getAuthHeaders(),
      body: JSON.stringify(movement),
    })

    if (!response.ok) throw new Error("Failed to create stock movement")
    return response.json()
  }

  // Supplier Management
  static async getSuppliers(): Promise<Supplier[]> {
    const searchParams = new URLSearchParams()
    searchParams.set("page", "1")
    searchParams.set("limit", "100")  // Get more suppliers at once
    
    const response = await fetch(`${API_BASE_URL}/v1/suppliers?${searchParams}`, {
      headers: await this.getAuthHeaders(),
    })

    if (!response.ok) throw new Error("Failed to fetch suppliers")
    const result = await response.json()
    
    // Handle paginated response format
    if (result.data) {
      return result.data
    }
    // Fallback for non-paginated response
    return result || []
  }

  static async createSupplier(supplier: Omit<Supplier, "id" | "createdAt" | "updatedAt">): Promise<Supplier> {
    const response = await fetch(`${API_BASE_URL}/v1/suppliers`, {
      method: "POST",
      headers: await this.getAuthHeaders(),
      body: JSON.stringify(supplier),
    })

    if (!response.ok) throw new Error("Failed to create supplier")
    return response.json()
  }

  static async updateSupplier(id: string, supplier: Partial<Supplier>): Promise<Supplier> {
    const response = await fetch(`${API_BASE_URL}/v1/suppliers/${id}`, {
      method: "PATCH",
      headers: await this.getAuthHeaders(),
      body: JSON.stringify(supplier),
    })

    if (!response.ok) throw new Error("Failed to update supplier")
    return response.json()
  }

  static async deleteSupplier(id: string): Promise<void> {
    const response = await fetch(`${API_BASE_URL}/v1/suppliers/${id}`, {
      method: "DELETE",
      headers: await this.getAuthHeaders(),
    })

    if (!response.ok) throw new Error("Failed to delete supplier")
  }
}

export type { Equipment, MaintenanceRecord, InventoryItem, StockMovement, Supplier }
