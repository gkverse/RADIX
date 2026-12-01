import React, { createContext, useState, useEffect, useCallback } from 'react'
import { authAPI } from '../lib/api'

export interface User {
  id: string
  name: string
  email: string
}

interface AuthContextType {
  user: User | null
  token: string | null
  loading: boolean
  setSession: (token: string, user?: User | null) => void
  logout: () => void
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(() => {
    try {
      const raw = localStorage.getItem('authUser')
      return raw ? JSON.parse(raw) : null
    } catch {
      return null
    }
  })
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('authToken'))
  const [loading, setLoading] = useState(true)

  const setSession = useCallback((newToken: string, newUser?: User | null) => {
    localStorage.setItem('authToken', newToken)
    setToken(newToken)
    if (newUser) {
      localStorage.setItem('authUser', JSON.stringify(newUser))
      setUser(newUser)
    }
  }, [])

  useEffect(() => {
    const storedToken = localStorage.getItem('authToken')
    if (!storedToken) {
      setLoading(false)
      return
    }
    setToken(storedToken)

    authAPI
      .me()
      .then((res) => {
        if (res.data) {
          setUser(res.data)
          localStorage.setItem('authUser', JSON.stringify(res.data))
        }
      })
      .catch(() => {
        // Handled by axios interceptor if 401; ignore network errors when offline
      })
      .finally(() => {
        setLoading(false)
      })
  }, [])

  const logout = () => {
    localStorage.removeItem('authToken')
    localStorage.removeItem('authUser')
    setToken(null)
    setUser(null)
  }

  return (
    <AuthContext.Provider value={{ user, token, loading, setSession, logout }}>
      {children}
    </AuthContext.Provider>
  )
}
