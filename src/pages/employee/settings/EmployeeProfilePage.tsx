import { useState } from 'react'
import { ArrowLeft, Hash, KeyRound, LogOut, Pencil, UserRound } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../../auth/AuthContext'
import { PageHeader, PageStack, PageSticky, Spinner } from '../../../components/ui'
import { humanizeApiError } from '../../../lib/humanize-api-error'

import { NativePageSwitch } from '../../../mobile/integration/NativePageSwitch'
import { EmployeeProfileMobileContent } from '../../../mobile/app/employee/EmployeeProfileMobileContent'
import { DesktopProfilePhoto } from '../../../components/DesktopProfilePhoto'

export function EmployeeProfilePage() {
  return <NativePageSwitch mobile={EmployeeProfileMobileContent} desktop={EmployeeProfilePageDesktop} />
}

function EmployeeProfilePageDesktop() {
  const { employee, empToken, logout, updateEmployeeProfile, refreshEmployeeProfile } = useAuth()
  const navigate = useNavigate()
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState(employee?.name ?? '')
  const [saveError, setSaveError] = useState('')
  const [saveBusy, setSaveBusy] = useState(false)
  const [saveOk, setSaveOk] = useState('')

  async function onSignOut() {
    if (!window.confirm('Sign out of Attivro on this device?')) return
    await logout()
    navigate('/', { replace: true })
  }

  async function onSave() {
    setSaveError('')
    setSaveOk('')
    const trimmed = name.trim()
    if (!trimmed) {
      setSaveError('Name is required')
      return
    }
    setSaveBusy(true)
    try {
      await updateEmployeeProfile(trimmed)
      setEditing(false)
      setSaveOk('Name updated')
    } catch (e) {
      setSaveError(humanizeApiError(e instanceof Error ? e.message : 'Save failed'))
    } finally {
      setSaveBusy(false)
    }
  }

  const initials = (employee?.name || 'E').split(/\s+/).map(p => p[0]).join('').slice(0, 2).toUpperCase()

  return (
    <PageStack className="web-profile">
      <PageSticky>
        <PageHeader
          title="My profile"
          subtitle="Photo and display name"
          actions={
            <Link to="/employee/settings" className="btn btn--ghost btn--sm">
              <ArrowLeft size={16} /> Settings
            </Link>
          }
        />
      </PageSticky>

      {saveOk && (
        <p className="web-flash web-flash--ok" role="status">{saveOk}</p>
      )}

      <section className="web-profile-hero panel glass-card">
        {empToken ? (
          <DesktopProfilePhoto
            token={empToken}
            photoUrl={employee?.avatar_url}
            initials={initials}
            uploadPath="/api/auth/employee/profile/avatar"
            deletePath="/api/auth/employee/profile/avatar"
            onDone={refreshEmployeeProfile}
          />
        ) : (
          <div className="web-profile-photo">
            <div className="web-profile-photo__ring">
              <span className="web-profile-photo__initials" aria-hidden>{initials}</span>
            </div>
          </div>
        )}
        <div className="web-profile-hero__main">
          {editing ? (
            <div className="web-profile-edit">
              <label htmlFor="emp-profile-name">Display name</label>
              <input
                id="emp-profile-name"
                className="web-profile-edit__input"
                value={name}
                onChange={e => setName(e.target.value)}
                autoFocus
              />
              {saveError && <p className="field-error" role="alert">{saveError}</p>}
              <div className="web-profile-edit__actions">
                <button type="button" className="btn btn--ghost btn--sm" onClick={() => { setEditing(false); setName(employee?.name ?? ''); setSaveError('') }}>
                  Cancel
                </button>
                <button type="button" className="btn btn--primary btn--sm" disabled={saveBusy} onClick={() => void onSave()}>
                  {saveBusy && <Spinner size={14} />}
                  Save name
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="web-profile-hero__name-row">
                <h2 className="web-profile-hero__name">{employee?.name}</h2>
                <button type="button" className="btn btn--ghost btn--sm" onClick={() => { setEditing(true); setSaveOk('') }}>
                  <Pencil size={14} /> Edit name
                </button>
              </div>
              <p className="web-profile-hero__role">Employee</p>
            </>
          )}
          <dl className="web-profile-meta">
            <div>
              <dt><Hash size={14} /> Employee code</dt>
              <dd>{employee?.emp_code || '—'}</dd>
            </div>
            <div>
              <dt><UserRound size={14} /> Sign-in</dt>
              <dd>PIN login</dd>
            </div>
          </dl>
        </div>
      </section>

      <section className="web-profile-card panel glass-card">
        <div className="web-profile-card__head">
          <span className="web-profile-card__icon" aria-hidden><KeyRound size={18} /></span>
          <div>
            <h3>Login PIN</h3>
            <p>Employee code and PIN are managed by your site administrator.</p>
          </div>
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
