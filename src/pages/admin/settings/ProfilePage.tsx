import { useState } from 'react'
import { ArrowLeft, LogOut, Pencil } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../../auth/AuthContext'
import { PageHeader, PageStack, PageSticky, Spinner } from '../../../components/ui'
import { apiPatch } from '../../../lib/api'
import { humanizeApiError } from '../../../lib/humanize-api-error'
import { NativePageSwitch } from '../../../mobile/integration/NativePageSwitch'
import { AdminProfileMobileContent } from '../../../mobile/app/admin/AdminProfileMobileContent'
import { DesktopProfilePhoto } from '../../../components/DesktopProfilePhoto'

function initials(name?: string | null, email?: string | null) {
  const base = (name || email || 'A').trim()
  const parts = base.split(/\s+/).filter(Boolean)
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase()
  return base.slice(0, 2).toUpperCase()
}

export function AdminProfilePage() {
  return <NativePageSwitch mobile={AdminProfileMobileContent} desktop={AdminProfilePageDesktop} />
}

function AdminProfilePageDesktop() {
  const { admin, adminToken, logout, refreshAdminProfile } = useAuth()
  const navigate = useNavigate()
  const [editing, setEditing] = useState(false)
  const [displayName, setDisplayName] = useState(admin?.display_name ?? '')
  const [saveError, setSaveError] = useState('')
  const [saveBusy, setSaveBusy] = useState(false)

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
    <PageStack>
      <PageSticky>
        <PageHeader
          title="My profile"
          actions={
            <Link to="/admin/settings" className="btn btn--ghost btn--sm">
              <ArrowLeft size={16} /> Settings
            </Link>
          }
        />
      </PageSticky>

      <div className="panel glass-card profile-card">
        {adminToken ? (
          <DesktopProfilePhoto
            token={adminToken}
            photoUrl={admin?.avatar_url}
            initials={initials(admin?.display_name, admin?.email)}
            uploadPath="/api/auth/profile/avatar"
            deletePath="/api/auth/profile/avatar"
            onDone={refreshAdminProfile}
          />
        ) : (
          <div className="profile-card__avatar" aria-hidden>
            {initials(admin?.display_name, admin?.email)}
          </div>
        )}
        <div className="profile-card__main">
          {editing ? (
            <>
              <label className="sr-only" htmlFor="profile-name">Display name</label>
              <input
                id="profile-name"
                className="profile-card__name-input"
                value={displayName}
                onChange={e => setDisplayName(e.target.value)}
                autoFocus
              />
              {saveError && <p className="field-error" role="alert">{saveError}</p>}
              <div className="profile-card__edit-actions">
                <button type="button" className="btn btn--ghost btn--sm" onClick={() => { setEditing(false); setDisplayName(admin?.display_name ?? '') }}>
                  Cancel
                </button>
                <button type="button" className="btn btn--primary btn--sm" disabled={saveBusy} onClick={() => void onSaveName()}>
                  {saveBusy && <Spinner size={14} />}
                  Save
                </button>
              </div>
            </>
          ) : (
            <>
              <p className="profile-card__name">{admin?.display_name || 'Admin'}</p>
              <button type="button" className="btn btn--ghost btn--sm profile-card__edit" onClick={() => setEditing(true)}>
                <Pencil size={14} /> Edit name
              </button>
            </>
          )}
          <p className="text-muted">{admin?.email || '—'}</p>
          <p className="text-muted" style={{ fontSize: '0.8125rem' }}>
            Role: {admin?.company_role || admin?.role || 'admin'}
          </p>
          {admin?.company_name && (
            <p className="text-muted" style={{ fontSize: '0.8125rem' }}>
              Workspace: {admin.company_name}
            </p>
          )}
        </div>
      </div>

      <div className="panel">
        <div className="panel__body">
          <h3 className="panel__title" style={{ marginTop: 0 }}>Account security</h3>
          {admin?.auth_providers?.includes('google') && (
            <p className="text-muted" style={{ marginBottom: 12 }}>
              Google sign-in is enabled for this account. Use Google account security settings to manage access.
            </p>
          )}
          {admin?.email && (
            <p className="text-muted" style={{ marginBottom: 12 }}>
              {admin.auth_providers?.includes('google')
                ? 'You can also set or reset an email password for the same address.'
                : 'Update your password via email.'}
            </p>
          )}
          {admin?.email && (
            <Link to="/auth/forgot-password" className="btn btn--secondary btn--sm">
              Send password reset email
            </Link>
          )}
        </div>
      </div>

      <button type="button" className="btn btn--danger" onClick={() => void onSignOut()}>
        <LogOut size={16} /> Sign out
      </button>
    </PageStack>
  )
}