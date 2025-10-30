/**
 * Utility functions for tenant management
 */

/**
 * Get the current tenant ID from localStorage or return default
 * This matches the logic in axios-client.ts
 */
export function getCurrentTenantId(): string {
  if (typeof window === "undefined") {
    // Server-side rendering - return default
    return '00000000-0000-0000-0000-000000000001'
  }
  
  let tenantId = localStorage.getItem('tenantId')
  if (!tenantId) {
    tenantId = '00000000-0000-0000-0000-000000000001' // Default tenant UUID used by backend
    localStorage.setItem('tenantId', tenantId)
  }
  
  return tenantId
}

/**
 * Set the current tenant ID in localStorage
 */
export function setCurrentTenantId(tenantId: string): void {
  if (typeof window === "undefined") return
  localStorage.setItem('tenantId', tenantId)
}
