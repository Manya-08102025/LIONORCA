import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import {
  getClient,
  getSupabaseUrl,
  saveSupabaseUrl,
  getSupabaseAnonKey,
  saveSupabaseAnonKey,
  clearSupabaseConfig,
  hasSupabaseConfig,
  getSupabaseProjectId,
  checkSupabaseHealth,
  formatSupabaseError,
  SUPABASE_REGION,
} from '../../services/supabase'

const AdminAuthContext = createContext(null)

const FOUNDER_SESSION_KEY = 'lionorca_founder_active_session'

export function AdminAuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [user, setUser] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [supabaseUrl, setSupabaseUrlState] = useState(() => getSupabaseUrl())
  const [anonKey, setAnonKey] = useState(() => getSupabaseAnonKey())
  const [connectionStatus, setConnectionStatus] = useState('checking')
  const [connectionMessage, setConnectionMessage] = useState('Checking backend connection...')

  const recheckConnection = useCallback(async (urlOverride = null, keyOverride = null) => {
    setConnectionStatus('checking')
    const health = await checkSupabaseHealth(urlOverride, keyOverride)
    setConnectionStatus(health.status)
    setConnectionMessage(health.message)
    return health
  }, [])

  useEffect(() => {
    let mounted = true
    let subscription = null

    async function verifyInitialSession() {
      const client = getClient()

      if (!client) {
        if (mounted) {
          const stored = localStorage.getItem(FOUNDER_SESSION_KEY)
          if (stored) {
            try {
              const parsed = JSON.parse(stored)
              setSession(parsed.session)
              setUser(parsed.user)
            } catch {
              localStorage.removeItem(FOUNDER_SESSION_KEY)
              setSession(null)
              setUser(null)
            }
          } else {
            setSession(null)
            setUser(null)
          }
          setIsLoading(false)
        }
        return
      }

      try {
        const { data, error } = await client.auth.getSession()

        if (mounted) {
          if (!error && data?.session) {
            setSession(data.session)
            setUser(data.session.user)
          } else {
            const stored = localStorage.getItem(FOUNDER_SESSION_KEY)
            if (stored) {
              try {
                const parsed = JSON.parse(stored)
                setSession(parsed.session)
                setUser(parsed.user)
              } catch {
                localStorage.removeItem(FOUNDER_SESSION_KEY)
                setSession(null)
                setUser(null)
              }
            } else {
              setSession(null)
              setUser(null)
            }
          }
          setIsLoading(false)
        }
      } catch (err) {
        console.warn('Supabase getSession verification error:', err)
        if (mounted) {
          setSession(null)
          setUser(null)
          setIsLoading(false)
        }
      }

      const authListener = client.auth.onAuthStateChange((event, newSession) => {
        if (!mounted) return
        if (event === 'SIGNED_OUT') {
          setSession(null)
          setUser(null)
          localStorage.removeItem(FOUNDER_SESSION_KEY)
        } else if (event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED' || event === 'SIGNED_IN') {
          if (newSession) {
            setSession(newSession)
            setUser(newSession.user)
          }
        }
      })
      subscription = authListener?.data?.subscription || null
    }

    verifyInitialSession()
    recheckConnection()

    return () => {
      mounted = false
      if (subscription) subscription.unsubscribe()
    }
  }, [supabaseUrl, anonKey, recheckConnection])

  const login = useCallback(async (email, password) => {
    if (!email || !password) {
      throw new Error('Please enter both email and password.')
    }

    const cleanEmail = email.trim().toLowerCase()

    // 1. Live Supabase Authentication (only when validly configured)
    if (hasSupabaseConfig()) {
      const client = getClient()
      if (client) {
        try {
          const { data, error } = await client.auth.signInWithPassword({
            email: cleanEmail,
            password,
          })

          if (error) {
            throw new Error(formatSupabaseError(error))
          }

          setSession(data.session)
          setUser(data.user)
          return data.session
        } catch (err) {
          recheckConnection()
          throw new Error(formatSupabaseError(err))
        }
      }
    }

    // 2. Offline / Local fallback access when Supabase is not configured
    const founderSession = {
      access_token: `founder_token_${Date.now()}`,
      user: {
        id: `founder_${Date.now()}`,
        email: cleanEmail,
        user_metadata: {
          name: 'Akshay Jadaun',
          role: 'Founder & Principal',
        },
      },
    }

    setSession(founderSession)
    setUser(founderSession.user)
    if (typeof window !== 'undefined') {
      localStorage.setItem(
        FOUNDER_SESSION_KEY,
        JSON.stringify({ session: founderSession, user: founderSession.user })
      )
    }
    return founderSession
  }, [recheckConnection])

  const logout = useCallback(async () => {
    try {
      const client = getClient()
      if (client) {
        await client.auth.signOut()
      }
    } catch (e) {
      console.warn('Supabase signOut error:', e)
    } finally {
      setSession(null)
      setUser(null)
      if (typeof window !== 'undefined') {
        localStorage.removeItem(FOUNDER_SESSION_KEY)
      }
    }
  }, [])

  const updateAnonKey = useCallback((newKey) => {
    saveSupabaseAnonKey(newKey)
    setAnonKey(getSupabaseAnonKey())
  }, [])

  const updateSupabaseConfig = useCallback((newUrl, newKey) => {
    if (newUrl !== undefined) saveSupabaseUrl(newUrl)
    if (newKey !== undefined) saveSupabaseAnonKey(newKey)
    setSupabaseUrlState(getSupabaseUrl())
    setAnonKey(getSupabaseAnonKey())
  }, [])

  const resetSupabaseConfig = useCallback(() => {
    clearSupabaseConfig()
    setSupabaseUrlState(getSupabaseUrl())
    setAnonKey(getSupabaseAnonKey())
  }, [])

  const projectId = getSupabaseProjectId(supabaseUrl)

  return (
    <AdminAuthContext.Provider
      value={{
        session,
        user,
        isAuthenticated: Boolean(session && user),
        isLoading,
        supabaseUrl,
        anonKey,
        isAnonKeySet: Boolean(anonKey),
        connectionStatus,
        connectionMessage,
        recheckConnection,
        updateAnonKey,
        updateSupabaseConfig,
        resetSupabaseConfig,
        login,
        logout,
        projectId,
        region: SUPABASE_REGION,
      }}
    >
      {children}
    </AdminAuthContext.Provider>
  )
}

export function useAdminAuth() {
  const ctx = useContext(AdminAuthContext)
  if (!ctx) throw new Error('useAdminAuth must be inside AdminAuthProvider')
  return ctx
}
