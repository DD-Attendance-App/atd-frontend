import { Capacitor } from '@capacitor/core'
import { apiPost } from './api'
import { isNativeApp } from './platform'

type PushPlugin = {
  requestPermissions: () => Promise<{ receive: string }>
  register: () => Promise<void>
  addListener: (event: string, cb: (p: { value?: string }) => void) => Promise<{ remove: () => void }>
}

async function loadPushPlugin(): Promise<PushPlugin | null> {
  if (!isNativeApp() || Capacitor.getPlatform() !== 'android') return null
  try {
    const mod = await import('@capacitor/push-notifications')
    return mod.PushNotifications as unknown as PushPlugin
  } catch {
    return null
  }
}

/** Register FCM token with backend. No-ops on web or when plugin/google-services missing. */
export async function registerAndroidPush(opts: {
  token: string
  audience: 'admin' | 'employee'
  authToken: string
}): Promise<{ ok: boolean; reason?: string }> {
  const path = opts.audience === 'admin' ? '/api/admin/push/register' : '/api/employee/push/register'
  try {
    await apiPost(path, { token: opts.token, platform: 'android' }, opts.authToken)
    return { ok: true }
  } catch (e) {
    return { ok: false, reason: e instanceof Error ? e.message : 'register failed' }
  }
}

export async function initAndroidPush(opts: {
  audience: 'admin' | 'employee'
  authToken: string
}): Promise<{ ok: boolean; reason?: string }> {
  const push = await loadPushPlugin()
  if (!push) return { ok: false, reason: 'Push plugin unavailable (install @capacitor/push-notifications and google-services.json)' }

  try {
    const perm = await push.requestPermissions()
    if (perm.receive !== 'granted') return { ok: false, reason: 'Notification permission denied' }

    await new Promise<void>((resolve, reject) => {
      void push.addListener('registration', (ev) => {
        const token = ev.value
        if (!token) {
          reject(new Error('Empty push token'))
          return
        }
        void registerAndroidPush({ token, audience: opts.audience, authToken: opts.authToken })
          .then(() => resolve())
          .catch(reject)
      })
      void push.addListener('registrationError', () => reject(new Error('Push registration failed')))
      void push.register().catch(reject)
    })
    return { ok: true }
  } catch (e) {
    return { ok: false, reason: e instanceof Error ? e.message : 'push init failed' }
  }
}
