/** Authoritative production release manifest (web + native). */

function releaseManifestUrlFromEnv(): string | undefined {
  try {
    return import.meta.env?.VITE_RELEASE_MANIFEST_URL?.trim() || undefined
  } catch {
    return undefined
  }
}

export const DEFAULT_RELEASE_MANIFEST_URL =
  releaseManifestUrlFromEnv()
  || 'https://ddatd-app.vercel.app/releases/attivro-release.json'

export const EXPECTED_PACKAGE_NAME = 'com.attivro.attendance'

export type ReleaseManifestRaw = {
  version?: string
  versionName?: string
  versionCode?: number
  apkFileName?: string
  apkUrl?: string
  packageName?: string
  releasedAt?: string
  releaseDate?: string
  notes?: string
  releaseNotes?: string
  sizeBytes?: number
  sha256?: string
  signingCertSha256?: string
  mandatory?: boolean
  minSupportedVersionCode?: number
}

export type ReleaseManifest = {
  versionName: string
  versionCode: number
  apkFileName: string
  apkUrl: string
  packageName: string
  releaseDate: string
  releaseNotes: string
  sizeBytes?: number
  sha256?: string
  signingCertSha256?: string
  mandatory: boolean
  minSupportedVersionCode?: number
}

export function normalizeReleaseManifest(raw: ReleaseManifestRaw): ReleaseManifest | null {
  const versionName = (raw.versionName ?? raw.version)?.trim()
  const versionCode = raw.versionCode
  if (!versionName || typeof versionCode !== 'number' || !Number.isFinite(versionCode)) return null

  const apkUrl = raw.apkUrl?.trim()
    || (raw.apkFileName ? `/releases/${raw.apkFileName}` : '')
  if (!apkUrl) return null

  const releaseNotes = (raw.releaseNotes ?? raw.notes ?? '').trim() || 'Bug fixes and improvements.'
  const releaseDate = (raw.releaseDate ?? raw.releasedAt ?? '').trim()

  return {
    versionName,
    versionCode: Math.floor(versionCode),
    apkFileName: raw.apkFileName?.trim() || `attivro-${versionName}.apk`,
    apkUrl,
    packageName: raw.packageName?.trim() || EXPECTED_PACKAGE_NAME,
    releaseDate,
    releaseNotes,
    sizeBytes: typeof raw.sizeBytes === 'number' ? raw.sizeBytes : undefined,
    sha256: raw.sha256?.trim().toLowerCase(),
    signingCertSha256: raw.signingCertSha256?.trim().toLowerCase().replace(/:/g, ''),
    mandatory: raw.mandatory === true,
    minSupportedVersionCode:
      typeof raw.minSupportedVersionCode === 'number' ? raw.minSupportedVersionCode : undefined,
  }
}

export function isTrustedApkUrl(apkUrl: string, supabaseProjectHost?: string): boolean {
  try {
    const u = new URL(apkUrl, 'https://ddatd-app.vercel.app')
    if (u.protocol !== 'https:') return false
    if (u.hostname.endsWith('.supabase.co') && u.pathname.includes('/storage/v1/object/public/app-releases/')) {
      return true
    }
    if (supabaseProjectHost && u.hostname === supabaseProjectHost) return true
    return false
  } catch {
    return false
  }
}

export function compareVersionCode(installed: number, remote: number): 'same' | 'upgrade' | 'downgrade' {
  if (remote > installed) return 'upgrade'
  if (remote < installed) return 'downgrade'
  return 'same'
}

/** Only when explicitly set in the manifest (never implied by a higher versionCode). */
export function isExplicitlyMandatoryUpdate(manifest: ReleaseManifest): boolean {
  return manifest.mandatory === true
}

export async function fetchReleaseManifest(
  url: string = DEFAULT_RELEASE_MANIFEST_URL,
  signal?: AbortSignal,
  options?: { trustApkOrigin?: boolean },
): Promise<ReleaseManifest> {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 20_000)
  if (signal) {
    signal.addEventListener('abort', () => controller.abort(), { once: true })
  }

  try {
    const res = await fetch(url, {
      signal: controller.signal,
      cache: 'no-store',
      headers: { Accept: 'application/json' },
    })
    if (!res.ok) throw new Error(`Release manifest unavailable (${res.status})`)
    const raw = (await res.json()) as ReleaseManifestRaw
    const manifest = normalizeReleaseManifest(raw)
    if (!manifest) throw new Error('Invalid release manifest')
    if (options?.trustApkOrigin !== false && manifest.apkUrl.startsWith('https://')) {
      if (!isTrustedApkUrl(manifest.apkUrl)) throw new Error('Untrusted APK download origin')
    }
    return manifest
  } finally {
    clearTimeout(timeout)
  }
}