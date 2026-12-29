import { Capacitor } from '@capacitor/core'
import { useEffect, useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { apiFetch } from './api'
import { isNativeApp } from './platform'

type Scope = {
  audience: 'admin' | 'employee'
  authToken: string
  companyId?: string | null
}

export async function registerAndroidPush(opts: Scope & { token: string }) {
  const path = '/api/' + opts.audience + '/push/register'
  const result = await apiFetch<{ ok?: boolean }>(path, {
    method: 'POST', token: opts.authToken,
    headers: opts.companyId ? { 'X-Company-Id': opts.companyId } : {},
    body: JSON.stringify({ token: opts.token, platform: 'android' }),
  })
  return result?.ok === true
}

export type PushSetupStatus = 'granted' | 'denied' | 'unsupported' | 'error'

export async function initAndroidPush(opts: Scope, onEvent?: (data: Record<string, string>, tapped: boolean) => void) {
  if (!isNativeApp() || Capacitor.getPlatform() !== 'android') return { status: 'unsupported' as const }
  const { PushNotifications: push } = await import('@capacitor/push-notifications')
  const permission = await push.checkPermissions()
  const granted = permission.receive === 'prompt' || permission.receive === 'prompt-with-rationale'
    ? (await push.requestPermissions()).receive : permission.receive
  if (granted !== 'granted') return { status: 'denied' as const }
  const handles: Array<{ remove: () => Promise<void> }> = []
  let registered = ''
  let registering = ''
  const refresh = () => { void push.register().catch(() => console.warn('Push registration unavailable')) }
  const resume = () => { if (document.visibilityState === 'visible') refresh() }
  const cleanup = () => {
    document.removeEventListener('visibilitychange', resume)
    for (const handle of handles) void handle.remove().catch(() => undefined)
  }
  try {
    handles.push(await push.addListener('registration', async ({ value }) => {
      if (!value || registered === value || registering === value) return
      registering = value
      const ok = await registerAndroidPush({ ...opts, token: value }).catch(() => false)
      registering = ''
      if (ok) registered = value
      else {
        console.warn('Push device registration failed')
        onEvent?.({ type: 'push_registration_failed' }, false)
      }
    }))
    handles.push(await push.addListener('registrationError', () => console.warn('Push registration unavailable')))
    handles.push(await push.addListener('pushNotificationReceived', event => onEvent?.(event.data ?? {}, false)))
    handles.push(await push.addListener('pushNotificationActionPerformed', event => onEvent?.(event.notification.data ?? {}, true)))
    document.addEventListener('visibilitychange', resume)
    refresh()
    return { status: 'granted' as const, cleanup }
  } catch {
    cleanup()
    throw new Error('Push setup failed')
  }
}

export function useAndroidPush(audience: Scope['audience'], authToken?: string | null, companyId?: string | null, recipient?: string) {
  const navigate = useNavigate()
  const qc = useQueryClient()
  const navigateRef = useRef(navigate)
  const [status, setStatus] = useState<PushSetupStatus | null>(null)
  navigateRef.current = navigate
  useEffect(() => {
    if (!authToken || !companyId || !recipient) return
    let disposed = false
    let remove: (() => void) | undefined
    void initAndroidPush({ audience, authToken, companyId }, (data, tapped) => {
      if (data.type === 'push_registration_failed') {
        if (!disposed) setStatus('error')
        return
      }
      if (disposed || data.company_id !== companyId || data.recipient !== recipient || data.audience !== audience) return
      const prefix = audience === 'admin' ? ['tenant', companyId] : ['emp', recipient]
      void qc.invalidateQueries({ queryKey: [...prefix, 'notifications'] })
      if (data.type === 'self_mark_pending' && audience === 'admin') {
        void qc.invalidateQueries({ queryKey: [...prefix, 'admin-requests'] })
        if (tapped) navigateRef.current('/admin/requests')
      } else if (data.type === 'missing_attendance_today' || data.type === 'missing_attendance_history') {
        if (tapped) navigateRef.current(audience === 'admin' ? '/admin/attendance' : '/employee')
      }
    }).then(result => {
      if (!result) return
      if (!disposed) setStatus(result.status)
      if (result.status !== 'granted') return
      if (disposed) result.cleanup?.()
      else remove = result.cleanup
    }).catch(() => {
      if (!disposed) setStatus('error')
      console.warn('Push setup unavailable')
    })
    return () => { disposed = true; remove?.() }
  }, [audience, authToken, companyId, recipient, qc])
  return status
}
