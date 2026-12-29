import { useState } from 'react'
import { BadgeCheck, LogOut, Palette, Pencil, ShieldCheck } from 'lucide-react'
import { Action, androidUi, Card, Notice, RowLink, Section } from '../../ui/Android'
import { M3Avatar } from '../../ui/M3Avatar'
import { M3BottomSheet } from '../../ui/M3BottomSheet'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../../auth/AuthContext'
import { Spinner } from '../../../components/ui'
import { apiPatch } from '../../../lib/api'
import { humanizeApiError } from '../../../lib/humanize-api-error'
import { useTheme } from '../../../lib/theme'
import { useMobileChrome } from '../../integration/MobileChromeContext'
import { M3Row } from '../../components/ui-helpers'
import { friendlyPermissionList, groupedPermissions } from '../../ui/permission-labels'
import {
  ProfileDetailRow,
  ProfileHero,
  ProfilePhotoSheet,
  ProfilePrefLink,
  ProfileSection,
  ProfileSignOutBlock,
  formatRoleLabel,
  profileInitials,
} from '../shared/ProfileMobileBlocks'

function permissionSummary(admin: { is_super_admin?: boolean; permissions: string[] }) {
  if (admin.is_super_admin) return 'Owner · Full access'
  return friendlyPermissionList(admin.permissions ?? [])
}

export function AdminProfileMobileContent() {
  const { admin, adminToken, logout, refreshAdminProfile } = useAuth()
  const { theme, density, textScale } = useTheme()
  const navigate = useNavigate()
  const [editing, setEditing] = useState(false)
  const [displayName, setDisplayName] = useState(admin?.display_name ?? '')
  const [saveError, setSaveError] = useState('')
  const [saveBusy, setSaveBusy] = useState(false)
  const [photoOpen, setPhotoOpen] = useState(false)

  useMobileChrome({ title: 'My profile', subtitle: admin?.company_name ?? admin?.email ?? '' })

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

  const roleLabel = admin?.is_super_admin
    ? 'Platform super admin'
    : formatRoleLabel(admin?.company_role ?? admin?.role)

  const providers = (admin?.auth_providers?.length ? admin.auth_providers.join(', ') : 'Email & password')

  const photo = adminToken && (
    <ProfilePhotoSheet
      open={photoOpen}
      onClose={() => setPhotoOpen(false)}
      token={adminToken}
      uploadPath="/api/auth/profile/avatar"
      deletePath="/api/auth/profile/avatar"
      hasUploaded={admin?.has_uploaded_avatar}
      onDone={refreshAdminProfile}
    />
  )

  if (androidUi()) {
    const permissions = groupedPermissions(admin?.permissions ?? [])
    const cancel = () => {
      if (saveBusy) return
      setEditing(false)
      setSaveError('')
      setDisplayName(admin?.display_name ?? '')
    }
    return (
      <div className="at-page at-profile">
        <Card className="at-profile-head">
          <M3Avatar initials={profileInitials(admin?.display_name, admin?.email)} src={admin?.avatar_url}
            size={64} editable onEdit={() => setPhotoOpen(true)} />
          <div className="at-copy">
            <strong>{admin?.display_name || 'Administrator'}</strong>
            <small>{roleLabel}</small>
            <small>{admin?.email_verified ? 'Verified account' : 'Unverified'}</small>
          </div>
          <Action icon={Pencil} tone="plain" aria-label="Edit profile" onClick={() => setEditing(true)} />
        </Card>
        <Section title="Account & organization">
          <Card className="at-list">
            <div className="at-row"><span className="at-caption">Email</span><span>{admin?.email || '—'}</span></div>
            <div className="at-row"><span className="at-caption">Company</span><span>{admin?.company_name || '—'}</span></div>
            <div className="at-row"><span className="at-caption">Role</span><span>{roleLabel}</span></div>
          </Card>
        </Section>
        <Section title="Role & permissions">
          <Card className="at-list">
            <details className="at-permissions">
              <summary><ShieldCheck size={20} /> {admin?.is_super_admin ? 'Full access' : `${permissions.length} work areas`}</summary>
              {permissions.map(({ label, actions }) => (
                <div key={label} className="at-line"><strong>{label}</strong><span>{actions.join(' · ')}</span></div>
              ))}
              {!permissions.length && <p>{admin?.is_super_admin ? 'Platform super admin' : 'Standard admin access'}</p>}
            </details>
          </Card>
        </Section>
        <Section title="Preferences & security">
          <Card className="at-list">
            <RowLink to="/admin/appearance" icon={Palette}>Appearance<small>{theme} theme · {density} · {textScale} text</small></RowLink>
            <div className="at-row"><span className="at-caption">Sign-in</span><span>{providers}</span></div>
            <div className="at-row"><span className="at-caption">Email verified</span>
              <span>{admin?.email_verified ? <><BadgeCheck size={17} /> Yes</> : 'Pending'}</span></div>
          </Card>
        </Section>
        <Action icon={LogOut} tone="danger" onClick={onSignOut}>Sign out</Action>
        {editing && <M3BottomSheet title="Edit profile" onClose={cancel}
          footer={<><Action onClick={cancel} disabled={saveBusy}>Cancel</Action>
            <Action tone="primary" disabled={saveBusy} onClick={onSaveName}>{saveBusy ? 'Saving...' : 'Save'}</Action></>}>
          <div className="at-page at-form">
            <label className="field">Display name
              <input value={displayName} onChange={e => setDisplayName(e.target.value)} disabled={saveBusy} />
            </label>
            {saveError && <Notice message={saveError} />}
          </div>
        </M3BottomSheet>}
        {photo}
      </div>
    )
  }

  return (
    <>
      <ProfileHero
        initials={profileInitials(admin?.display_name, admin?.email)}
        name={admin?.display_name || 'Administrator'}
        subtitle={roleLabel}
        badge={admin?.email_verified ? 'Verified account' : 'Unverified'}
        photoUrl={admin?.avatar_url}
        onChangePhoto={() => setPhotoOpen(true)}
      >
        {editing ? (
          <>
            <input
              className="m3-input-row"
              style={{ width: '100%', marginTop: 10 }}
              value={displayName}
              onChange={e => setDisplayName(e.target.value)}
              aria-label="Display name"
            />
            {saveError && <p className="m3-field-hint m3-field-hint--error">{saveError}</p>}
            <M3Row gap={8} style={{ marginTop: 8 }}>
              <button type="button" className="m3-btn m3-btn--primary" style={{ flex: 1 }} disabled={saveBusy} onClick={() => void onSaveName()}>
                {saveBusy && <Spinner size={14} />} Save
              </button>
              <button type="button" className="m3-btn m3-btn--tonal" style={{ width: 'auto' }} onClick={() => { setEditing(false); setDisplayName(admin?.display_name ?? '') }}>Cancel</button>
            </M3Row>
          </>
        ) : (
          <button type="button" className="m3-btn m3-btn--tonal" style={{ marginTop: 10, width: 'auto', minHeight: 40 }} onClick={() => setEditing(true)}>
            Edit profile
          </button>
        )}
      </ProfileHero>

      <ProfileSection title="Account & organization">
        <ProfileDetailRow label="Email" value={admin?.email ?? '—'} />
        <ProfileDetailRow label="Company" value={admin?.company_name ?? '—'} />
        <ProfileDetailRow label="Role" value={roleLabel} />
      </ProfileSection>

      <ProfileSection title="Role & permissions">
        <ProfileDetailRow label="Access" value={admin ? permissionSummary(admin) : '—'} />
      </ProfileSection>

      <ProfileSection title="Preferences & security">
        <ProfilePrefLink to="/admin/appearance" icon={<Palette size={18} />} title="Appearance" description={`Theme: ${theme} · ${density} · text ${textScale}`} />
        <ProfileDetailRow label="Sign-in" value={providers} />
        <ProfileDetailRow label="Email verified" value={admin?.email_verified ? 'Yes' : 'Pending'} />
      </ProfileSection>

      <ProfileSignOutBlock onSignOut={onSignOut} />

      {photo}
    </>
  )
}
