import { useState } from 'react'
import { ArrowLeft, Building2, KeyRound, LogOut, Mail, Pencil, Shield, UserRound } from 'lucide-react'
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
  const [saveOk, setSaveOk] = useState('')
  const googleOn = Boolean(admin?.auth_providers?.includes('google'))
  const role = admin?.company_role || admin?.role || 'admin'

  async function onSignOut() {
    if (!window.confirm('Sign out of Attivro on this device?')) return
    await logout()
    navigate('/', { replace: true })
  }

  async function onSaveName() {
    setSaveError('')
    setSaveOk('')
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
      setSaveOk('Display name updated')
    } catch (e) {
      setSaveError(humanizeApiError(e instanceof Error ? e.message : 'Save failed'))
    } finally {
      setSaveBusy(false)
    }
  }

  return (
    <PageStack className="web-profile">
      <PageSticky>
        <PageHeader
          title="My profile"
          subtitle="Photo, display name, and account security"
          actions={
            <Link to="/admin/settings" className="btn btn--ghost btn--sm">
              <ArrowLeft size={16} /> Settings
            </Link>
          }
        />
      </PageSticky>

      {saveOk && (
        <p className="web-flash web-flash--ok" role="status">{saveOk}</p>
      )}

      <section className="web-profile-hero panel glass-card">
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
          <div className="web-profile-photo">
            <div className="web-profile-photo__ring">
              <span className="web-profile-photo__initials" aria-hidden>
                {initials(admin?.display_name, admin?.email)}
              </span>
            </div>
          </div>
        )}

        <div className="web-profile-hero__main">
          {editing ? (
            <div className="web-profile-edit">
              <label htmlFor="profile-name">Display name</label>
              <input
                id="profile-name"
                className="web-profile-edit__input"
                value={displayName}
                onChange={e => setDisplayName(e.target.value)}
                autoFocus
              />
              {saveError && <p className="field-error" role="alert">{saveError}</p>}
              <div className="web-profile-edit__actions">
                <button
                  type="button"
                  className="btn btn--ghost btn--sm"
                  onClick={() => {
                    setEditing(false)
                    setDisplayName(admin?.display_name ?? '')
                    setSaveError('')
                  }}
                >
                  Cancel
                </button>
                <button type="button" className="btn btn--primary btn--sm" disabled={saveBusy} onClick={() => void onSaveName()}>
                  {saveBusy && <Spinner size={14} />}
                  Save name
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="web-profile-hero__name-row">
                <h2 className="web-profile-hero__name">{admin?.display_name || 'Admin'}</h2>
                <button type="button" className="btn btn--ghost btn--sm" onClick={() => { setEditing(true); setSaveOk('') }}>
                  <Pencil size={14} /> Edit name
                </button>
              </div>
              <p className="web-profile-hero__role">{role}</p>
            </>
          )}

          <dl className="web-profile-meta">
            <div>
              <dt><Mail size={14} /> Email</dt>
              <dd>{admin?.email || '—'}</dd>
            </div>
            <div>
              <dt><UserRound size={14} /> Role</dt>
              <dd>{role}</dd>
            </div>
            {admin?.company_name && (
              <div>
                <dt><Building2 size={14} /> Workspace</dt>
                <dd>{admin.company_name}</dd>
              </div>
            )}
          </dl>
        </div>
      </section>

      <section className="web-profile-card panel glass-card">
        <div className="web-profile-card__head">
          <span className="web-profile-card__icon" aria-hidden><Shield size={18} /></span>
          <div>
            <h3>Account security</h3>
            <p>How you sign in to this workspace</p>
          </div>
        </div>
        <div className="web-profile-sec">
          <div className="web-profile-sec__row">
            <div>
              <strong>Google sign-in</strong>
              <p>{googleOn ? 'Enabled for this account. Manage devices from your Google account.' : 'Not connected. You sign in with email.'}</p>
            </div>
            <span className={`web-pill ${googleOn ? 'web-pill--ok' : 'web-pill--muted'}`}>
              {googleOn ? 'Enabled' : 'Off'}
            </span>
          </div>
          {admin?.email && (
            <div className="web-profile-sec__row">
              <div>
                <strong>Email password</strong>
                <p>
                  {googleOn
                    ? 'You can also set or reset a password for the same email address.'
                    : 'Send a reset link to update your password.'}
                </p>
              </div>
              <Link to="/auth/forgot-password" className="btn btn--secondary btn--sm">
                <KeyRound size={14} /> Send reset email
              </Link>
            </div>
          )}
        </div>
      </section>

      <section className="web-profile-card web-profile-card--danger panel">
        <div className="web-profile-card__head">
          <span className="web-profile-card__icon web-profile-card__icon--danger" aria-hidden>
            <LogOut size={18} />
          </span>
          <div>
            <h3>Sign out</h3>
            <p>Ends this session on the current device only</p>
          </div>
        </div>
        <button type="button" className="btn btn--danger" onClick={() => void onSignOut()}>
          <LogOut size={16} /> Sign out
        </button>
      </section>
    </PageStack>
  )
}
