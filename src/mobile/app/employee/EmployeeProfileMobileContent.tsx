import { useState } from 'react'
import { Info, Palette } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../../auth/AuthContext'
import { useTheme } from '../../../lib/theme'
import { useMobileChrome } from '../../integration/MobileChromeContext'
import {
  ProfileDetailRow,
  ProfileHero,
  ProfilePhotoSheet,
  ProfilePrefLink,
  ProfileSection,
  ProfileSignOutBlock,
  profileInitials,
} from '../shared/ProfileMobileBlocks'

export function EmployeeProfileMobileContent() {
  const { employee, empToken, logout, refreshEmployeeProfile } = useAuth()
  const { theme, density, textScale } = useTheme()
  const navigate = useNavigate()
  const [photoOpen, setPhotoOpen] = useState(false)
  const site = employee?.warehouse_name ?? employee?.warehouse?.name ?? '—'

  useMobileChrome({ title: 'My profile', subtitle: employee?.emp_code ?? '' })

  async function onSignOut() {
    if (!window.confirm('Sign out of Attivro on this device?')) return
    await logout()
    navigate('/', { replace: true })
  }

  return (
    <>
      <ProfileHero
        initials={profileInitials(employee?.name)}
        name={employee?.name ?? 'Employee'}
        subtitle={employee?.emp_code ?? '—'}
        badge="Employee"
        photoUrl={employee?.avatar_url}
        onChangePhoto={() => setPhotoOpen(true)}
      />

      <ProfileSection title="Account & organization">
        <ProfileDetailRow label="Employee code" value={employee?.emp_code ?? '—'} />
        <ProfileDetailRow label="Site" value={site} />
      </ProfileSection>

      <ProfileSection title="Preferences & security">
        <ProfilePrefLink to="/employee/settings/appearance" icon={<Palette size={18} />} title="Appearance" description={`Theme: ${theme} · ${density} · text ${textScale}`} />
        <ProfilePrefLink to="/employee/settings/about" icon={<Info size={18} />} title="About & updates" description="Version and in-app updates" />
        <ProfileDetailRow label="PIN" value="Managed by your administrator" />
      </ProfileSection>

      <ProfileSignOutBlock onSignOut={onSignOut} />

      {empToken && (
        <ProfilePhotoSheet
          open={photoOpen}
          onClose={() => setPhotoOpen(false)}
          token={empToken}
          uploadPath="/api/auth/employee/profile/avatar"
          deletePath="/api/auth/employee/profile/avatar"
          hasUploaded={Boolean(employee?.avatar_url)}
          onDone={refreshEmployeeProfile}
        />
      )}
    </>
  )
}