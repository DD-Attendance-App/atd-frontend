import { useState, type FormEvent } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Building2, CheckCircle2, LogOut, Sparkles } from 'lucide-react'
import { useAuth } from '../../auth/AuthContext'
import { AuthScreenShell } from '../../components/auth/AuthScreenShell'
import { Spinner } from '../../components/ui'
import { useModalNativeBack } from '../../hooks/useModalNativeBack'
import { apiPost } from '../../lib/api'
import { humanizeApiError } from '../../lib/humanize-api-error'
import { useWarehouse } from '../../lib/warehouse'
import { tenantQueryKey } from '../../lib/tenant-query'

export function OnboardingPage() {
  const { adminToken, admin, logout, refreshAdminProfile } = useAuth()
  const { warehouses, loading, setActiveWarehouseId } = useWarehouse()
  const navigate = useNavigate()
  const qc = useQueryClient()
  const [company, setCompany] = useState('')
  const [siteName, setSiteName] = useState('')
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  async function onLogoutConfirm() {
    if (!window.confirm('Sign out before finishing workspace setup?')) return
    await logout()
    navigate('/', { replace: true })
  }

  useModalNativeBack(true, () => {
    void onLogoutConfirm()
  })

  const createMut = useMutation({
    mutationFn: async () => {
      const cleanCode = code.toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 12)
      return apiPost<{ warehouse: { id: string }; company_id?: string | null }>(
        '/api/admin/onboarding/workspace',
        {
          company_name: company.trim(),
          site_name: siteName.trim(),
          code: cleanCode,
        },
        adminToken!,
      )
    },
    onSuccess: async (res) => {
      await refreshAdminProfile()
      await qc.invalidateQueries({ queryKey: tenantQueryKey(admin?.company_id, 'warehouses') })
      if (res.warehouse?.id) setActiveWarehouseId(res.warehouse.id)
      navigate('/admin', { replace: true })
    },
    onError: (e: Error) => setError(humanizeApiError(e.message)),
  })

  if (loading) return null
  if (warehouses.length > 0) return <Navigate to="/admin" replace />

  const displayName = admin?.display_name?.split(' ')[0] ?? admin?.email?.split('@')[0] ?? 'there'

  function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError('')
    const next: Record<string, string> = {}
    if (!company.trim()) next.company = 'Enter your company name'
    if (!siteName.trim()) next.site = 'Enter a name for your first site'
    if (!code.trim()) next.code = 'Enter a short site code (e.g. HQ)'
    setFieldErrors(next)
    if (Object.keys(next).length) return
    createMut.mutate()
  }

  return (
    <AuthScreenShell
      title={`Welcome, ${displayName}`}
      subtitle="Create your company workspace. Only you and people you invite will see this data."
      footer={
        <button type="button" className="linkish" onClick={() => void onLogoutConfirm()}>
          <LogOut size={14} style={{ verticalAlign: 'middle', marginRight: 4 }} />
          Sign out
        </button>
      }
    >
      <ul className="auth-onboard-checklist">
        <li><CheckCircle2 size={16} color="var(--green-primary)" /> Isolated company · fresh employees &amp; attendance</li>
        <li><CheckCircle2 size={16} color="var(--green-primary)" /> You are the owner · add managers later</li>
        <li><CheckCircle2 size={16} color="var(--green-primary)" /> Takes under a minute</li>
      </ul>

      <form onSubmit={onSubmit} noValidate>
        <div className="auth-field">
          <label htmlFor="ob-company">Company name</label>
          <div className={`auth-field__control${fieldErrors.company ? ' is-invalid' : ''}`}>
            <Building2 size={16} aria-hidden />
            <input
              id="ob-company"
              autoFocus
              placeholder="e.g. Acme Logistics"
              value={company}
              onChange={e => { setCompany(e.target.value); if (fieldErrors.company) setFieldErrors(f => ({ ...f, company: '' })) }}
              autoComplete="organization"
            />
          </div>
          {fieldErrors.company && <p className="field-error" role="alert">{fieldErrors.company}</p>}
        </div>
        <div className="auth-field">
          <label htmlFor="ob-site">First site</label>
          <p className="text-muted" style={{ fontSize: '0.75rem', margin: '0 0 6px' }}>
            A location such as a warehouse or head office. You can add more sites later.
          </p>
          <div className={`auth-field__control${fieldErrors.site ? ' is-invalid' : ''}`}>
            <Sparkles size={16} aria-hidden />
            <input
              id="ob-site"
              value={siteName}
              onChange={e => { setSiteName(e.target.value); if (fieldErrors.site) setFieldErrors(f => ({ ...f, site: '' })) }}
              placeholder="e.g. Head Office"
            />
          </div>
          {fieldErrors.site && <p className="field-error" role="alert">{fieldErrors.site}</p>}
        </div>
        <div className="auth-field">
          <label htmlFor="ob-code">Site code</label>
          <p className="text-muted" style={{ fontSize: '0.75rem', margin: '0 0 6px' }}>
            Short ID unique within your company (letters and numbers).
          </p>
          <div className={`auth-field__control${fieldErrors.code ? ' is-invalid' : ''}`}>
            <input
              id="ob-code"
              value={code}
              onChange={e => { setCode(e.target.value.toUpperCase()); if (fieldErrors.code) setFieldErrors(f => ({ ...f, code: '' })) }}
              placeholder="HQ or WH1"
              maxLength={12}
            />
          </div>
          {fieldErrors.code && <p className="field-error" role="alert">{fieldErrors.code}</p>}
        </div>

        {error && <div className="alert alert--danger">{error}</div>}

        <button
          type="submit"
          className={`auth-btn auth-btn--primary${createMut.isPending ? ' is-loading' : ''}`}
          disabled={createMut.isPending}
        >
          {createMut.isPending && <Spinner size={16} />}
          Create workspace
        </button>
      </form>
    </AuthScreenShell>
  )
}