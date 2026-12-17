import { useState, type FormEvent } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Building2, CalendarCheck, CheckCircle2, LogOut, Sparkles } from 'lucide-react'
import { useAuth } from '../../auth/AuthContext'
import { Spinner } from '../../components/ui'
import { apiPost } from '../../lib/api'
import { humanizeApiError } from '../../lib/humanize-api-error'
import { useWarehouse } from '../../lib/warehouse'
import { tenantQueryKey } from '../../lib/tenant-query'

export function OnboardingPage() {
  const { adminToken, admin, logout } = useAuth()
  const { warehouses, loading, setActiveWarehouseId } = useWarehouse()
  const navigate = useNavigate()
  const qc = useQueryClient()
  const [company, setCompany] = useState('')
  const [siteName, setSiteName] = useState('')
  const [code, setCode] = useState('')
  const [error, setError] = useState('')

  const createMut = useMutation({
    mutationFn: async () => {
      const cleanCode = code.toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 12) || 'HQ'
      const name = siteName.trim() || company.trim() || 'Head Office'
      return apiPost<{ warehouse: { id: string }; company_id?: string | null }>(
        '/api/admin/onboarding/workspace',
        {
          company_name: company.trim() || name,
          site_name: name,
          code: cleanCode,
        },
        adminToken!,
      )
    },
    onSuccess: async (res) => {
      await qc.invalidateQueries({ queryKey: tenantQueryKey(admin?.company_id, 'warehouses') })
      if (res.warehouse?.id) setActiveWarehouseId(res.warehouse.id)
      navigate('/admin', { replace: true })
    },
    onError: (e: Error) => setError(humanizeApiError(e.message)),
  })

  if (loading) return null

  if (warehouses.length > 0) return <Navigate to="/admin" replace />

  const displayName = admin?.display_name?.split(' ')[0] ?? admin?.email?.split('@')[0] ?? 'there'

  async function onLogout() {
    await logout()
    navigate('/', { replace: true })
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError('')
    if (!company.trim()) {
      setError('Enter your company name')
      return
    }
    if (!siteName.trim()) {
      setError('Enter a name for your first site')
      return
    }
    if (!code.trim()) {
      setError('Enter a short site code (e.g. HQ or WH1)')
      return
    }
    createMut.mutate()
  }

  return (
    <div className="onboard-overlay" role="dialog" aria-modal="true" aria-labelledby="onboard-title">
      <div className="onboard-overlay__backdrop" aria-hidden />

      <header className="onboard-overlay__top">
        <div className="onboard-overlay__brand">
          <div className="onboard-overlay__logo"><CalendarCheck size={18} /></div>
          <span>Attivro</span>
        </div>
        <button type="button" className="btn btn--ghost btn--sm" onClick={onLogout}>
          <LogOut size={16} /> Sign out
        </button>
      </header>

      <div className="onboard-overlay__center">
        <div className="onboard-dialog glass-card">
          <div className="onboard-dialog__hero">
            <div className="onboard-dialog__icon"><Sparkles size={22} /></div>
            <div>
              <h1 id="onboard-title" className="onboard-dialog__title">Welcome, {displayName}</h1>
              <p className="onboard-dialog__lead">
                Create your company workspace. Only you and people you invite will see this data.
              </p>
            </div>
          </div>

          <ul className="onboard-dialog__checklist">
            <li><CheckCircle2 size={16} /> Isolated company · fresh employees &amp; attendance</li>
            <li><CheckCircle2 size={16} /> You are the owner · add managers later</li>
            <li><CheckCircle2 size={16} /> Takes under a minute</li>
          </ul>

          <form onSubmit={onSubmit} className="onboard-dialog__form">
            <div className="field">
              <label htmlFor="ob-company">Company name</label>
              <div className="login-fexo__input-wrap">
                <Building2 size={16} className="login-fexo__input-icon" />
                <input
                  id="ob-company"
                  required
                  autoFocus
                  placeholder="e.g. Acme Logistics"
                  value={company}
                  onChange={e => setCompany(e.target.value)}
                  autoComplete="organization"
                />
              </div>
            </div>
            <div className="onboard-dialog__row">
              <div className="field">
                <label htmlFor="ob-site">First site</label>
                <p className="text-muted" style={{ fontSize: '0.75rem', margin: '0 0 6px' }}>
                  A location such as a warehouse or head office. You can add more sites later.
                </p>
                <input
                  id="ob-site"
                  required
                  value={siteName}
                  onChange={e => setSiteName(e.target.value)}
                  placeholder="e.g. Head Office"
                />
              </div>
              <div className="field">
                <label htmlFor="ob-code">Site code</label>
                <p className="text-muted" style={{ fontSize: '0.75rem', margin: '0 0 6px' }}>
                  Short unique ID within your company (letters and numbers).
                </p>
                <input
                  id="ob-code"
                  required
                  value={code}
                  onChange={e => setCode(e.target.value.toUpperCase())}
                  placeholder="e.g. HQ or WH1"
                  maxLength={12}
                />
              </div>
            </div>

            {error && <div className="alert alert--danger">{error}</div>}

            <button
              type="submit"
              className={`btn btn--primary onboard-dialog__submit${createMut.isPending ? ' is-loading' : ''}`}
              disabled={createMut.isPending}
            >
              {createMut.isPending && <Spinner size={16} />}
              Create workspace
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}