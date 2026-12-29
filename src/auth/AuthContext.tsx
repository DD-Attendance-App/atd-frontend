import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { adminQueryKey, androidUi } from '../lib/android-ui'
import { loadAndroidWarehouses } from '../lib/warehouse'
import { ApiError, apiGet, apiPatch, apiPost, setActiveCompanyId } from '../lib/api'
import { humanizeApiError } from '../lib/humanize-api-error'
import { runOncePerToken } from './admin-hydrate-lock'
import { normalizeIndiaPhone } from '../lib/auth-redirect'
import { getAuthRedirectUrl } from '../lib/auth-redirect'
import { isNativeApp } from '../lib/platform'
import { openNativeGoogleOAuth } from '../lib/native-google-oauth'
import { oauthRedirectUrl, supabase, supabaseConfigured } from '../lib/supabase'
import {
  readStoredCompanyId,
  storedCompanyHint,
  writeStoredCompanyId,
} from '../lib/admin-company-preference'
import { readEmployeeCompanyHint, setEmployeeCompanyHint } from '../lib/employee-company-hint'
import { employeeTokenNeedsRefresh } from '../lib/emp-session'

const EMP_TOKEN_KEY = 'atd-emp-token'
/** Optional trusted company hint for kiosk / company-branded employee login (AUTH-01). */
export const EMP_COMPANY_HINT_KEY = 'atd-employee-company-hint'

export type AdminUser = {
  id: string
  email?: string
  role: string
  display_name?: string | null
  is_super_admin?: boolean
  permissions: string[]
  company_id?: string | null
  company_ids?: string[]
  company_role?: string | null
  company_name?: string | null
  email_verified?: boolean
  auth_providers?: string[]
  avatar_url?: string | null
  has_uploaded_avatar?: boolean
  aal?: string | null
}

export type EmployeeUser = {
  id: string
  emp_code: string
  name: string
  role: 'employee'
  company_id?: string | null
  warehouse_name?: string | null
  warehouse?: { id: string; name: string; code?: string } | null
  avatar_url?: string | null
}

type AuthState = {
  loading: boolean
  admin: AdminUser | null
  adminToken: string | null
  employee: EmployeeUser | null
  empToken: string | null
  loginAdmin: (email: string, password: string) => Promise<void>
  registerAdmin: (email: string, password: string, displayName: string) => Promise<void>
  loginWithGoogle: () => Promise<void>
  sendPhoneOtp: (phone: string) => Promise<void>
  verifyPhoneOtp: (phone: string, otp: string) => Promise<void>
  loginEmployee: (emp_code: string, pin: string, company_id?: string) => Promise<void>
  requestPasswordReset: (email: string) => Promise<void>
  updatePassword: (password: string) => Promise<void>
  resendSignupEmail: (email: string) => Promise<void>
  logout: () => Promise<void>
  /** Reload /api/auth/me after profile or workspace changes */
  refreshAdminProfile: () => Promise<void>
  refreshEmployeeProfile: () => Promise<void>
  switchCompany: (companyId: string) => Promise<void>
  switchingWorkspace: boolean
  updateEmployeeProfile: (name: string) => Promise<void>
  /** After OAuth / magic link — profile + /me before routing into /admin */
  bootstrapAdminSession: (accessToken: string) => Promise<void>
}

const AuthContext = createContext<AuthState | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient()
  const [loading, setLoading] = useState(true)
  const [admin, setAdmin] = useState<AdminUser | null>(null)
  const [adminToken, setAdminToken] = useState<string | null>(null)
  const [employee, setEmployee] = useState<EmployeeUser | null>(null)
  const [empToken, setEmpToken] = useState<string | null>(() => localStorage.getItem(EMP_TOKEN_KEY))
  const [switchingWorkspace, setSwitchingWorkspace] = useState(false)
  const switchGeneration = useRef(0)

  const applyAdminCompanyPreference = useCallback((user: AdminUser): AdminUser => {
    const ids = user.company_ids ?? []
    if (ids.length === 1 && ids[0]) writeStoredCompanyId(user.id, ids[0])
    const preferred = readStoredCompanyId(user.id, ids)
    if (preferred) return { ...user, company_id: preferred }
    return user
  }, [])

  const clearEmp = useCallback(() => {
    localStorage.removeItem(EMP_TOKEN_KEY)
    setEmpToken(null)
    setEmployee(null)
  }, [])

  const ensureAdminProfile = useCallback(async (token: string) => {
    try {
      await apiPost<{ ok: boolean }>('/api/auth/bootstrap-profile', {}, token)
    } catch (e) {
      const probe = await apiGet<{ type: string; user: AdminUser }>('/api/auth/me', token).catch(() => null)
      if (probe?.type === 'admin' && probe.user?.id) return
      throw e
    }
    const me = await apiGet<{ type: string; user: AdminUser }>('/api/auth/me', token)
    if (me.type !== 'admin' || !me.user?.id) {
      throw new Error('Profile provisioning failed for authenticated user')
    }
  }, [])

  const hydrateAdmin = useCallback(async (token: string, restoreId?: string) => {
    return runOncePerToken(token, async () => {
      const loadMe = () => apiGet<{
        type: string
        user: AdminUser & { is_super_admin?: boolean }
      }>('/api/auth/me', token)
      // Start only a server-authorized read. The local preference is a hint, never a grant.
      const company = androidUi() && restoreId ? storedCompanyHint(restoreId) : null
      const controller = new AbortController()
      const warehouses = company && !qc.getQueryCache().findAll({ queryKey: ['tenant', company, 'warehouses'] }).length
        ? loadAndroidWarehouses(token, company, controller.signal).then(data => ({ data }), (error: Error) => ({ error }))
        : null
      try {
        const me = await loadMe()
        if (me.type !== 'admin') throw new Error('Not an admin session')
        const user = applyAdminCompanyPreference({
          ...me.user,
          is_super_admin: Boolean(me.user.is_super_admin) || me.user.role === 'super_admin',
        })
        if (company && warehouses && user.id === restoreId && company === user.company_id
          && user.company_ids?.includes(company) && user.permissions?.includes('dashboard:view')) {
          const key = adminQueryKey(user, 'warehouses')
          void qc.fetchQuery({
            queryKey: key,
            queryFn: async ({ signal }) => {
              signal.addEventListener('abort', () => controller.abort(), { once: true })
              const result = await warehouses
              if ('error' in result) throw result.error
              return result.data
            },
            retry: false,
          }).catch(() => undefined)
        } else {
          controller.abort()
        }
        setAdmin(user)
        setAdminToken(token)
        setActiveCompanyId(user.company_id ?? null)
        clearEmp()
      } catch (e) {
        controller.abort()
        if (e instanceof ApiError && (e.status === 403 || /profile missing/i.test(e.message))) {
          await ensureAdminProfile(token)
          const me = await loadMe()
          if (me.type !== 'admin') throw new Error('Not an admin session')
          const user = applyAdminCompanyPreference({
            ...me.user,
            is_super_admin: Boolean(me.user.is_super_admin) || me.user.role === 'super_admin',
          })
          setAdmin(user)
          setAdminToken(token)
          setActiveCompanyId(user.company_id ?? null)
          clearEmp()
          return
        }
        throw e instanceof Error ? new Error(humanizeApiError(e.message)) : e
      }
    })
  }, [clearEmp, ensureAdminProfile, applyAdminCompanyPreference, qc])

  const hydrateEmployee = useCallback(async (token: string) => {
    let active = token
    if (employeeTokenNeedsRefresh(token)) {
      try {
        const refreshed = await apiPost<{ token: string }>('/api/auth/employee/refresh', {}, token)
        if (refreshed.token) active = refreshed.token
      } catch {
        /* Keep the current token; /me still decides whether the session is valid. */
      }
    }
    const me = await apiGet<{ type: string; user: EmployeeUser }>('/api/auth/me', active)
    if (me.type !== 'employee') throw new Error('Not an employee session')
    setEmployee(me.user)
    setEmpToken(active)
    localStorage.setItem(EMP_TOKEN_KEY, active)
    setAdmin(null)
    setAdminToken(null)
  }, [])

  const finishSupabaseSession = useCallback(async (accessToken: string) => {
    await hydrateAdmin(accessToken)
  }, [hydrateAdmin])

  useEffect(() => {
    let cancelled = false
      ; (async () => {
        try {
          if (supabase) {
            const { data } = await supabase.auth.getSession()
            const token = data.session?.access_token
            if (token) {
              await hydrateAdmin(token, data.session?.user.id)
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
      if (event === 'PASSWORD_RECOVERY') {
        return
      }
      if (session?.access_token && (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED' || event === 'INITIAL_SESSION')) {
        try {
          if (event === 'SIGNED_IN') {
            await finishSupabaseSession(session.access_token)
            setLoading(false)
          } else {
            await hydrateAdmin(session.access_token, event === 'INITIAL_SESSION' ? session.user.id : undefined)
          }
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
  }, [hydrateAdmin, hydrateEmployee, clearEmp, finishSupabaseSession])

  const loginAdmin = useCallback(async (email: string, password: string) => {
    if (!supabase || !supabaseConfigured) {
      throw new Error('Supabase is not configured (set VITE_SUPABASE_URL / ANON_KEY)')
    }
    const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) throw new Error(error.message)
    if (!data.session?.access_token) throw new Error('No session returned')
    await finishSupabaseSession(data.session.access_token)
  }, [finishSupabaseSession])

  /** FEXO-style: immediate session after sign-up (requires Supabase "Confirm email" off). */
  const registerAdmin = useCallback(async (
    email: string,
    password: string,
    displayName: string,
  ): Promise<void> => {
    if (!supabase || !supabaseConfigured) {
      throw new Error('Supabase is not configured')
    }
    const name = displayName.trim()
    if (!name) throw new Error('Full name is required')

    const { data, error } = await supabase.auth.signUp({
      email: email.trim().toLowerCase(),
      password,
      options: {
        emailRedirectTo: oauthRedirectUrl('/auth/callback'),
        data: { display_name: name, full_name: name },
      },
    })
    if (error) throw new Error(error.message)

    let accessToken = data.session?.access_token
    if (!accessToken) {
      const signIn = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      })
      if (signIn.error) {
        throw new Error(
          'Account created but no active session. In Supabase → Authentication → Providers → Email, turn OFF "Confirm email" for instant sign-up.',
        )
      }
      accessToken = signIn.data.session?.access_token
    }
    if (!accessToken) {
      throw new Error(
        'Sign-up did not return a session. Disable mandatory email confirmation in Supabase (Email provider → Confirm email OFF).',
      )
    }
    await finishSupabaseSession(accessToken)
  }, [finishSupabaseSession])

  const loginWithGoogle = useCallback(async () => {
    const client = supabase
    if (!client || !supabaseConfigured) {
      throw new Error('Supabase is not configured')
    }
    const redirectTo = oauthRedirectUrl('/auth/callback')
    const oauthOpts = {
      provider: 'google' as const,
      options: {
        redirectTo,
        queryParams: { access_type: 'offline', prompt: 'select_account' },
        skipBrowserRedirect: isNativeApp(),
      },
    }
    if (isNativeApp()) {
      await openNativeGoogleOAuth(async () => {
        const { data, error } = await client.auth.signInWithOAuth(oauthOpts)
        if (error) throw new Error(error.message)
        if (!data.url) throw new Error('Google sign-in did not return a URL. Enable Google in Supabase Auth providers.')
        return { url: data.url }
      })
      return
    }
    const { data, error } = await client.auth.signInWithOAuth({
      ...oauthOpts,
      options: { ...oauthOpts.options, skipBrowserRedirect: false },
    })
    if (error) throw new Error(error.message)
    if (!data.url) throw new Error('Google sign-in did not return a URL. Enable Google in Supabase Auth providers.')
    window.location.assign(data.url)
  }, [])

  const sendPhoneOtp = useCallback(async (phone: string) => {
    if (!supabase || !supabaseConfigured) throw new Error('Supabase is not configured')
    const e164 = normalizeIndiaPhone(phone)
    const { error } = await supabase.auth.signInWithOtp({
      phone: e164,
      options: { shouldCreateUser: true },
    })
    if (error) throw new Error(error.message)
  }, [])

  const verifyPhoneOtp = useCallback(async (phone: string, otp: string) => {
    if (!supabase || !supabaseConfigured) throw new Error('Supabase is not configured')
    const e164 = normalizeIndiaPhone(phone)
    const { data, error } = await supabase.auth.verifyOtp({
      phone: e164,
      token: otp.trim(),
      type: 'sms',
    })
    if (error) throw new Error(error.message)
    if (!data.session?.access_token) throw new Error('No session returned')
    await finishSupabaseSession(data.session.access_token)
  }, [finishSupabaseSession])

  const requestPasswordReset = useCallback(async (email: string) => {
    if (!supabase || !supabaseConfigured) throw new Error('Supabase is not configured')
    const redirectTo = getAuthRedirectUrl('/auth/reset-password')
    const { error } = await supabase.auth.resetPasswordForEmail(email.toLowerCase(), { redirectTo })
    if (error) throw new Error(error.message)
  }, [])

  const resendSignupEmail = useCallback(async (email: string) => {
    if (!supabase || !supabaseConfigured) throw new Error('Supabase is not configured')
    const { error } = await supabase.auth.resend({
      type: 'signup',
      email: email.toLowerCase().trim(),
      options: { emailRedirectTo: oauthRedirectUrl('/auth/callback') },
    })
    if (error) throw new Error(error.message)
  }, [])

  const updatePassword = useCallback(async (password: string) => {
    if (!supabase || !supabaseConfigured) throw new Error('Supabase is not configured')
    const { error } = await supabase.auth.updateUser({ password })
    if (error) throw new Error(error.message)
    const { data: sess } = await supabase.auth.getSession()
    if (sess.session?.access_token) {
      await finishSupabaseSession(sess.session.access_token)
    }
  }, [finishSupabaseSession])

  const loginEmployee = useCallback(async (emp_code: string, pin: string, companyIdOverride?: string) => {
    const hinted = companyIdOverride?.trim() || readEmployeeCompanyHint() || undefined
    const res = await apiPost<{ token: string; employee: EmployeeUser & Record<string, unknown> }>(
      '/api/auth/employee/login',
      { emp_code, pin, ...(hinted ? { company_id: hinted } : {}) },
    )
    const cid = (res.employee.company_id as string | undefined) ?? hinted
    if (cid) setEmployeeCompanyHint(cid)
    await hydrateEmployee(res.token)
  }, [hydrateEmployee])

  const updateEmployeeProfile = useCallback(async (name: string) => {
    const token = empToken ?? localStorage.getItem(EMP_TOKEN_KEY)
    if (!token) throw new Error('Not signed in')
    const res = await apiPatch<{ ok: boolean; name: string; emp_code: string }>(
      '/api/auth/employee/profile',
      { name: name.trim() },
      token,
    )
    setEmployee(prev => (prev ? { ...prev, name: res.name, emp_code: res.emp_code } : prev))
  }, [empToken])

  const refreshAdminProfile = useCallback(async () => {
    const token = adminToken ?? (supabase ? (await supabase.auth.getSession()).data.session?.access_token : null)
    if (!token) return
    const me = await apiGet<{ type: string; user: AdminUser }>('/api/auth/me', token)
    if (me.type !== 'admin') return
    const user = applyAdminCompanyPreference({
      ...me.user,
      is_super_admin: Boolean(me.user.is_super_admin) || me.user.role === 'super_admin',
    })
    setAdmin(user)
    setActiveCompanyId(user.company_id ?? null)
  }, [adminToken, applyAdminCompanyPreference])

  const refreshEmployeeProfile = useCallback(async () => {
    const token = empToken ?? localStorage.getItem(EMP_TOKEN_KEY)
    if (!token) return
    await hydrateEmployee(token)
  }, [empToken, hydrateEmployee])

  useEffect(() => {
    if (!empToken) return
    const refresh = () => {
      if (document.visibilityState === 'visible') void hydrateEmployee(empToken).catch(() => undefined)
    }
    const id = window.setInterval(refresh, 30 * 60 * 1000)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      window.clearInterval(id)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [empToken, hydrateEmployee])

  const switchCompany = useCallback(async (companyId: string) => {
    const current = admin
    const token = adminToken
    if (!current || !token) return
    const ids = current.company_ids ?? []
    if (!ids.includes(companyId) || companyId === current.company_id) return
    const previousId = current.company_id ?? null
    const generation = ++switchGeneration.current
    setSwitchingWorkspace(true)
    writeStoredCompanyId(current.id, companyId)
    setActiveCompanyId(companyId)
    qc.clear()
    try {
      const me = await apiGet<{ type: string; user: AdminUser }>('/api/auth/me', token)
      if (generation !== switchGeneration.current) return
      if (me.type !== 'admin') throw new Error('Not an admin session')
      const user = applyAdminCompanyPreference({
        ...me.user,
        is_super_admin: Boolean(me.user.is_super_admin) || me.user.role === 'super_admin',
      })
      if (user.company_id !== companyId) throw new Error('Workspace switch was not confirmed')
      setAdmin(user)
      setActiveCompanyId(user.company_id ?? null)
    } catch (error) {
      if (generation !== switchGeneration.current) return
      if (previousId) {
        writeStoredCompanyId(current.id, previousId)
        setActiveCompanyId(previousId)
      }
      try {
        const me = await apiGet<{ type: string; user: AdminUser }>('/api/auth/me', token)
        if (generation !== switchGeneration.current) return
        if (me.type === 'admin') {
          const restored = applyAdminCompanyPreference({
            ...me.user,
            is_super_admin: Boolean(me.user.is_super_admin) || me.user.role === 'super_admin',
          })
          setAdmin(restored)
          setActiveCompanyId(restored.company_id ?? null)
        } else {
          setAdmin(current)
        }
      } catch {
        if (generation === switchGeneration.current) setAdmin(current)
      }
      throw error instanceof Error ? error : new Error('Workspace switch failed')
    } finally {
      if (generation === switchGeneration.current) setSwitchingWorkspace(false)
    }
  }, [admin, adminToken, applyAdminCompanyPreference, qc])

  const bootstrapAdminSession = useCallback(async (accessToken: string) => {
    await finishSupabaseSession(accessToken)
    setLoading(false)
  }, [finishSupabaseSession])

  const logout = useCallback(async () => {
    const token = empToken ?? localStorage.getItem(EMP_TOKEN_KEY)
    if (token) {
      try {
        await apiPost('/api/auth/employee/logout', {}, token)
      } catch {
        // Local credentials are still cleared so a failed revoke cannot keep the UI signed in.
      }
    }
    clearEmp()
    setAdmin(null)
    setAdminToken(null)
    setActiveCompanyId(null)
    if (supabase) await supabase.auth.signOut()
  }, [clearEmp, empToken])

  const value = useMemo(
    () => ({
      loading,
      admin,
      adminToken,
      employee,
      empToken,
      loginAdmin,
      registerAdmin,
      loginWithGoogle,
      sendPhoneOtp,
      verifyPhoneOtp,
      loginEmployee,
      requestPasswordReset,
      updatePassword,
      resendSignupEmail,
      logout,
      refreshAdminProfile,
      refreshEmployeeProfile,
      switchCompany,
      switchingWorkspace,
      updateEmployeeProfile,
      bootstrapAdminSession,
    }),
    [
      loading, admin, adminToken, employee, empToken,
      loginAdmin, registerAdmin, loginWithGoogle, sendPhoneOtp, verifyPhoneOtp,
      loginEmployee, requestPasswordReset, updatePassword, resendSignupEmail, logout,
      refreshEmployeeProfile,
      refreshAdminProfile, switchCompany, switchingWorkspace, updateEmployeeProfile, bootstrapAdminSession,
    ],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}

export { useAuth }
