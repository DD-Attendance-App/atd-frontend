/**
 * Notification settings UI: no global banner copy; centralized panel states.
 */
import { act, render, screen } from '@testing-library/react'
import { describe, expect, it, vi, beforeEach } from 'vitest'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'

const platform = vi.hoisted(() => ({ native: false, androidUi: false }))
const readPerm = vi.hoisted(() => vi.fn())

vi.mock('../../lib/platform', () => ({
  isNativeApp: () => platform.native,
}))

vi.mock('../../lib/android-ui', () => ({
  androidUi: () => platform.androidUi,
}))

vi.mock('../../lib/push-notifications', async importOriginal => {
  const actual = await importOriginal<typeof import('../../lib/push-notifications')>()
  return {
    ...actual,
    readAndroidPushPermission: (...args: unknown[]) => readPerm(...args),
    initAndroidPush: vi.fn(async () => ({ status: 'unsupported' as const })),
  }
})

import { PushNotificationSettingsPanel } from './PushNotificationSettingsPanel'
import { PushStatusProvider } from '../../lib/push-notifications'

describe('Push notification settings UI', () => {
  beforeEach(() => {
    platform.native = false
    platform.androidUi = false
    readPerm.mockReset()
    readPerm.mockResolvedValue('granted')
  })

  it('does not show the removed global banner message on app shell', () => {
    const qc = new QueryClient()
    render(
      <QueryClientProvider client={qc}>
        <MemoryRouter>
          <PushStatusProvider audience="admin" authToken={null} companyId={null} recipient={null}>
            <div>Home dashboard</div>
          </PushStatusProvider>
        </MemoryRouter>
      </QueryClientProvider>,
    )
    expect(screen.getByText('Home dashboard')).toBeTruthy()
    expect(screen.queryByText(/Notifications are on for this device/i)).toBeNull()
  })

  it('renders granted state with success tone copy', () => {
    render(<PushNotificationSettingsPanel status="granted" />)
    expect(screen.getByText('Push notifications enabled')).toBeTruthy()
    expect(screen.getByText(/attendance reminders/i)).toBeTruthy()
    expect(screen.queryByText(/Notifications are on for this device/i)).toBeNull()
  })

  it('renders denied state with settings action on native android', () => {
    platform.native = true
    platform.androidUi = true
    render(<PushNotificationSettingsPanel status="denied" />)
    expect(screen.getByText('Notifications blocked')).toBeTruthy()
    expect(screen.getByRole('button', { name: /Open Android app settings/i })).toBeTruthy()
  })

  it('renders error and unsupported states', () => {
    const { rerender } = render(<PushNotificationSettingsPanel status="error" />)
    expect(screen.getByText('Push setup issue')).toBeTruthy()
    rerender(<PushNotificationSettingsPanel status="unsupported" />)
    expect(screen.getByText('Push not available here')).toBeTruthy()
  })

  it('refreshes permission on visibility without prompting', async () => {
    platform.native = true
    render(<PushNotificationSettingsPanel status="granted" />)
    await act(async () => {
      document.dispatchEvent(new Event('visibilitychange'))
    })
    expect(readPerm).toHaveBeenCalled()
  })
})