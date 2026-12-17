import { describe, it } from 'node:test'
import assert from 'node:assert/strict'

function normalizeReleaseManifest(raw) {
  const versionName = (raw.versionName ?? raw.version)?.trim()
  const versionCode = raw.versionCode
  if (!versionName || typeof versionCode !== 'number' || !Number.isFinite(versionCode)) return null
  const apkUrl = raw.apkUrl?.trim() || (raw.apkFileName ? `/releases/${raw.apkFileName}` : '')
  if (!apkUrl) return null
  return {
    versionName,
    versionCode: Math.floor(versionCode),
    mandatory: raw.mandatory === true,
  }
}

function isTrustedApkUrl(apkUrl) {
  try {
    const u = new URL(apkUrl, 'https://ddatd-app.vercel.app')
    return u.protocol === 'https:'
      && u.hostname.endsWith('.supabase.co')
      && u.pathname.includes('/storage/v1/object/public/app-releases/')
  } catch {
    return false
  }
}

function compareVersionCode(installed, remote) {
  if (remote > installed) return 'upgrade'
  if (remote < installed) return 'downgrade'
  return 'same'
}

describe('version comparison', () => {
  it('requires remote versionCode above installed for upgrades', () => {
    assert.equal(compareVersionCode(2, 2), 'same')
    assert.equal(compareVersionCode(2, 3), 'upgrade')
    assert.equal(compareVersionCode(3, 2), 'downgrade')
  })
})

describe('release manifest helpers', () => {
  it('normalizes legacy manifest', () => {
    const m = normalizeReleaseManifest({
      version: '1.0.1',
      versionCode: 2,
      apkUrl: 'https://x.supabase.co/storage/v1/object/public/app-releases/a.apk',
    })
    assert.equal(m.versionName, '1.0.1')
    assert.equal(m.mandatory, false)
  })

  it('trusts Supabase URLs', () => {
    assert.equal(
      isTrustedApkUrl('https://abc.supabase.co/storage/v1/object/public/app-releases/f.apk'),
      true,
    )
  })
})