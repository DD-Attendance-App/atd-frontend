import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '../../../auth/AuthContext'
import { apiGet, apiPatch, apiUpload } from '../../../lib/api'
import { tenantQueryKey } from '../../../lib/tenant-query'
import { adminQueryKey } from '../../../lib/android-ui'
import { useMobileChrome } from '../../integration/MobileChromeContext'
import { M3Div, M3Muted } from '../../components/ui-helpers'
import { MobileSettingsSkeleton, MobileErrorBlock } from '../shared/mobile-states'
import { SettingsSubpageBack } from '../shared/SettingsSubpageBack'

type Branding = {
  name: string
  legal_name: string | null
  business_address: string | null
  business_phone: string | null
  business_email: string | null
  tax_id: string | null
  payslip_footer_note: string | null
  logo_signed_url?: string | null
}

export function CompanyBrandingMobileContent() {
  const { adminToken, admin } = useAuth()
  const qc = useQueryClient()
  const [msg, setMsg] = useState('')
  const q = useQuery({
    queryKey: adminQueryKey(admin, 'company-branding'),
    queryFn: () => apiGet<{ branding: Branding }>('/api/admin/company/branding', adminToken!),
    enabled: !!adminToken,
  })
  const b = q.data?.branding
  const [form, setForm] = useState<Partial<Branding>>({})
  const f = { ...b, ...form }

  useMobileChrome({ title: 'Company & payslips', subtitle: 'Logo and business details' })

  const saveMut = useMutation({
    mutationFn: (body: Partial<Branding>) => apiPatch('/api/admin/company/branding', body, adminToken!),
    onSuccess: () => {
      setMsg('Saved.')
      void qc.invalidateQueries({ queryKey: tenantQueryKey(admin?.company_id, 'company-branding') })
    },
    onError: (e: Error) => setMsg(e.message),
  })

  async function onLogo(file: File | undefined) {
    if (!file || !adminToken) return
    const fd = new FormData()
    fd.append('file', file)
    try {
      await apiUpload('/api/admin/company/logo', fd, adminToken)
      setMsg('Logo updated.')
      void q.refetch()
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Logo upload failed')
    }
  }

  if (q.isLoading) return <MobileSettingsSkeleton />
  if (q.error) return <MobileErrorBlock message={(q.error as Error).message} onRetry={() => void q.refetch()} />

  return (
    <>
      <SettingsSubpageBack />
      {msg && <p className={`m3-field-hint${/fail|error/i.test(msg) ? ' m3-field-hint--error' : ' m3-field-hint--ok'}`}>{msg}</p>}
      {b?.logo_signed_url && (
        <img src={b.logo_signed_url} alt="Company logo" style={{ maxHeight: 56, objectFit: 'contain', marginBottom: 12 }} />
      )}
      <div className="m3-field"><label htmlFor="cb-legal">Legal name</label>
        <input id="cb-legal" className="m3-input-row" value={f.legal_name ?? ''} onChange={e => setForm(p => ({ ...p, legal_name: e.target.value }))} /></div>
      <div className="m3-field"><label htmlFor="cb-addr">Business address</label>
        <textarea id="cb-addr" className="m3-input-row" rows={3} value={f.business_address ?? ''} onChange={e => setForm(p => ({ ...p, business_address: e.target.value }))} /></div>
      <div className="m3-field"><label htmlFor="cb-ph">Phone</label>
        <input id="cb-ph" className="m3-input-row" value={f.business_phone ?? ''} onChange={e => setForm(p => ({ ...p, business_phone: e.target.value }))} /></div>
      <div className="m3-field"><label htmlFor="cb-em">Email</label>
        <input id="cb-em" className="m3-input-row" value={f.business_email ?? ''} onChange={e => setForm(p => ({ ...p, business_email: e.target.value }))} /></div>
      <div className="m3-field"><label htmlFor="cb-tax">Tax ID</label>
        <input id="cb-tax" className="m3-input-row" value={f.tax_id ?? ''} onChange={e => setForm(p => ({ ...p, tax_id: e.target.value }))} /></div>
      <div className="m3-field"><label htmlFor="cb-ft">Payslip footer</label>
        <textarea id="cb-ft" className="m3-input-row" rows={2} value={f.payslip_footer_note ?? ''} onChange={e => setForm(p => ({ ...p, payslip_footer_note: e.target.value }))} /></div>
      <div className="m3-field">
        <label htmlFor="cb-logo">Logo (PNG/JPEG, max 512KB)</label>
        <input id="cb-logo" type="file" accept="image/png,image/jpeg,image/webp" onChange={e => void onLogo(e.target.files?.[0])} />
      </div>
      <M3Muted style={{ marginBottom: 12 }}>Shown on generated payslips. Existing payroll amounts are not changed.</M3Muted>
      <button type="button" className="m3-btn m3-btn--primary" disabled={saveMut.isPending} onClick={() => saveMut.mutate(form)}>
        Save business info
      </button>
      <M3Div />
    </>
  )
}
