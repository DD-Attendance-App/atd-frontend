import { afterEach, describe, expect, it, vi } from 'vitest'

describe('api mutation gateway retry', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.resetModules()
  })

  it('does not replay POST after an ambiguous gateway response', async () => {
    let postCalls = 0
    vi.stubGlobal('fetch', vi.fn(async (url: string, init?: RequestInit) => {
      const method = (init?.method ?? 'GET').toUpperCase()
      if (String(url).endsWith('/health')) {
        return new Response(JSON.stringify({ ok: true }), { status: 200 })
      }
      if (method === 'POST') {
        postCalls += 1
        return new Response(JSON.stringify({ error: 'bad gateway' }), { status: 502 })
      }
      return new Response(JSON.stringify({ ok: true }), { status: 200 })
    }))

    const { apiPost } = await import('./api')
    await expect(apiPost('/api/admin/advances', { amount: 1 }, 'token')).rejects.toThrow()
    expect(postCalls).toBe(1)
  })

  it('does not replay POST after a browser network failure', async () => {
    let postCalls = 0
    let healthCalls = 0
    vi.stubGlobal('fetch', vi.fn(async (url: string, init?: RequestInit) => {
      if (String(url).endsWith('/health')) {
        healthCalls += 1
        return new Response(JSON.stringify({ ok: true }), { status: 200 })
      }
      const method = (init?.method ?? 'GET').toUpperCase()
      if (method === 'POST') {
        postCalls += 1
        throw new TypeError('Failed to fetch')
      }
      return new Response(JSON.stringify({ ok: true }), { status: 200 })
    }))

    const { apiPost } = await import('./api')
    await expect(apiPost('/api/admin/advances', { amount: 1, operation_key: '11111111-1111-4111-8111-111111111111' }, 'token')).rejects.toThrow()
    expect(postCalls).toBe(1)
    expect(healthCalls).toBe(0)
  })

  it.each(['POST', 'PUT', 'PATCH', 'DELETE'])('does not replay %s on timeouts or gateway errors', async method => {
    const { apiFetch } = await import('./api')
    for (const failure of [new DOMException('timeout', 'TimeoutError'), new DOMException('abort', 'AbortError'),
      new TypeError('Failed to fetch'), 429, 502, 503, 504]) {
      const fetch = vi.fn(async () => {
        if (typeof failure === 'number') return new Response('{}', { status: failure })
        throw failure
      })
      vi.stubGlobal('fetch', fetch)
      await expect(apiFetch('/api/admin/advances', { method })).rejects.toThrow()
      expect(fetch).toHaveBeenCalledTimes(1)
    }
  })

  it('still replays GET after gateway recovery', async () => {
    let getCalls = 0
    vi.stubGlobal('fetch', vi.fn(async (url: string, init?: RequestInit) => {
      const method = (init?.method ?? 'GET').toUpperCase()
      if (String(url).endsWith('/health')) {
        return new Response(JSON.stringify({ ok: true }), { status: 200 })
      }
      if (method === 'GET') {
        getCalls += 1
        if (getCalls === 1) {
          return new Response(JSON.stringify({ error: 'bad gateway' }), { status: 503 })
        }
        return new Response(JSON.stringify({ ok: true }), { status: 200, headers: { 'Content-Type': 'application/json' } })
      }
      return new Response('{}', { status: 200 })
    }))

    const { apiGet } = await import('./api')
    const data = await apiGet<{ ok: boolean }>('/api/admin/salary', 'token')
    expect(data.ok).toBe(true)
    expect(getCalls).toBe(2)
  })
})
