import { App } from '@capacitor/app'
import {
  compareVersionCode,
  fetchReleaseManifest,
  isExplicitlyMandatoryUpdate,
  type ReleaseManifest,
} from './manifest'
import { AttivroAppUpdate, type AppVersionInfo } from '../../plugins/attivro-app-update'
import { isNativeApp, nativePlatform } from '../platform'

const THROTTLE_MS = 6 * 60 * 60 * 1000
const REMIND_LATER_MS = 24 * 60 * 60 * 1000

export type UpdateCheckResult =
  | { status: 'unavailable' }
  | { status: 'up_to_date'; installed: AppVersionInfo }
  | { status: 'skipped_channel'; installed: AppVersionInfo; message: string }
  | { status: 'update_available'; installed: AppVersionInfo; release: ReleaseManifest; mandatory: boolean }
  | { status: 'error'; message: string }

export type UpdateCheckSnapshot = {
  lastCheckedAt: number | null
  statusLabel: string
  latestRelease: ReleaseManifest | null
}

type Listener = (result: UpdateCheckResult) => void
type SnapshotListener = (snapshot: UpdateCheckSnapshot) => void

let lastAutoCheckAt = 0
let remindLaterUntil = 0
let dismissedVersionCode = 0
let dialogOpen = false
let checkInFlight: Promise<UpdateCheckResult> | null = null
const listeners = new Set<Listener>()
const snapshotListeners = new Set<SnapshotListener>()

let snapshot: UpdateCheckSnapshot = {
  lastCheckedAt: null,
  statusLabel: 'Not checked yet',
  latestRelease: null,
}

function emitSnapshot() {
  const copy = { ...snapshot, latestRelease: snapshot.latestRelease }
  for (const l of snapshotListeners) l(copy)
}

function patchSnapshot(patch: Partial<UpdateCheckSnapshot>) {
  snapshot = { ...snapshot, ...patch }
  emitSnapshot()
}

export function isAndroidInAppUpdatesEnabled(): boolean {
  return isNativeApp() && nativePlatform() === 'android'
}

export function getUpdateCheckSnapshot(): UpdateCheckSnapshot {
  return { ...snapshot, latestRelease: snapshot.latestRelease }
}

export function subscribeUpdateSnapshot(listener: SnapshotListener) {
  snapshotListeners.add(listener)
  listener(getUpdateCheckSnapshot())
  return () => {
    snapshotListeners.delete(listener)
  }
}

export function setUpdateDialogOpen(open: boolean) {
  dialogOpen = open
}

export function remindUpdateLater(versionCode?: number) {
  remindLaterUntil = Date.now() + REMIND_LATER_MS
  if (typeof versionCode === 'number') dismissedVersionCode = versionCode
}

export function subscribeUpdateChecks(listener: Listener) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

function notify(result: UpdateCheckResult) {
  for (const l of listeners) l(result)
}

export async function getInstalledAppVersion(): Promise<AppVersionInfo> {
  if (!isAndroidInAppUpdatesEnabled()) {
    return { versionName: '0.0.0', versionCode: 0 }
  }
  return AttivroAppUpdate.getAppVersion()
}

export async function checkForAppUpdate(options?: {
  manual?: boolean
  bypassThrottle?: boolean
}): Promise<UpdateCheckResult> {
  if (!isAndroidInAppUpdatesEnabled()) {
    return { status: 'unavailable' }
  }

  const manual = options?.manual === true
  const now = Date.now()
  if (manual) {
    patchSnapshot({ statusLabel: 'Checking for updates…' })
  }

  if (!manual && !options?.bypassThrottle) {
    if (dialogOpen) return { status: 'up_to_date', installed: await getInstalledAppVersion() }
    if (now < remindLaterUntil) return { status: 'up_to_date', installed: await getInstalledAppVersion() }
    if (now - lastAutoCheckAt < THROTTLE_MS) {
      return { status: 'up_to_date', installed: await getInstalledAppVersion() }
    }
  }

  if (checkInFlight) return checkInFlight

  checkInFlight = (async () => {
    try {
      lastAutoCheckAt = Date.now()
      let installed: AppVersionInfo
      try {
        installed = await getInstalledAppVersion()
      } catch {
        const result: UpdateCheckResult = {
          status: 'error',
          message: 'Could not read installed app version',
        }
        if (manual) notify(result)
        return result
      }
      let release: ReleaseManifest
      try {
        release = await fetchReleaseManifest()
      } catch (e) {
        const message = e instanceof Error ? e.message : 'Update check failed'
        const result: UpdateCheckResult = { status: 'error', message }
        patchSnapshot({
          lastCheckedAt: Date.now(),
          statusLabel: message,
        })
        if (manual) notify(result)
        return result
      }

      patchSnapshot({
        lastCheckedAt: Date.now(),
        latestRelease: release,
      })

      const installedPkg = installed.packageName?.trim()
      if (installedPkg && installedPkg !== release.packageName) {
        const label = 'DEV builds do not install production APK updates'
        patchSnapshot({ statusLabel: label })
        const result: UpdateCheckResult = {
          status: 'skipped_channel',
          installed,
          message: label,
        }
        if (manual) notify(result)
        return result
      }

      const cmp = compareVersionCode(installed.versionCode, release.versionCode)
      if (cmp !== 'upgrade') {
        const label =
          cmp === 'same'
            ? 'You are on the latest Attivro build'
            : 'Installed build is newer than the published release'
        patchSnapshot({ statusLabel: label })
        const result: UpdateCheckResult = { status: 'up_to_date', installed }
        if (manual) notify(result)
        return result
      }

      if (!manual && release.versionCode === dismissedVersionCode && now < remindLaterUntil) {
        patchSnapshot({ statusLabel: `Update ${release.versionName} postponed` })
        return { status: 'up_to_date', installed }
      }

      const mandatory = isExplicitlyMandatoryUpdate(release)
      patchSnapshot({
        statusLabel: mandatory
          ? `Required update: ${release.versionName} (build ${release.versionCode})`
          : `Update available: ${release.versionName} (build ${release.versionCode})`,
      })
      const result: UpdateCheckResult = {
        status: 'update_available',
        installed,
        release,
        mandatory,
      }
      notify(result)
      return result
    } catch (e) {
      const message = e instanceof Error ? e.message : 'Update check failed'
      const result: UpdateCheckResult = { status: 'error', message }
      patchSnapshot({ lastCheckedAt: Date.now(), statusLabel: message })
      if (manual) notify(result)
      return result
    } finally {
      checkInFlight = null
    }
  })()

  return checkInFlight
}

export function startAndroidUpdateLifecycle() {
  if (!isAndroidInAppUpdatesEnabled()) return () => {}

  void checkForAppUpdate({ bypassThrottle: true }).catch(() => {})

  const sub = App.addListener('appStateChange', ({ isActive }) => {
    if (isActive) void checkForAppUpdate().catch(() => {})
  })

  return () => {
    void sub.then(h => h.remove())
  }
}