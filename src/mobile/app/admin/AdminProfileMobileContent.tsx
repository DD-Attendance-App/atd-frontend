import { useState } from 'react'
import { LogOut } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../../auth/AuthContext'
import { Spinner } from '../../../components/ui'
import { apiPatch } from '../../../lib/api'
import { humanizeApiError } from '../../../lib/humanize-api-error'
import { useMobileChrome } from '../../integration/MobileChromeContext'
import { M3Block, M3Div, M3Muted, M3Row } from '../../components/ui-helpers'

function initials(name?: string | null, email?: string | null) {
  const base = (name || email || 'A').trim()
  const parts = base.split(/\s+/).filter(Boolean)
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase()
  return base.slice(0, 2).toUpperCase()
}

export function AdminProfileMobileContent() {
  const { admin, adminToken, logout, refreshAdminProfile } = useAuth()
  const navigate = useNavigate()
  const [editing, setEditing] = useState(false)
  const [displayName, setDisplayName] = useState(admin?.display_name ?? '')
  const [saveError, setSaveError] = useState('')
  const [saveBusy, setSaveBusy] = useState(false)

  useMobileChrome({ title: 'My profile', subtitle: admin?.email ?? '' })

  async function onSignOut() {
    if (!window.confirm('Sign out of Attivro on this device?')) return
    await logout()
    navigate('/', { replace: true })
  }

  async function onSaveName() {
    setSaveError('')
    const trimmed = displayName.trim()
    if (!trimmed) {
      setSaveError('Display name is required')
      return
    }
    setSaveBusy(true)
    try {
      await apiPatch<{ ok: boolean; display_name: string }>(
        '/api/auth/profile',
        { display_name: trimmed },
        adminToken!,
      )
      await refreshAdminProfile()
      setEditing(false)
    } catch (e) {
      setSaveError(humanizeApiError(e instanceof Error ? e.message : 'Save failed'))
    } finally {
      setSaveBusy(false)
    }
  }

  return (
    <>
      <M3Div className="m3-surface-card" style={{ display: 'flex', gap: 14, alignItems: 'center', marginBottom: 16 }}>
        <M3Div className="m3-avatar" style={{ width: 56, height: 56, fontSize: '1rem' }}>
          {initials(admin?.display_name, admin?.email)}
        </M3Div>
        <M3Block style={{ flex: 1, minWidth: 0 }}>
          {editing ? (
            <>
              <input className="m3-input-row" style={{ width: '100%' }} value={displayName} onChange={e => setDisplayName(e.target.value)} aria-label="Display name" />
              {saveError && <p className="m3-field-hint m3-field-hint--error">{saveError}</p>}
              <M3Row gap={8} style={{ marginTop: 8 }}>
                <button type="button" className="m3-btn m3-btn--primary" style={{ flex: 1 }} disabled={saveBusy} onClick={() => void onSaveName()}>
                  {saveBusy && <Spinner size={14} />} Save
                </button>
                <button type="button" className="m3-btn m3-btn--tonal" onClick={() => { setEditing(false); setDisplayName(admin?.display_name ?? '') }}>Cancel</button>
              </M3Row>
            </>
          ) : (
            <>
              <div style={{ fontWeight: 800, fontSize: '1.125rem' }}>{admin?.display_name || 'Admin'}</div>
              <M3Muted>{admin?.email}</M3Muted>
              <button type="button" className="m3-btn m3-btn--tonal" style={{ marginTop: 10, width: 'auto', minHeight: 40 }} onClick={() => setEditing(true)}>
                Edit name
              </button>
            </>
          )}
        </M3Block>
      </M3Div>
      <M3Muted style={{ marginBottom: 16 }}>Password and email security are managed through your sign-in provider.</M3Muted>
      <button type="button" className="m3-btn m3-btn--tonal" onClick={() => void onSignOut()}>
        <LogOut size={18} /> Sign out
      </button>
    </>
  )
}