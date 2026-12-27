import { useEffect, useRef } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useAuth } from './AuthContext'
import { setActiveCompanyId } from '../lib/api'
import { clearAllTenantQueries, clearEmployeeQueries, removeTenantQueries } from '../lib/tenant-query'
import { clearReportDownloadsForCompany } from '../lib/report-downloads'

/**
 * Keeps React Query + local caches isolated per company (P1-C14).
 * On company change: cancel/remove previous tenant queries and clear report history.
 */
export function TenantCacheBridge({ children }: { children: React.ReactNode }) {
  const { admin, adminToken, empToken } = useAuth()
  const qc = useQueryClient()
  const prevCompany = useRef<string | null | undefined>(undefined)

  useEffect(() => {
    const next = admin?.company_id ?? null
    setActiveCompanyId(next)

    if (prevCompany.current !== undefined && prevCompany.current !== next) {
      void qc.cancelQueries({ queryKey: ['tenant', prevCompany.current ?? 'none'] })
      removeTenantQueries(qc, prevCompany.current)
      clearReportDownloadsForCompany(prevCompany.current)
    }
    prevCompany.current = next
  }, [admin?.company_id, qc])

  useEffect(() => {
    if (!adminToken) {
      clearAllTenantQueries(qc)
      setActiveCompanyId(null)
      prevCompany.current = null
    }
  }, [adminToken, qc])

  useEffect(() => {
    if (!empToken) {
      void qc.cancelQueries({ queryKey: ['emp'] })
      clearEmployeeQueries(qc)
    }
  }, [empToken, qc])

  return <>{children}</>
}
