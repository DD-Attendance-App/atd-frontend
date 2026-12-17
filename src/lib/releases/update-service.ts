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
  | { status: 'update_available'; installed: AppVersionInfo; release: ReleaseManifest; mandatory: boolean }
  | { status: 'error'; message: string }

type Listener = (result: UpdateCheckResult) => void

let lastAutoCheckAt = 0
let remindLaterUntil = 0
let dismissedVersionCode = 0
let dialogOpen = false
let checkInFlight: Promise<UpdateCheckResult> | null = null
const listeners = new Set<Listener>()

export function isAndroidInAppUpdatesEnabled(): boolean {
  return isNativeApp() && nativePlatform() === 'android'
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
  return () => listeners.delete(listener)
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
      const installed = await getInstalledAppVersion()
      let release: ReleaseManifest
      try {
        release = await fetchReleaseManifest()
      } catch (e) {
        const message = e instanceof Error ? e.message : 'Update check failed'
        const result: UpdateCheckResult = { status: 'error', message }
        if (manual) notify(result)
        return result
      }

      const cmp = compareVersionCode(installed.versionCode, release.versionCode)
      if (cmp !== 'upgrade') {
        const result: UpdateCheckResult = { status: 'up_to_date', installed }
        if (manual) notify(result)
        return result
      }

      if (!manual && release.versionCode === dismissedVersionCode && now < remindLaterUntil) {
        return { status: 'up_to_date', installed }
      }

      const mandatory = isExplicitlyMandatoryUpdate(release)
      const result: UpdateCheckResult = {
        status: 'update_available',
        installed,
        release,
        mandatory,
      }
      notify(result)
      return result
    } finally {
      checkInFlight = null
    }
  })()

  return checkInFlight
}

export function startAndroidUpdateLifecycle() {
  if (!isAndroidInAppUpdatesEnabled()) return () => {}

  void checkForAppUpdate({ bypassThrottle: true })

  const sub = App.addListener('appStateChange', ({ isActive }) => {
    if (isActive) void checkForAppUpdate()
  })

  return () => {
    void sub.then(h => h.remove())
  }
}