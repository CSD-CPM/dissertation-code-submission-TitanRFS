import axiosClient from "@/lib/axios-client"
import type { AxiosResponse } from "@/lib/axios-client"
import {
  User,
  UserSchema,
  AuthResponse,
  AuthResponseSchema,
  LoginCredentials,
  LoginCredentialsSchema,
  RegisterData,
  RegisterDataSchema,
  RefreshTokenRequest,
  RefreshTokenRequestSchema,
  UpdateUserProfile,
  UpdateUserProfileSchema,
} from "./schemas"

// Export types for use in other modules
export type { LoginCredentials, RegisterData, AuthResponse, UpdateUserProfile }

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000"

// Token management
export const tokenManager = {
  getAccessToken: (): string | null => {
    if (typeof window === "undefined") return null
    return localStorage.getItem("accessToken")
  },

  getRefreshToken: (): string | null => {
    if (typeof window === "undefined") return null
    return localStorage.getItem("refreshToken")
  },

  setTokens: (accessToken: string, refreshToken: string): void => {
    if (typeof window === "undefined") return
    localStorage.setItem("accessToken", accessToken)
    localStorage.setItem("refreshToken", refreshToken)
  },

  clearTokens: (): void => {
    if (typeof window === "undefined") return
    localStorage.removeItem("accessToken")
    localStorage.removeItem("refreshToken")
  },
}

export const authFetch = async (url: string, options: RequestInit = {}): Promise<Response> => {
  try {
    const method = options.method || "GET"
    const body = options.body ? JSON.parse(options.body as string) : undefined

    const axiosResponse: AxiosResponse = await axiosClient({
      url,
      method: method as any,
      data: body,
      headers: options.headers as any,
    })

    // Create a Response-like object to maintain compatibility
    return {
      ok: axiosResponse.status >= 200 && axiosResponse.status < 300,
      status: axiosResponse.status,
      statusText: axiosResponse.statusText,
      json: async () => axiosResponse.data,
      text: async () => JSON.stringify(axiosResponse.data),
      headers: axiosResponse.headers as any,
    } as Response
  } catch (error: any) {
    // Handle Axios errors and convert to Response-like object
    const status = error.response?.status || 500
    const statusText = error.response?.statusText || "Internal Server Error"

    return {
      ok: false,
      status,
      statusText,
      json: async () => error.response?.data || { message: error.message },
      text: async () => JSON.stringify(error.response?.data || { message: error.message }),
      headers: error.response?.headers || {},
    } as Response
  }
}

// Auth API functions
export const authApi = {
  login: async (credentials: LoginCredentials): Promise<AuthResponse> => {
    // Validate input
    const validatedCredentials = LoginCredentialsSchema.parse(credentials)
    
    const response: AxiosResponse<AuthResponse> = await axiosClient.post("/v1/auth/login", validatedCredentials)

    // Validate response
    const validatedResponse = AuthResponseSchema.parse(response.data)
    tokenManager.setTokens(validatedResponse.tokens.accessToken, validatedResponse.tokens.refreshToken)
    return validatedResponse
  },

  register: async (userData: RegisterData): Promise<AuthResponse> => {
    console.log("🔍 [AuthAPI] Raw user data received:", userData)
    
    // Validate input
    const validatedUserData = RegisterDataSchema.parse(userData)
    console.log("🔍 [AuthAPI] Validated user data:", validatedUserData)
    console.log("🔍 [AuthAPI] Making request to:", "/v1/auth/register")
    
    const response: AxiosResponse<AuthResponse> = await axiosClient.post("/v1/auth/register", validatedUserData)
    console.log("🔍 [AuthAPI] Response received:", response.status, response.data)

    // Validate response
    const validatedResponse = AuthResponseSchema.parse(response.data)
    console.log("✅ [AuthAPI] Registration successful, setting tokens")
    tokenManager.setTokens(validatedResponse.tokens.accessToken, validatedResponse.tokens.refreshToken)
    return validatedResponse
  },

  logout: async (): Promise<void> => {
    try {
      await axiosClient.post("/v1/auth/logout")
    } catch (error) {
      console.error("Logout error:", error)
    } finally {
      tokenManager.clearTokens()
    }
  },

  getCurrentUser: async (): Promise<User> => {
    const response: AxiosResponse<User> = await axiosClient.get("/v1/users/me")
    
    // Validate response
    const validatedUser = UserSchema.parse(response.data)
    return validatedUser
  },

  updateProfile: async (userData: UpdateUserProfile): Promise<User> => {
    // Validate input
    const validatedUserData = UpdateUserProfileSchema.parse(userData)
    
    const response: AxiosResponse<User> = await axiosClient.patch("/v1/users/me", validatedUserData)
    
    // Validate response
    const validatedUser = UserSchema.parse(response.data)
    return validatedUser
  },

  refreshToken: async (): Promise<AuthResponse> => {
    const refreshToken = tokenManager.getRefreshToken()

    if (!refreshToken) {
      throw new Error("No refresh token available")
    }

    const refreshData: RefreshTokenRequest = { refreshToken }
    // Validate input
    const validatedRefreshData = RefreshTokenRequestSchema.parse(refreshData)

    const response: AxiosResponse<AuthResponse> = await axiosClient.post("/v1/auth/refresh", validatedRefreshData)

    // Validate response
    const validatedResponse = AuthResponseSchema.parse(response.data)
    tokenManager.setTokens(validatedResponse.tokens.accessToken, validatedResponse.tokens.refreshToken)
    return validatedResponse
  },
}
