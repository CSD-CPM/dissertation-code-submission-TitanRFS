// Re-export all API services and types
export * from "./schemas"
export * from "./auth"
export * from "./field-crop"
export * from "./staff-task"
export * from "./equipment-inventory"
export * from "./financial-complete"
export * from "./weather"
export * from "./notifications-complete"

// Main API client
import { authApi } from "./auth"
import { fieldCropApi } from "./field-crop"
import { staffTaskApi } from "./staff-task"
import { equipmentInventoryApi } from "./equipment-inventory"
import { financialApi } from "./financial-complete"
import { weatherApi } from "./weather"
import { notificationApi } from "./notifications-complete"

export const api = {
  auth: authApi,
  fieldCrop: fieldCropApi,
  staffTask: staffTaskApi,
  equipmentInventory: equipmentInventoryApi,
  financial: financialApi,
  weather: weatherApi,
  notification: notificationApi,
}
  equipment: equipmentInventoryApi,
  financial: financialApi,
  weather: weatherApi,
  notifications: notificationApi,
}

export default api
