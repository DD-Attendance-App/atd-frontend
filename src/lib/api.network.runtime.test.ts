import { afterEach, describe, expect, it, vi } from 'vitest'

describe('api network wake-up', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.resetModules()
  })

  it('retries after health probe when the first fetch fails', async () => {
    let calls = 0
    vi.stubGlobal('fetch', vi.fn(async (url: string) => {
      calls += 1
      if (String(url).endsWith('/health')) {
        return new Response(JSON.stringify({ ok: true }), { status: 200 })
      }
      if (calls <= 2) {
        throw new TypeError('Failed to fetch')
      }
      return new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    }))

    const { apiGet: freshGet } = await import('./api')
    const data = await freshGet<{ ok: boolean }>('/api/test')
    expect(data.ok).toBe(true)
    expect(calls).toBeGreaterThanOrEqual(3)
  })
})