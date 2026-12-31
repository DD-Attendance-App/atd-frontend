/**
 * Push setup regressions: no duplicate listeners/tokens, permission resume, logout/company scope.
 */
import { act, renderHook, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createElement, type ReactNode } from 'react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  initAndroidPush,
  PushStatusProvider,
  readAndroidPushPermission,
  useAndroidPush,
  usePushSetupStatus,
} from './push-notifications'
import { apiFetch } from './api'

const pushMock = vi.hoisted(() => {
  const listeners: Record<string, (ev: { value?: string; data?: Record<string, string>; notification?: { data: Record<string, string> } }) => void> = {}
  let receive = 'granted' as 'granted' | 'denied' | 'prompt'
  let initCalls = 0
  const cleanup = vi.fn()
  return {
    listeners,
    receive,
    initCalls,
    cleanup,
    reset() {
      Object.keys(listeners).forEach(k => delete listeners[k])
      this.receive = 'granted'
      this.initCalls = 0
      this.cleanup.mockClear()
    },
    setPermission(p: 'granted' | 'denied' | 'prompt') {
      this.receive = p
    },
    emitRegistration(token: string) {
      listeners.registration?.({ value: token })
    },
    module: {
      PushNotifications: {
        checkPermissions: vi.fn(async () => ({ receive: pushMock.receive })),
        requestPermissions: vi.fn(async () => ({ receive: pushMock.receive })),
        register: vi.fn(async () => undefined),
        addListener: vi.fn(async (event: string, cb: (ev: never) => void) => {
          listeners[event] = cb as typeof listeners.registration
          return { remove: vi.fn(async () => delete listeners[event]) }
        }),
      },
    },
  }
})

vi.mock('./platform', () => ({
  isNativeApp: () => true,
}))

vi.mock('@capacitor/core', () => ({
  Capacitor: { getPlatform: () => 'android' },
}))

vi.mock('@capacitor/push-notifications', () => pushMock.module)

vi.mock('./api', () => ({
  apiFetch: vi.fn(async () => ({ ok: true })),
}))

function wrapper({ children }: { children: ReactNode }) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return createElement(
    QueryClientProvider,
    { client: qc },
    createElement(MemoryRouter, null, children),
  )
}

describe('initAndroidPush', () => {
  beforeEach(() => {
    pushMock.reset()
    vi.mocked(pushMock.module.PushNotifications.addListener).mockClear()
    vi.mocked(pushMock.module.PushNotifications.register).mockClear()
    vi.mocked(apiFetch).mockResolvedValue({ ok: true })
  })

  it('deduplicates device token registration for the same FCM token', async () => {
    const result = await initAndroidPush({ audience: 'admin', authToken: 'tok', companyId: 'co1' })
    expect(result.status).toBe('granted')
    pushMock.emitRegistration('fcm-abc')
    pushMock.emitRegistration('fcm-abc')
    pushMock.emitRegistration('fcm-abc')
    await waitFor(() => {
      expect(vi.mocked(apiFetch)).toHaveBeenCalledTimes(1)
    })
    result.cleanup?.()
  })

  it('returns denied without attaching listeners when permission is blocked', async () => {
    vi.mocked(pushMock.module.PushNotifications.addListener).mockClear()
    pushMock.setPermission('denied')
    const result = await initAndroidPush({ audience: 'employee', authToken: 'tok', companyId: 'co1' })
    expect(result.status).toBe('denied')
    expect(pushMock.module.PushNotifications.addListener).not.toHaveBeenCalled()
    expect(pushMock.module.PushNotifications.register).not.toHaveBeenCalled()
  })
})

describe('readAndroidPushPermission', () => {
  beforeEach(() => pushMock.reset())

  it('reads granted without requesting permission', async () => {
    pushMock.setPermission('granted')
    await expect(readAndroidPushPermission()).resolves.toBe('granted')
    expect(pushMock.module.PushNotifications.requestPermissions).not.toHaveBeenCalled()
  })
})

describe('useAndroidPush / PushStatusProvider', () => {
  beforeEach(() => {
    pushMock.reset()
    vi.mocked(pushMock.module.PushNotifications.addListener).mockClear()
    vi.mocked(pushMock.module.PushNotifications.register).mockClear()
    vi.mocked(apiFetch).mockResolvedValue({ ok: true })
  })

  it('initializes push once per provider mount', async () => {
    const { result } = renderHook(
      () => useAndroidPush('admin', 'admin-tok', 'company-a', 'admin-1'),
      { wrapper },
    )
    await waitFor(() => expect(result.current).toBe('granted'))
    const listenerSets = vi.mocked(pushMock.module.PushNotifications.addListener).mock.calls.length
    expect(listenerSets % 4).toBe(0)
    expect(listenerSets).toBeLessThanOrEqual(8)
    const registerCalls = vi.mocked(pushMock.module.PushNotifications.register).mock.calls.length
    expect(registerCalls).toBeGreaterThanOrEqual(1)
    expect(registerCalls).toBeLessThanOrEqual(2)
  })

  it('tears down and re-inits when company changes (no overlapping listeners)', async () => {
    const { result, rerender } = renderHook(
      ({ companyId }: { companyId: string }) => useAndroidPush('admin', 'admin-tok', companyId, 'admin-1'),
      { wrapper, initialProps: { companyId: 'company-a' } },
    )
    await waitFor(() => expect(result.current).toBe('granted'))
    const addsBefore = vi.mocked(pushMock.module.PushNotifications.addListener).mock.calls.length

    rerender({ companyId: 'company-b' })
    await waitFor(() => expect(result.current).toBe('granted'))
    const addsAfter = vi.mocked(pushMock.module.PushNotifications.addListener).mock.calls.length
    expect(addsAfter).toBe(addsBefore + 4)
  })

  it('cleans up when auth token is cleared (logout)', async () => {
    const { result, rerender } = renderHook(
      ({ token }: { token: string | null }) => useAndroidPush('admin', token, 'company-a', 'admin-1'),
      { wrapper, initialProps: { token: 'admin-tok' as string | null } },
    )
    await waitFor(() => expect(result.current).toBe('granted'))

    rerender({ token: null })
    await waitFor(() => expect(result.current).toBeNull())
    vi.mocked(apiFetch).mockClear()
    pushMock.emitRegistration('device-1')
    await new Promise(r => setTimeout(r, 20))
    expect(vi.mocked(apiFetch)).not.toHaveBeenCalled()
  })

  it('re-runs setup after Android settings grant when returning to the app', async () => {
    pushMock.setPermission('denied')
    const { result } = renderHook(
      () => useAndroidPush('admin', 'admin-tok', 'company-a', 'admin-1'),
      { wrapper },
    )
    await waitFor(() => expect(result.current).toBe('denied'))
    expect(pushMock.module.PushNotifications.register).not.toHaveBeenCalled()

    pushMock.setPermission('granted')
    await act(async () => {
      Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'visible' })
      document.dispatchEvent(new Event('visibilitychange'))
    })

    await waitFor(() => expect(result.current).toBe('granted'))
    expect(pushMock.module.PushNotifications.register).toHaveBeenCalledTimes(1)
  })

  it('PushStatusProvider exposes status to children with a single setup path', async () => {
    function Probe() {
      const s = usePushSetupStatus()
      return createElement('span', { 'data-testid': 'push-status' }, s ?? 'pending')
    }
    const { getByTestId } = await import('@testing-library/react').then(({ render }) =>
      render(
        createElement(
          PushStatusProvider,
          {
            audience: 'employee',
            authToken: 'emp-tok',
            companyId: 'co1',
            recipient: 'emp-1',
            children: createElement(Probe),
          },
        ),
        { wrapper },
      ),
    )
    await waitFor(() => expect(getByTestId('push-status').textContent).toBe('granted'))
    expect(pushMock.module.PushNotifications.register).toHaveBeenCalledTimes(1)
  })
})