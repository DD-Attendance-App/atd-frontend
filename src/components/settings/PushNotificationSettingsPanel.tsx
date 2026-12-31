import { useEffect, useState } from 'react'
import { CheckCircle2, AlertTriangle, BellOff, BellRing, Info } from 'lucide-react'
import { androidUi } from '../../lib/android-ui'
import { isNativeApp } from '../../lib/platform'
import {
  openAndroidAppNotificationSettings,
  readAndroidPushPermission,
  type PushSetupStatus,
} from '../../lib/push-notifications'

type Status = PushSetupStatus | null

function toneFor(status: Status): 'ok' | 'warn' | 'danger' | 'muted' {
  if (status === 'granted') return 'ok'
  if (status === 'denied') return 'warn'
  if (status === 'error') return 'danger'
  return 'muted'
}

function copyFor(status: Status): { title: string; body: string } {
  if (status === 'granted') {
    return {
      title: 'Push notifications enabled',
      body: 'This device can receive attendance reminders and other alerts from Attivro.',
    }
  }
  if (status === 'denied') {
    return {
      title: 'Notifications blocked',
      body: 'Android is not allowing alerts for Attivro. Open app settings and turn notifications on to receive attendance reminders.',
    }
  }
  if (status === 'error') {
    return {
      title: 'Push setup issue',
      body: 'Attivro could not finish registering this device for push. Sign out and back in after checking notification permission, or try again later.',
    }
  }
  if (status === 'unsupported') {
    return {
      title: 'Push not available here',
      body: 'Install the Attivro Android app to receive push reminders on this account.',
    }
  }
  return {
    title: 'Checking notification status…',
    body: 'Connect to your workspace on the Android app to register for push alerts.',
  }
}

function IconFor({ status }: { status: Status }) {
  if (status === 'granted') return <CheckCircle2 size={22} aria-hidden />
  if (status === 'denied') return <BellOff size={22} aria-hidden />
  if (status === 'error') return <AlertTriangle size={22} aria-hidden />
  if (status === 'unsupported') return <Info size={22} aria-hidden />
  return <BellRing size={22} aria-hidden />
}

export function PushNotificationSettingsPanel({ status: setupStatus }: { status: Status }) {
  const [status, setStatus] = useState<Status>(setupStatus)
  useEffect(() => {
    setStatus(setupStatus)
  }, [setupStatus])

  useEffect(() => {
    if (!isNativeApp()) return
    const sync = () => {
      void readAndroidPushPermission().then(setStatus).catch(() => undefined)
    }
    document.addEventListener('visibilitychange', sync)
    return () => document.removeEventListener('visibilitychange', sync)
  }, [])

  const tone = toneFor(status)
  const { title, body } = copyFor(status)
  const nativeMobile = androidUi()

  const showAppSettings = status === 'denied' && isNativeApp()

  if (nativeMobile) {
    return (
      <div className={`m3-banner m3-banner--${tone}`} role="status" aria-live="polite">
        <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
          <span style={{ color: 'var(--m3-primary)', flexShrink: 0, marginTop: 2 }}><IconFor status={status} /></span>
          <div>
            <strong style={{ display: 'block', marginBottom: 4 }}>{title}</strong>
            <p style={{ margin: 0 }}>{body}</p>
            {showAppSettings && (
              <button type="button" onClick={() => void openAndroidAppNotificationSettings()}>
                Open Android app settings
              </button>
            )}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className={`push-settings-panel push-settings-panel--${tone}`} role="status" aria-live="polite">
      <div className="push-settings-panel__icon"><IconFor status={status} /></div>
      <div className="push-settings-panel__body">
        <h3 className="push-settings-panel__title">{title}</h3>
        <p className="push-settings-panel__text">{body}</p>
        {showAppSettings && (
          <button type="button" className="btn btn--ghost btn--sm" onClick={() => void openAndroidAppNotificationSettings()}>
            Open Android app settings
          </button>
        )}
      </div>
    </div>
  )
}