import { useEffect, useState } from 'react'
import { Notice } from '../mobile/ui/Android'
import { isNativeApp } from '../lib/platform'

export function PushPermissionNotice({ status }: { status: 'granted' | 'denied' | 'unsupported' | 'error' | null }) {
  const [visible, setVisible] = useState(false)
  useEffect(() => {
    setVisible(isNativeApp() && (status === 'denied' || status === 'error' || status === 'granted'))
  }, [status])
  if (!visible || !status || status === 'unsupported') return null
  const message = status === 'denied'
    ? 'Notifications are off. Enable them in Android settings to receive attendance reminders.'
    : status === 'error'
      ? 'Push setup failed. Attendance reminders may not arrive on this device.'
      : 'Notifications are on for this device.'
  return <Notice message={message} />
}
