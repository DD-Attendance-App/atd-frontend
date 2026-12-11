import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { apiGet, apiPost } from '../lib/api'
import { supabase, supabaseConfigured } from '../lib/supabase'

const EMP_TOKEN_KEY = 'atd-emp-token'

export type AdminUser = {
  id: string
  email?: string
  role: string
  display_name?: string | null
  permissions: string[]
}

export type EmployeeUser = {
  id: string
  emp_code: string
  name: string
  role: 'employee'
}

type AuthState = {
  loading: boolean
  admin: AdminUser | null
  adminToken: string | null
  employee: EmployeeUser | null
  empToken: string | null
  loginAdmin: (email: string, password: string) => Promise<void>
  loginEmployee: (emp_code: string, pin: string) => Promise<void>
  logout: () => Promise<void>
}

const AuthContext = createContext<AuthState | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [loading, setLoading] = useState(true)
  const [admin, setAdmin] = useState<AdminUser | null>(null)
  const [adminToken, setAdminToken] = useState<string | null>(null)
  const [employee, setEmployee] = useState<EmployeeUser | null>(null)
  const [empToken, setEmpToken] = useState<string | null>(() => localStorage.getItem(EMP_TOKEN_KEY))

  const clearEmp = useCallback(() => {
    localStorage.removeItem(EMP_TOKEN_KEY)
    setEmpToken(null)
    setEmployee(null)
  }, [])

  const hydrateAdmin = useCallback(async (token: string) => {
    const me = await apiGet<{ type: string; user: AdminUser }>('/api/auth/me', token)
    if (me.type !== 'admin') throw new Error('Not an admin session')
    setAdmin(me.user)
    setAdminToken(token)
    clearEmp()
  }, [clearEmp])

  const hydrateEmployee = useCallback(async (token: string) => {
    const me = await apiGet<{ type: string; user: EmployeeUser }>('/api/auth/me', token)
    if (me.type !== 'employee') throw new Error('Not an employee session')
    setEmployee(me.user)
    setEmpToken(token)
    localStorage.setItem(EMP_TOKEN_KEY, token)
    setAdmin(null)
    setAdminToken(null)
  }, [])

  useEffect(() => {
    let cancelled = false
      ; (async () => {
        try {
          if (supabase) {
            const { data } = await supabase.auth.getSession()
            const token = data.session?.access_token
            if (token) {
              await hydrateAdmin(token)
              if (!cancelled) setLoading(false)
              return
            }
          }
          const saved = localStorage.getItem(EMP_TOKEN_KEY)
          if (saved) {
            await hydrateEmployee(saved)
          }
        } catch {
          clearEmp()
          if (supabase) await supabase.auth.signOut().catch(() => undefined)
        } finally {
          if (!cancelled) setLoading(false)
        }
      })()

    if (!supabase) return () => { cancelled = true }
    const { data: sub } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (event === 'SIGNED_OUT') {
        setAdmin(null)
        setAdminToken(null)
        return
      }
      if (session?.access_token) {
        try {
          await hydrateAdmin(session.access_token)
        } catch {
          setAdmin(null)
          setAdminToken(null)
        }
      }
    })
    return () => {
      cancelled = true
      sub.subscription.unsubscribe()
    }
  }, [hydrateAdmin, hydrateEmployee, clearEmp])

  const loginAdmin = useCallback(async (email: string, password: string) => {
    if (!supabase || !supabaseConfigured) {
      throw new Error('Supabase is not configured (set VITE_SUPABASE_URL / ANON_KEY)')
    }
    const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) throw new Error(error.message)
    if (!data.session?.access_token) throw new Error('No session returned')
    await hydrateAdmin(data.session.access_token)
  }, [hydrateAdmin])

  const loginEmployee = useCallback(async (emp_code: string, pin: string) => {
    const res = await apiPost<{ token: string; employee: EmployeeUser & Record<string, unknown> }>(
      '/api/auth/employee/login',
      { emp_code, pin },
    )
    await hydrateEmployee(res.token)
  }, [hydrateEmployee])

  const logout = useCallback(async () => {
    clearEmp()
    setAdmin(null)
    setAdminToken(null)
    if (supabase) await supabase.auth.signOut()
  }, [clearEmp])

  const value = useMemo(
    () => ({
      loading,
      admin,
      adminToken,
      employee,
      empToken,
      loginAdmin,
      loginEmployee,
      logout,
    }),
    [loading, admin, adminToken, employee, empToken, loginAdmin, loginEmployee, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}

export { useAuth }
