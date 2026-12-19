/**
 * React runtime regression tests for the Android in-app update subsystem.
 * Uses mocked manifest/plugin data — production manifest is not modified.
 */
import { render, screen, waitFor } from '@testing-library/react'
import { StrictMode, type ReactNode } from 'react'
import { HashRouter, Link, Routes, Route } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AppUpdateDialog } from './AppUpdateDialog'
import { AppUpdateHost } from './AppUpdateHost'
import { UpdateErrorBoundary } from './UpdateErrorBoundary'
import type { ReleaseManifest } from '../../lib/releases/manifest'
import {
  checkForAppUpdate,
  isAndroidInAppUpdatesEnabled,
  subscribeUpdateChecks,
} from '../../lib/releases/update-service'
import { AttivroAppUpdate } from '../../plugins/attivro-app-update'

const MOCK_RELEASE: ReleaseManifest = {
  versionName: '9.9.9',
  versionCode: 99,
  apkFileName: 'attivro-9.9.9.apk',
  apkUrl: 'https://test.supabase.co/storage/v1/object/public/app-releases/attivro-9.9.9.apk',
  packageName: 'com.attivro.attendance',
  releaseDate: '2026-01-01',
  releaseNotes: 'Test release',
  sizeBytes: 1024,
  mandatory: false,
}

vi.mock('../../lib/platform', () => ({
  isNativeApp: () => true,
  nativePlatform: () => 'android' as const,
}))

vi.mock('@capacitor/app', () => ({
  App: {
    addListener: vi.fn(() => Promise.resolve({ remove: vi.fn() })),
  },
}))

vi.mock('../../plugins/attivro-app-update', () => ({
  AttivroAppUpdate: {
    getAppVersion: vi.fn(() => Promise.resolve({ versionName: '1.0.1', versionCode: 2 })),
    downloadApk: vi.fn(),
    verifyApk: vi.fn(),
    installApk: vi.fn(() => Promise.resolve({ launched: true, needsPermission: false, status: 'launched_only' })),
    getInstallCapability: vi.fn(() => Promise.resolve({ canInstall: true, needsPermission: false })),
    openInstallPermissionSettings: vi.fn(),
    cancelDownload: vi.fn(),
    deleteApk: vi.fn(),
    addListener: vi.fn(() => Promise.resolve({ remove: vi.fn() })),
  },
}))

const fetchReleaseManifest = vi.fn()

vi.mock('../../lib/releases/manifest', async importOriginal => {
  const actual = await importOriginal<typeof import('../../lib/releases/manifest')>()
  return {
    ...actual,
    fetchReleaseManifest: (...args: unknown[]) => fetchReleaseManifest(...args),
  }
})

function AppShell({ updateInsideRouter = true }: { updateInsideRouter?: boolean }) {
  const host = <AppUpdateHost />
  return (
    <StrictMode>
      <HashRouter>
        <div data-testid="main-app">Main attendance shell</div>
        {updateInsideRouter ? host : null}
        <Routes>
          <Route path="/" element={<span>Home route</span>} />
        </Routes>
      </HashRouter>
      {!updateInsideRouter ? host : null}
    </StrictMode>
  )
}

describe('App update runtime regressions', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    fetchReleaseManifest.mockResolvedValue(MOCK_RELEASE)
    vi.mocked(AttivroAppUpdate.getAppVersion).mockResolvedValue({
      versionName: '1.0.1',
      versionCode: 2,
    })
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('enables Android in-app updates in native mock', () => {
    expect(isAndroidInAppUpdatesEnabled()).toBe(true)
  })

  it('shows update dialog on startup when a newer release is available', async () => {
    render(<AppShell />)
    await waitFor(
      () => {
        expect(screen.getByText('Attivro update')).toBeTruthy()
      },
      { timeout: 4000 },
    )
    expect(screen.getByTestId('main-app')).toBeTruthy()
    expect(screen.getByText(/1\.0\.1/)).toBeTruthy()
    expect(screen.getByText(/9\.9\.9/)).toBeTruthy()
  })

  it('renders update dialog inside Router context (download fallback link)', () => {
    render(
      <HashRouter>
        <AppUpdateDialog
          open
          mandatory={false}
          installed={{ versionName: '1.0.1', versionCode: 2 }}
          release={MOCK_RELEASE}
          onClose={() => {}}
        />
      </HashRouter>,
    )
    expect(screen.getByRole('button', { name: /download via browser/i })).toBeTruthy()
  })

  it('does not crash when dialog renders outside Router (hash download link)', () => {
    expect(() =>
      render(
        <AppUpdateDialog
          open
          mandatory={false}
          installed={{ versionName: '1.0.1', versionCode: 2 }}
          release={MOCK_RELEASE}
          onClose={() => {}}
        />,
      ),
    ).not.toThrow()
    expect(screen.getByRole('button', { name: /download via browser/i })).toBeTruthy()
  })

  it('documents Router Link crash outside HashRouter (historical regression)', () => {
    expect(() =>
      render(
        <>
          <Link to="/download">broken</Link>
        </>,
      ),
    ).toThrow()
  })

  it('keeps main application mounted when update subtree throws', () => {
    function Boom(): ReactNode {
      throw new Error('dialog render failed')
    }
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    render(
      <>
        <div data-testid="main-app">Main attendance shell</div>
        <UpdateErrorBoundary>
          <Boom />
        </UpdateErrorBoundary>
      </>,
    )
    expect(screen.getByTestId('main-app')).toBeTruthy()
    spy.mockRestore()
  })

  it('handles native plugin rejection without blocking checks', async () => {
    vi.mocked(AttivroAppUpdate.getAppVersion).mockRejectedValueOnce(new Error('bridge down'))
    const result = await checkForAppUpdate({ manual: true })
    expect(result.status).toBe('error')
    if (result.status === 'error') {
      expect(result.message).toMatch(/installed app version/i)
    }
  })

  it('handles offline / invalid manifest without throwing', async () => {
    fetchReleaseManifest.mockRejectedValueOnce(new Error('Network error'))
    const result = await checkForAppUpdate({ manual: true })
    expect(result.status).toBe('error')
    if (result.status === 'error') expect(result.message).toMatch(/network error/i)
  })

  it('supports update dismissal via remind-me-later handler', async () => {
    const onClose = vi.fn()
    render(
      <HashRouter>
        <AppUpdateDialog
          open
          mandatory={false}
          installed={{ versionName: '1.0.1', versionCode: 2 }}
          release={MOCK_RELEASE}
          onClose={onClose}
        />
      </HashRouter>,
    )
    screen.getByRole('button', { name: /remind me later/i }).click()
    expect(onClose).toHaveBeenCalled()
  })

  it('notifies listeners for manual up-to-date without crashing host', async () => {
    fetchReleaseManifest.mockResolvedValueOnce({
      ...MOCK_RELEASE,
      versionCode: 2,
      versionName: '1.0.1',
    })
    const results: string[] = []
    const unsub = subscribeUpdateChecks(r => {
      results.push(r.status)
    })
    await checkForAppUpdate({ manual: true })
    unsub()
    expect(results).toContain('up_to_date')
    render(<AppShell />)
    expect(screen.getByTestId('main-app')).toBeTruthy()
  })

  it('DEV debug package does not report misleading up_to_date', async () => {
    vi.mocked(AttivroAppUpdate.getAppVersion).mockResolvedValueOnce({
      versionName: '1.0.1-dev',
      versionCode: 2,
      packageName: 'com.attivro.attendance.debug',
    })
    fetchReleaseManifest.mockResolvedValueOnce(MOCK_RELEASE)
    const result = await checkForAppUpdate({ manual: true })
    expect(result.status).toBe('skipped_channel')
    if (result.status === 'skipped_channel') {
      expect(result.message).toMatch(/DEV builds do not install production/i)
    }
  })
})