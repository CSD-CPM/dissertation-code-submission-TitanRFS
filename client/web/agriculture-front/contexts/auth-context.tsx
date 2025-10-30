"use client"

import type React from "react"
import { createContext, useContext } from "react"
import { useCurrentUser, useLogin, useRegister, useLogout } from "@/lib/hooks/use-auth"
import { type LoginCredentials, type RegisterData, tokenManager } from "@/lib/api/auth"

interface AuthContextType {
  user: any
  loading: boolean
  login: (credentials: LoginCredentials) => Promise<void>
  register: (credentials: RegisterData) => Promise<void>
  logout: () => Promise<void>
  isAuthenticated: boolean
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { data: user, isLoading: loading } = useCurrentUser()
  const loginMutation = useLogin()
  const registerMutation = useRegister()
  const logoutMutation = useLogout()

  const login = async (credentials: LoginCredentials) => {
    try {
      await loginMutation.mutateAsync(credentials)
    } catch (error) {
      throw error
    }
  }

  const register = async (credentials: RegisterData) => {
    console.log("🔍 [AuthContext] Received registration credentials:", credentials)
    try {
      const result = await registerMutation.mutateAsync(credentials)
      console.log("✅ [AuthContext] Registration successful:", result)
    } catch (error) {
      console.error("🚫 [AuthContext] Registration failed:", error)
      throw error
    }
  }

  const logout = async () => {
    try {
      await logoutMutation.mutateAsync()
    } catch (error) {
      console.error("Logout error:", error)
    }
  }

  const value = {
    user: user || null,
    loading: loading || loginMutation.isPending || registerMutation.isPending,
    login,
    register,
    logout,
    isAuthenticated: !!user && !!tokenManager.getAccessToken(),
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider")
  }
  return context
}
