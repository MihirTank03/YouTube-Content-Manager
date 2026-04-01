'use client'

import { createContext, useContext, useEffect, useState } from 'react'
import { userApi, User } from '@/lib/api'
import { supabase } from '@/lib/supabase'

interface AuthContextType {
  user: User | null
  session: User | null // For backward compatibility
  loading: boolean
  signOut: () => Promise<void>
  refreshUser: () => Promise<void>
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  session: null,
  loading: true,
  signOut: async () => { },
  refreshUser: async () => { },
})

export const useAuth = () => useContext(AuthContext)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  const refreshUser = async () => {
    try {
      const currentUser = await userApi.getCurrentUser()
      setUser(currentUser)
    } catch (error) {
      setUser(null)
    }
  }

  useEffect(() => {
    // Get initial user from Supabase
    let isMounted = true;

    // Add a safety timeout in case Supabase hangs
    const safetyTimeout = setTimeout(() => {
      if (isMounted) {
        console.warn('Auth check timed out after 5 seconds, forcing load completion');
        setLoading(false);
      }
    }, 5000);

    refreshUser().finally(() => {
      if (isMounted) {
        clearTimeout(safetyTimeout);
        setLoading(false);
      }
    })

    // Listen for auth state changes from Supabase
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      console.log('Auth state changed:', event, session?.user?.email)
      if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED') {
        await refreshUser()
      } else if (event === 'SIGNED_OUT') {
        setUser(null)
      }
    })

    // Listen for storage events (for cross-tab session sync and setSession detection)
    const handleStorageChange = (e: StorageEvent) => {
      // Supabase stores auth tokens in localStorage with keys like:
      // sb-<project-ref>-auth-token
      if (e.key && e.key.startsWith('sb-') && e.key.endsWith('-auth-token')) {
        refreshUser()
      }
    }
    window.addEventListener('storage', handleStorageChange)

    return () => {
      isMounted = false
      subscription.unsubscribe()
      window.removeEventListener('storage', handleStorageChange)
    }
  }, [])

  const signOut = async () => {
    await userApi.signOut()
    setUser(null)
  }

  return (
    <AuthContext.Provider value={{ user, session: user, loading, signOut, refreshUser }}>
      {children}
    </AuthContext.Provider>
  )
}
