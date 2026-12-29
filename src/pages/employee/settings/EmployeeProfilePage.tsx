import { useState } from 'react'
import { ArrowLeft, LogOut, Pencil } from 'lucide-react'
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

  async function onSignOut() {
    if (!window.confirm('Sign out of Attivro on this device?')) return
    await logout()
    navigate('/', { replace: true })
  }

  async function onSave() {
    setSaveError('')
    const trimmed = name.trim()
    if (!trimmed) {
      setSaveError('Name is required')
      return
    }
    setSaveBusy(true)
    try {
      await updateEmployeeProfile(trimmed)
      setEditing(false)
    } catch (e) {
      setSaveError(humanizeApiError(e instanceof Error ? e.message : 'Save failed'))
    } finally {
      setSaveBusy(false)
    }
  }

  const initials = (employee?.name || 'E').split(/\s+/).map(p => p[0]).join('').slice(0, 2).toUpperCase()

  return (
    <PageStack>
      <PageSticky>
        <PageHeader
          title="My profile"
          actions={
            <Link to="/employee/settings" className="btn btn--ghost btn--sm">
              <ArrowLeft size={16} /> Settings
            </Link>
          }
        />
      </PageSticky>

      <div className="panel glass-card profile-card">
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
          <div className="profile-card__avatar" aria-hidden>{initials}</div>
        )}
        <div className="profile-card__main">
          {editing ? (
            <>
              <label className="sr-only" htmlFor="emp-profile-name">Display name</label>
              <input
                id="emp-profile-name"
                className="profile-card__name-input"
                value={name}
                onChange={e => setName(e.target.value)}
                autoFocus
              />
              {saveError && <p className="field-error" role="alert">{saveError}</p>}
              <div className="profile-card__edit-actions">
                <button type="button" className="btn btn--ghost btn--sm" onClick={() => { setEditing(false); setName(employee?.name ?? '') }}>
                  Cancel
                </button>
                <button type="button" className="btn btn--primary btn--sm" disabled={saveBusy} onClick={() => void onSave()}>
                  {saveBusy && <Spinner size={14} />}
                  Save
                </button>
              </div>
            </>
          ) : (
            <>
              <p className="profile-card__name">{employee?.name}</p>
              <button type="button" className="btn btn--ghost btn--sm profile-card__edit" onClick={() => setEditing(true)}>
                <Pencil size={14} /> Edit name
              </button>
            </>
          )}
          <p className="text-muted">{employee?.emp_code}</p>
          <p className="text-muted" style={{ fontSize: '0.8125rem' }}>Employee · PIN login</p>
          <p className="text-muted" style={{ fontSize: '0.8125rem', marginTop: 8 }}>
            Employee code and PIN are managed by your site administrator.
          </p>
        </div>
      </div>

      <button type="button" className="btn btn--danger" onClick={() => void onSignOut()}>
        <LogOut size={16} /> Sign out
      </button>
    </PageStack>
  )
}