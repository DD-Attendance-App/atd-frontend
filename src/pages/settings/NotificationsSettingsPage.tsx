import { ArrowLeft } from 'lucide-react'
import { Link } from 'react-router-dom'
import { PushNotificationSettingsPanel } from '../../components/settings/PushNotificationSettingsPanel'
import { PageHeader, PageStack, PageSticky } from '../../components/ui'
import { usePushSetupStatus } from '../../lib/push-notifications'
import { useMobileChrome } from '../../mobile/integration/MobileChromeContext'
import { NativePageSwitch } from '../../mobile/integration/NativePageSwitch'
import { SettingsSubpageBack } from '../../mobile/app/shared/SettingsSubpageBack'

type Props = {
  settingsBackTo: string
  title?: string
}

function NotificationsSettingsBody() {
  const status = usePushSetupStatus()
  return (
    <>
      <p className="text-muted" style={{ margin: '0 0 12px', fontSize: 14, lineHeight: 1.5 }}>
        Device push alerts for attendance reminders and in-app notification delivery. This does not change reminder
        rules in attendance automation.
      </p>
      <PushNotificationSettingsPanel status={status} />
    </>
  )
}

function NotificationsSettingsMobile({ settingsBackTo }: Props) {
  useMobileChrome({ title: 'Notifications', subtitle: 'Push alerts on this device' })
  return (
    <>
      <SettingsSubpageBack to={settingsBackTo} />
      <NotificationsSettingsBody />
    </>
  )
}

function NotificationsSettingsDesktop({ settingsBackTo, title = 'Notifications' }: Props) {
  return (
    <PageStack className="pref-page">
      <PageSticky>
        <PageHeader
          title={title}
          subtitle="Push alerts and Android permission"
          actions={
            <Link to={settingsBackTo} className="btn btn--ghost btn--sm">
              <ArrowLeft size={16} /> Settings
            </Link>
          }
        />
      </PageSticky>
      <NotificationsSettingsBody />
    </PageStack>
  )
}

export function AdminNotificationsSettingsPage() {
  return (
    <NativePageSwitch
      mobile={() => <NotificationsSettingsMobile settingsBackTo="/admin/settings" />}
      desktop={() => <NotificationsSettingsDesktop settingsBackTo="/admin/settings" />}
    />
  )
}

export function EmployeeNotificationsSettingsPage() {
  return (
    <NativePageSwitch
      mobile={() => <NotificationsSettingsMobile settingsBackTo="/employee/settings" />}
      desktop={() => <NotificationsSettingsDesktop settingsBackTo="/employee/settings" />}
    />
  )
}

export function PlatformNotificationsSettingsPage() {
  return (
    <NativePageSwitch
      mobile={() => <NotificationsSettingsMobile settingsBackTo="/platform/settings" />}
      desktop={() => <NotificationsSettingsDesktop settingsBackTo="/platform/settings" />}
    />
  )
}