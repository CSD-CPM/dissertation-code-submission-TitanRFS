import axios, { type AxiosError, type AxiosResponse } from "axios"

// Create axios instance with base configuration
const axiosClient = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000",
  timeout: 10000,
  headers: {
    "Content-Type": "application/json",
  },
})

// Request interceptor to add auth token
axiosClient.interceptors.request.use(
  (config) => {
    console.log("🔍 [AxiosClient] Outgoing request:", {
      url: config.url,
      method: config.method,
      baseURL: config.baseURL,
      data: config.data,
      headers: config.headers
    })
    
    const token = localStorage.getItem("accessToken")
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    
    // Only add tenant ID header for authenticated requests (not for login/register)
    const isAuthEndpoint = config.url?.includes('/auth/login') || 
                           config.url?.includes('/auth/register') || 
                           config.url?.includes('/auth/refresh')
                           
    if (!isAuthEndpoint) {
      // Add tenant ID header - for now using a default value
      // TODO: Get this from user context/authentication
      let tenantId = localStorage.getItem('tenantId')
      if (!tenantId) {
        tenantId = '00000000-0000-0000-0000-000000000001' // Default tenant UUID used by backend
        localStorage.setItem('tenantId', tenantId)
      }
      config.headers['x-tenant-id'] = tenantId
    }
    
    return config
  },
  (error) => {
    console.error("🚫 [AxiosClient] Request interceptor error:", error)
    return Promise.reject(error)
  },
)

// Response interceptor to handle token refresh
axiosClient.interceptors.response.use(
  (response: AxiosResponse) => {
    console.log("✅ [AxiosClient] Response received:", {
      status: response.status,
      statusText: response.statusText,
      url: response.config.url,
      data: response.data
    })
    return response
  },
  async (error: AxiosError) => {
    console.error("🚫 [AxiosClient] Response error:", {
      status: error.response?.status,
      statusText: error.response?.statusText,
      url: error.config?.url,
      data: error.response?.data,
      message: error.message
    })
    
    const originalRequest = error.config as any

    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true

      try {
        const refreshToken = localStorage.getItem("refreshToken")
        if (refreshToken) {
          const response = await axios.post(`${process.env.NEXT_PUBLIC_API_URL}/v1/auth/refresh`, { refreshToken })

          const { accessToken, refreshToken: newRefreshToken } = response.data
          localStorage.setItem("accessToken", accessToken)
          localStorage.setItem("refreshToken", newRefreshToken)

          // Retry original request with new token
          originalRequest.headers.Authorization = `Bearer ${accessToken}`
          return axiosClient(originalRequest)
        }
      } catch (refreshError) {
        // Refresh failed, redirect to login
        localStorage.removeItem("accessToken")
        localStorage.removeItem("refreshToken")
        window.location.href = "/login"
        return Promise.reject(refreshError)
      }
    }

    return Promise.reject(error)
  },
)

export default axiosClient

// Helper function for authenticated requests
export const authAxios = axiosClient

// Export types for better TypeScript support
export type { AxiosResponse, AxiosError }
