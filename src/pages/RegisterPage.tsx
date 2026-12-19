import { Link, Navigate } from 'react-router-dom'
import { CalendarCheck, CheckCircle2 } from 'lucide-react'
import { useAuth } from '../auth/AuthContext'
import { AdminRegisterForm } from '../components/auth/AdminRegisterForm'
import { useAuthCapabilities } from '../lib/auth-capabilities'
import { registrationEnabled } from '../lib/auth-redirect'
import { AuthScreenShell } from '../components/auth/AuthScreenShell'
import { useCompactAuthLayout } from '../lib/auth-layout'

import { NativePageSwitch } from '../mobile/integration/NativePageSwitch'
import { RegisterMobileContent } from '../mobile/app/auth/RegisterMobileContent'

export function RegisterPage() {
  return <NativePageSwitch mobile={RegisterMobileContent} desktop={RegisterPageDesktop} />
}

function RegisterPageDesktop() {
  const { loading, admin, employee } = useAuth()
  const { data: caps, isPending } = useAuthCapabilities()
  const regOpen = caps?.registration ?? registrationEnabled()
  const compactAuth = useCompactAuthLayout()

  if (!loading && admin) return <Navigate to="/admin" replace />
  if (!loading && employee) return <Navigate to="/employee" replace />
  if (!isPending && !regOpen) return <Navigate to="/" replace />

  if (compactAuth) {
    return (
      <AuthScreenShell
        title="Create your account"
        subtitle="Start your workspace in minutes."
        footer={<>Already have an account? <Link to="/" className="linkish">Sign in</Link></>}
      >
        <AdminRegisterForm variant="screen" hideHeader compactSwitch />
      </AuthScreenShell>
    )
  }

  return (
    <div className="auth-split">
      <div className="auth-split__glow" aria-hidden />

      <aside className="auth-split__feature">
        <div className="auth-split__brand">
          <div className="auth-split__logo"><CalendarCheck size={20} /></div>
          <span>Attivro</span>
        </div>
        <h1 className="auth-split__headline">
          Start your company workspace — <em>free</em>
        </h1>
        <p className="auth-split__lead">
          After sign-up you get a blank Attivro account. Add your sites, employees, and attendance rules — nobody else&apos;s data.
        </p>
        <ul className="auth-split__bullets">
          <li><CheckCircle2 size={16} /> Create warehouses &amp; invite managers</li>
          <li><CheckCircle2 size={16} /> Mark attendance · salary · Excel reports</li>
          <li><CheckCircle2 size={16} /> Employee PIN portal included</li>
        </ul>
      </aside>

      <div className="auth-split__panel-wrap">
        <div className="auth-split__panel glass-card">
          <AdminRegisterForm />
        </div>
      </div>
    </div>
  )
}