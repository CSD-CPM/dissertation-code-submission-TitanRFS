import axiosClient from "@/lib/axios-client"
import { type AxiosResponse } from "@/lib/axios-client"
import { 
  Equipment, 
  EquipmentSchema,
  PaginatedResponse,
  PaginationQuery,
  PaginatedResponseSchema
} from "./schemas"

class EquipmentInventoryApiService {
  // Equipment API
  async getEquipment(params?: PaginationQuery & {
    type?: string
    status?: string
    search?: string
  }): Promise<PaginatedResponse<Equipment>> {
    const response: AxiosResponse<PaginatedResponse<Equipment>> = await axiosClient.get("/v1/equipment", {
      params
    })
    
    const validatedResponse = PaginatedResponseSchema(EquipmentSchema).parse(response.data)
    return validatedResponse
  }

  async getEquipmentItem(id: string): Promise<Equipment> {
    const response: AxiosResponse<Equipment> = await axiosClient.get(`/v1/equipment/${id}`)
    
    const validatedEquipment = EquipmentSchema.parse(response.data)
    return validatedEquipment
  }

  async createEquipment(data: {
    name: string
    type: string
    brand?: string
    model?: string
    serialNumber?: string
    purchaseDate?: string
    purchasePrice?: number
    location?: string
  }): Promise<Equipment> {
    const response: AxiosResponse<Equipment> = await axiosClient.post("/v1/equipment", data)
    
    const validatedEquipment = EquipmentSchema.parse(response.data)
    return validatedEquipment
  }

  async updateEquipment(id: string, data: {
    name?: string
    type?: string
    brand?: string
    model?: string
    serialNumber?: string
    purchaseDate?: string
    purchasePrice?: number
    status?: 'ACTIVE' | 'MAINTENANCE' | 'REPAIR' | 'RETIRED'
    location?: string
  }): Promise<Equipment> {
    const response: AxiosResponse<Equipment> = await axiosClient.patch(`/v1/equipment/${id}`, data)
    
    const validatedEquipment = EquipmentSchema.parse(response.data)
    return validatedEquipment
  }

  async deleteEquipment(id: string): Promise<void> {
    await axiosClient.delete(`/v1/equipment/${id}`)
  }

  async scheduleMaintenanceEquipment(id: string, scheduledDate: string, notes?: string): Promise<Equipment> {
    const response: AxiosResponse<Equipment> = await axiosClient.patch(`/v1/equipment/${id}/maintenance`, {
      scheduledDate,
      notes
    })
    
    const validatedEquipment = EquipmentSchema.parse(response.data)
    return validatedEquipment
  }

  // Equipment types for dropdowns
  async getEquipmentTypes(): Promise<string[]> {
    const response: AxiosResponse<string[]> = await axiosClient.get("/v1/equipment/types")
    return response.data
  }

  // Equipment statistics
  async getEquipmentStats(): Promise<{
    total: number
    active: number
    maintenance: number
    repair: number
    retired: number
  }> {
    const response: AxiosResponse<{
      total: number
      active: number
      maintenance: number
      repair: number
      retired: number
    }> = await axiosClient.get("/v1/equipment/stats")
    
    return response.data
  }

  // Equipment maintenance API
  async getMaintenanceRecords(equipmentId: string, params?: PaginationQuery): Promise<PaginatedResponse<{
    id: string
    equipmentId: string
    type: 'ROUTINE' | 'REPAIR' | 'INSPECTION' | 'REPLACEMENT'
    description: string
    date: string
    cost: number
    performedBy: string
    nextMaintenanceDate?: string
    parts: Array<{
      name: string
      quantity: number
      cost: number
    }>
    createdAt: string
    updatedAt: string
  }>> {
    const response = await axiosClient.get(`/v1/equipment/${equipmentId}/maintenance`, { params })
    return response.data
  }

  async createMaintenanceRecord(equipmentId: string, data: {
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
  }): Promise<{
    id: string
    equipmentId: string
    type: 'ROUTINE' | 'REPAIR' | 'INSPECTION' | 'REPLACEMENT'
    description: string
    date: string
    cost: number
    performedBy: string
    nextMaintenanceDate?: string
    parts: Array<{
      name: string
      quantity: number
      cost: number
    }>
    createdAt: string
    updatedAt: string
  }> {
    const response = await axiosClient.post(`/v1/equipment/${equipmentId}/maintenance`, data)
    return response.data
  }

  // Inventory API
  async getInventoryItems(params?: PaginationQuery & {
    category?: string
    lowStock?: boolean
    location?: string
  }): Promise<PaginatedResponse<{
    id: string
    name: string
    category: string
    description?: string
    unit: string
    currentStock: number
    minimumStock: number
    maximumStock: number
    unitCost: number
    totalValue: number
    location?: string
    supplier?: string
    lastRestocked?: string
    createdAt: string
    updatedAt: string
  }>> {
    const response = await axiosClient.get("/v1/inventory", { params })
    return response.data
  }

  async getInventoryItem(id: string): Promise<{
    id: string
    name: string
    category: string
    description?: string
    unit: string
    currentStock: number
    minimumStock: number
    maximumStock: number
    unitCost: number
    totalValue: number
    location?: string
    supplier?: string
    lastRestocked?: string
    createdAt: string
    updatedAt: string
  }> {
    const response = await axiosClient.get(`/v1/inventory/${id}`)
    return response.data
  }

  async createInventoryItem(data: {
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
  }): Promise<{
    id: string
    name: string
    category: string
    description?: string
    unit: string
    currentStock: number
    minimumStock: number
    maximumStock: number
    unitCost: number
    totalValue: number
    location?: string
    supplier?: string
    lastRestocked?: string
    createdAt: string
    updatedAt: string
  }> {
    const response = await axiosClient.post("/v1/inventory", data)
    return response.data
  }

  async updateInventoryItem(id: string, data: {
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
  }): Promise<{
    id: string
    name: string
    category: string
    description?: string
    unit: string
    currentStock: number
    minimumStock: number
    maximumStock: number
    unitCost: number
    totalValue: number
    location?: string
    supplier?: string
    lastRestocked?: string
    createdAt: string
    updatedAt: string
  }> {
    const response = await axiosClient.patch(`/v1/inventory/${id}`, data)
    return response.data
  }

  async deleteInventoryItem(id: string): Promise<void> {
    await axiosClient.delete(`/v1/inventory/${id}`)
  }

  // Stock management
  async addStock(inventoryItemId: string, data: {
    quantity: number
    unitCost: number
    reference?: string
    notes?: string
  }): Promise<void> {
    await axiosClient.post(`/v1/inventory/${inventoryItemId}/add-stock`, data)
  }

  async removeStock(inventoryItemId: string, data: {
    quantity: number
    reference?: string
    notes?: string
  }): Promise<void> {
    await axiosClient.post(`/v1/inventory/${inventoryItemId}/remove-stock`, data)
  }

  async getLowStockItems(): Promise<Array<{
    id: string
    name: string
    currentStock: number
    minimumStock: number
    category: string
    location?: string
  }>> {
    const response = await axiosClient.get("/v1/inventory/low-stock")
    return response.data
  }

  async getInventoryValue(): Promise<{
    totalValue: number
    categories: Array<{
      category: string
      value: number
      itemCount: number
    }>
  }> {
    const response = await axiosClient.get("/v1/inventory/value")
    return response.data
  }

  async getMaintenanceSchedule(): Promise<Array<{
    equipmentId: string
    equipmentName: string
    nextMaintenanceDate: string
    maintenanceType: string
    daysOverdue?: number
  }>> {
    const response = await axiosClient.get("/v1/equipment/maintenance-schedule")
    return response.data
  }

  // Livestock API
  async getLivestock(params?: PaginationQuery & { species?: string; status?: string; location?: string }) {
    const response = await axiosClient.get("/v1/livestock", { params })
    return response.data
  }

  async getLivestockItem(id: string) {
    const response = await axiosClient.get(`/v1/livestock/${id}`)
    return response.data
  }

  async createLivestock(data: { tagId: string; name?: string; species: string; breed?: string; sex: 'male'|'female'; birthDate?: string; purchaseDate?: string; location?: string; notes?: string; }) {
    const response = await axiosClient.post(`/v1/livestock`, data)
    return response.data
  }

  async updateLivestock(id: string, data: Partial<{ tagId: string; name: string; species: string; breed: string; sex: 'male'|'female'; birthDate: string; purchaseDate: string; status: string; location: string; weightKg: number; notes: string; }>) {
    const response = await axiosClient.patch(`/v1/livestock/${id}`, data)
    return response.data
  }

  async deleteLivestock(id: string) {
    await axiosClient.delete(`/v1/livestock/${id}`)
  }

  async bulkCreateLivestock(data: { count: number; tagPrefix: string; startNumber?: number; zeroPad?: number; defaults: any; }) {
    const response = await axiosClient.post(`/v1/livestock/bulk`, data)
    return response.data
  }

  async cullOne(id: string, data: { reason?: string; date?: string }) {
    const response = await axiosClient.patch(`/v1/livestock/${id}/cull`, data)
    return response.data
  }

  async cullMany(data: { ids: string[]; reason?: string; date?: string }) {
    const response = await axiosClient.post(`/v1/livestock/cull`, data)
    return response.data
  }

  // Milk production
  async listMilk(id: string, params?: { page?: number; limit?: number; fromDate?: string; toDate?: string }) {
    const response = await axiosClient.get(`/v1/livestock/${id}/milk`, { params })
    return response.data
  }

  async addMilk(id: string, data: { date: string; quantityLiters: number; session?: 'morning'|'noon'|'evening'|'other'; fatPercentage?: number; proteinPercentage?: number; notes?: string }) {
    const response = await axiosClient.post(`/v1/livestock/${id}/milk`, data)
    return response.data
  }

  async milkStats(id: string, params?: { days?: number }) {
    const response = await axiosClient.get(`/v1/livestock/${id}/milk/stats`, { params })
    return response.data
  }

  async updateMilk(milkId: string, data: Partial<{ date: string; quantityLiters: number; session: 'morning'|'noon'|'evening'|'other'; fatPercentage: number; proteinPercentage: number; notes: string }>) {
    const response = await axiosClient.patch(`/v1/livestock/milk/${milkId}`, data)
    return response.data
  }

  async deleteMilk(milkId: string) {
    await axiosClient.delete(`/v1/livestock/milk/${milkId}`)
  }

  // Feed rations
  async listRations() {
    const response = await axiosClient.get(`/v1/livestock/rations`)
    return response.data
  }

  async createRation(data: { name: string; description?: string; dryMatterPercent?: number; ingredients?: Array<{ itemId?: string; name: string; percentage: number }>; targetKgPerHeadPerDay?: number; }) {
    const response = await axiosClient.post(`/v1/livestock/rations`, data)
    return response.data
  }

  async updateRation(id: string, data: Partial<{ name: string; description: string; dryMatterPercent: number; ingredients: Array<{ itemId?: string; name: string; percentage: number }>; targetKgPerHeadPerDay: number }>) {
    const response = await axiosClient.patch(`/v1/livestock/rations/${id}`, data)
    return response.data
  }

  async deleteRation(id: string) {
    await axiosClient.delete(`/v1/livestock/rations/${id}`)
  }

  // Feeding events
  async listFeeding(id: string, params?: { page?: number; limit?: number; fromDate?: string; toDate?: string }) {
    const response = await axiosClient.get(`/v1/livestock/${id}/feeding`, { params })
    return response.data
  }

  async recordFeeding(id: string, data: { rationId?: string; dateTime: string; quantityKg: number; notes?: string }) {
    const response = await axiosClient.post(`/v1/livestock/${id}/feeding`, data)
    return response.data
  }

  async updateFeeding(feedingId: string, data: Partial<{ rationId: string; dateTime: string; quantityKg: number; notes: string }>) {
    const response = await axiosClient.patch(`/v1/livestock/feeding/${feedingId}`, data)
    return response.data
  }

  async deleteFeeding(feedingId: string) {
    await axiosClient.delete(`/v1/livestock/feeding/${feedingId}`)
  }

  // Feeding schedules
  async listFeedingSchedules() {
    const response = await axiosClient.get(`/v1/livestock/feeding-schedules`)
    return response.data
  }

  async createFeedingSchedule(data: { name: string; description?: string; feedTimes: string[]; rationId?: string; targetKgPerFeeding?: number; daysOfWeek?: string[]; groupId?: string }) {
    const response = await axiosClient.post(`/v1/livestock/feeding-schedules`, data)
    return response.data
  }

  async updateFeedingSchedule(id: string, data: Partial<{ name: string; description: string; feedTimes: string[]; rationId: string; targetKgPerFeeding: number; daysOfWeek: string[]; groupId: string }>) {
    const response = await axiosClient.patch(`/v1/livestock/feeding-schedules/${id}`, data)
    return response.data
  }

  async deleteFeedingSchedule(id: string) {
    await axiosClient.delete(`/v1/livestock/feeding-schedules/${id}`)
  }

  // Groups
  async listGroups() {
    const response = await axiosClient.get(`/v1/livestock/groups`)
    return response.data
  }

  async createGroup(data: { name: string; description?: string }) {
    const response = await axiosClient.post(`/v1/livestock/groups`, data)
    return response.data
  }

  async updateGroup(id: string, data: { name?: string; description?: string }) {
    const response = await axiosClient.patch(`/v1/livestock/groups/${id}`, data)
    return response.data
  }

  async deleteGroup(id: string) {
    await axiosClient.delete(`/v1/livestock/groups/${id}`)
  }

  async updateGroupMembers(id: string, data: { addIds?: string[]; removeIds?: string[] }) {
    const response = await axiosClient.post(`/v1/livestock/groups/${id}/members`, data)
    return response.data
  }

  async recordGroupMilk(id: string, data: { date: string; totalLiters: number; notes?: string }) {
    const response = await axiosClient.post(`/v1/livestock/groups/${id}/milk`, data)
    return response.data
  }

  async listGroupMilk(id: string, params?: { page?: number; limit?: number }) {
    const response = await axiosClient.get(`/v1/livestock/groups/${id}/milk`, { params })
    return response.data
  }
}

export const equipmentInventoryApi = new EquipmentInventoryApiService()
