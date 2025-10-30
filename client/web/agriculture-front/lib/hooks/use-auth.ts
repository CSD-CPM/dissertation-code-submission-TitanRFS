"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { authApi, type AuthResponse, type LoginCredentials, type RegisterData, tokenManager } from "@/lib/api/auth"

// Query keys
export const authKeys = {
  all: ["auth"] as const,
  user: () => [...authKeys.all, "user"] as const,
}

// Custom hooks
export function useCurrentUser() {
  return useQuery({
    queryKey: authKeys.user(),
    queryFn: authApi.getCurrentUser,
    enabled: !!tokenManager.getAccessToken(),
    staleTime: 5 * 60 * 1000, // 5 minutes
    retry: (failureCount, error: any) => {
      // Don't retry on auth errors
      if (error?.message?.includes("401") || error?.message?.includes("403")) {
        return false
      }
      return failureCount < 2
    },
  })
}

export function useLogin() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (credentials: LoginCredentials) => authApi.login(credentials),
    onSuccess: (data: AuthResponse) => {
      // Cache the user data
      queryClient.setQueryData(authKeys.user(), data.user)
      // Invalidate and refetch user data
      queryClient.invalidateQueries({ queryKey: authKeys.user() })
    },
    onError: (error) => {
      console.error("Login failed:", error)
    },
  })
}

export function useRegister() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (userData: RegisterData) => {
      console.log("🔍 [useRegister] Mutation function called with:", userData)
      return authApi.register(userData)
    },
    onSuccess: (data: AuthResponse) => {
      console.log("✅ [useRegister] Registration successful:", data)
      // Cache the user data
      queryClient.setQueryData(authKeys.user(), data.user)
      // Invalidate and refetch user data
      queryClient.invalidateQueries({ queryKey: authKeys.user() })
    },
    onError: (error) => {
      console.error("🚫 [useRegister] Registration failed:", error)
    },
  })
}

export function useLogout() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: authApi.logout,
    onSuccess: () => {
      // Clear all cached data
      queryClient.clear()
      // Remove user data from cache
      queryClient.removeQueries({ queryKey: authKeys.user() })
    },
    onError: (error) => {
      console.error("Logout failed:", error)
      // Still clear cache even if logout request fails
      queryClient.clear()
    },
  })
}

export function useRefreshToken() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: authApi.refreshToken,
    onSuccess: (data: AuthResponse) => {
      // Update user data in cache
      queryClient.setQueryData(authKeys.user(), data.user)
    },
    onError: () => {
      // Clear cache on refresh failure
      queryClient.clear()
      tokenManager.clearTokens()
    },
  })
}
