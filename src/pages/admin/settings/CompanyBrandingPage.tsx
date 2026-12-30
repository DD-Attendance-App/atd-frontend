import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '../../../auth/AuthContext'
import { apiGet, apiPatch } from '../../../lib/api'
import { tenantQueryKey } from '../../../lib/tenant-query'
import { SettingsBackLink } from '../../../components/settings/SettingsBackLink'
import { Alert, LoadingState, PageHeader, PageStack, PageSticky } from '../../../components/ui'
import { NativePageSwitch } from '../../../mobile/integration/NativePageSwitch'
import { CompanyBrandingMobileContent } from '../../../mobile/app/admin/CompanyBrandingMobileContent'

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

export function CompanyBrandingPage() {
  return <NativePageSwitch mobile={CompanyBrandingMobileContent} desktop={CompanyBrandingDesktop} />
}

function CompanyBrandingDesktop() {
  const { adminToken, admin } = useAuth()
  const qc = useQueryClient()
  const [msg, setMsg] = useState('')
  const q = useQuery({
    queryKey: tenantQueryKey(admin?.company_id, 'company-branding'),
    queryFn: () => apiGet<{ branding: Branding }>('/api/admin/company/branding', adminToken!),
    enabled: !!adminToken,
  })
  const b = q.data?.branding
  const [form, setForm] = useState<Partial<Branding>>({})

  const saveMut = useMutation({
    mutationFn: (body: Partial<Branding>) => apiPatch('/api/admin/company/branding', body, adminToken!),
    onSuccess: () => {
      setMsg('Saved.')
      void qc.invalidateQueries({ queryKey: tenantQueryKey(admin?.company_id, 'company-branding') })
    },
    onError: (e: Error) => setMsg(e.message),
  })

  async function onLogo(ev: React.ChangeEvent<HTMLInputElement>) {
    const file = ev.target.files?.[0]
    if (!file || !adminToken) return
    const fd = new FormData()
    fd.append('file', file)
    const res = await fetch(`${import.meta.env.VITE_API_URL ?? ''}/api/admin/company/logo`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}`, ...(admin?.company_id ? { 'X-Company-Id': admin.company_id } : {}) },
      body: fd,
    })
    if (!res.ok) { setMsg(await res.text()); return }
    setMsg('Logo updated.')
    void q.refetch()
  }

  if (q.isLoading) return <LoadingState label="Loading…" />
  const f = { ...b, ...form }

  return (
    <PageStack>
      <PageSticky>
        <PageHeader
          title="Company & payslips"
          subtitle="Branding on PDF payslips"
          actions={<SettingsBackLink to="/admin/settings" />}
        />
      </PageSticky>
      {msg && <Alert variant={/fail|error/i.test(msg) ? 'danger' : 'ok'}>{msg}</Alert>}
      {b?.logo_signed_url && <img src={b.logo_signed_url} alt="Logo" style={{ maxHeight: 64, objectFit: 'contain' }} />}
      <div className="panel glass-card panel__body settings-form-panel" style={{ display: 'grid', gap: 12, maxWidth: 640 }}>
        <label className="field"><span>Legal name</span>
          <input value={f.legal_name ?? ''} onChange={e => setForm(p => ({ ...p, legal_name: e.target.value }))} /></label>
        <label className="field"><span>Business address</span>
          <textarea value={f.business_address ?? ''} rows={3} onChange={e => setForm(p => ({ ...p, business_address: e.target.value }))} /></label>
        <label className="field"><span>Phone</span>
          <input value={f.business_phone ?? ''} onChange={e => setForm(p => ({ ...p, business_phone: e.target.value }))} /></label>
        <label className="field"><span>Email</span>
          <input value={f.business_email ?? ''} onChange={e => setForm(p => ({ ...p, business_email: e.target.value }))} /></label>
        <label className="field"><span>Tax ID</span>
          <input value={f.tax_id ?? ''} onChange={e => setForm(p => ({ ...p, tax_id: e.target.value }))} /></label>
        <label className="field"><span>Payslip footer</span>
          <textarea value={f.payslip_footer_note ?? ''} rows={2} onChange={e => setForm(p => ({ ...p, payslip_footer_note: e.target.value }))} /></label>
        <label className="field"><span>Logo (PNG/JPEG, max 512KB)</span>
          <input type="file" accept="image/png,image/jpeg,image/webp" onChange={e => void onLogo(e)} /></label>
        <button type="button" className="btn btn--primary" onClick={() => saveMut.mutate(form)}>Save business info</button>
      </div>
    </PageStack>
  )
}