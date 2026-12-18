import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { HashRouter } from 'react-router-dom'
import { describe, expect, it, vi, beforeEach } from 'vitest'
import { AppUpdateDialog } from './AppUpdateDialog'
import type { ReleaseManifest } from '../../lib/releases/manifest'
import { AttivroAppUpdate } from '../../plugins/attivro-app-update'

vi.mock('../../lib/platform', () => ({
  isNativeApp: () => true,
  nativePlatform: () => 'android' as const,
}))

vi.mock('@capacitor/app', () => ({
  App: { addListener: vi.fn(() => Promise.resolve({ remove: vi.fn() })) },
}))

vi.mock('@capacitor/browser', () => ({
  Browser: { open: vi.fn() },
}))

vi.mock('../../plugins/attivro-app-update', () => ({
  AttivroAppUpdate: {
    downloadApk: vi.fn(),
    verifyApk: vi.fn(),
    installApk: vi.fn(),
    getInstallCapability: vi.fn(() => Promise.resolve({ canInstall: true, needsPermission: false })),
    openInstallPermissionSettings: vi.fn(),
    cancelDownload: vi.fn(),
    deleteApk: vi.fn(),
    addListener: vi.fn(() => Promise.resolve({ remove: vi.fn() })),
  },
}))

const release: ReleaseManifest = {
  versionName: '1.0.6',
  versionCode: 7,
  apkFileName: 'attivro-1.0.6.apk',
  apkUrl: 'https://x.supabase.co/storage/v1/object/public/app-releases/a.apk',
  packageName: 'com.attivro.attendance',
  releaseDate: '2026-12-18',
  releaseNotes: 'Test',
  sizeBytes: 2048,
  mandatory: false,
}

describe('AppUpdateDialog install outcomes', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    sessionStorage.clear()
    vi.mocked(AttivroAppUpdate.downloadApk).mockResolvedValue({
      path: '/cache/a.apk',
      sha256: 'abc',
      sizeBytes: 2048,
    })
    vi.mocked(AttivroAppUpdate.verifyApk).mockResolvedValue({ ok: true })
  })

  it('shows error with retry when installer is cancelled (no silent prompt)', async () => {
    const user = userEvent.setup()
    vi.mocked(AttivroAppUpdate.installApk).mockResolvedValue({
      launched: true,
      status: 'cancelled',
    })

    render(
      <HashRouter>
        <AppUpdateDialog
          open
          mandatory={false}
          installed={{ versionName: '1.0.5', versionCode: 6 }}
          release={release}
          onClose={() => {}}
        />
      </HashRouter>,
    )

    await user.click(screen.getByRole('button', { name: /update now/i }))

    await waitFor(() => {
      expect(screen.getByRole('alert').textContent).toMatch(/cancelled/i)
    })
    expect(screen.getByRole('button', { name: /retry/i })).toBeTruthy()
    expect(screen.queryByRole('button', { name: /update now/i })).toBeNull()
  })
})