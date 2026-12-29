import { useQuery } from '@tanstack/react-query'
import { apiGet } from './api'
import { authFeatures, registrationEnabled } from './auth-redirect'

export type AuthCapabilities = {
  registration: boolean
  publicRegistration: boolean
  devRegistration: boolean
  phone: boolean
  google: boolean
}

const fallback: AuthCapabilities = {
  registration: registrationEnabled() || authFeatures.appSignup,
  publicRegistration: authFeatures.publicRegistration,
  devRegistration: import.meta.env.DEV && (import.meta.env.VITE_DEV_REGISTRATION ?? '0') === '1',
  phone: authFeatures.phone,
  google: authFeatures.google,
}

export function useAuthCapabilities(enabled = true) {
  return useQuery({
    queryKey: ['auth', 'capabilities'],
    enabled,
    queryFn: () => apiGet<AuthCapabilities>('/api/auth/capabilities'),
    staleTime: 60_000,
    retry: 1,
    placeholderData: fallback,
  })
}
