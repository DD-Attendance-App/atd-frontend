import { Link, Navigate } from 'react-router-dom'
import { AdminRegisterForm } from '../../../components/auth/AdminRegisterForm'
import { AuthScreenShell } from '../../../components/auth/AuthScreenShell'
import { useAuth } from '../../../auth/AuthContext'
import { useAuthCapabilities } from '../../../lib/auth-capabilities'
import { registrationEnabled } from '../../../lib/auth-redirect'
import { NativeMobileAppProvider } from '../../integration/NativeMobileAppProvider'
import { MobileAuthShell } from '../../components/MobileShell'

export function RegisterMobileContent() {
  const { admin, employee } = useAuth()
  const { data: caps, isPending } = useAuthCapabilities()
  const regOpen = caps?.registration ?? registrationEnabled()

  if (admin || employee) return <Navigate to={admin ? '/admin' : '/employee'} replace />
  if (!isPending && !regOpen) return <Navigate to="/" replace />

  const body = (
    <AuthScreenShell
      title="Create your account"
      subtitle="Start your workspace in minutes."
      embedded
      footer={<>Already have an account? <Link to="/" className="linkish">Sign in</Link></>}
    >
      <AdminRegisterForm variant="screen" hideHeader compactSwitch />
    </AuthScreenShell>
  )

  return (
    <NativeMobileAppProvider>
      <MobileAuthShell mode="app">{body}</MobileAuthShell>
    </NativeMobileAppProvider>
  )
}