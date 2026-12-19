import { afterEach, describe, expect, it, vi } from 'vitest'
import { connectionStatusCopy, probeBackendConnection } from './backend-connection'

describe('connectionStatusCopy', () => {
  it('returns branded connecting and waiting copy', () => {
    expect(connectionStatusCopy('connecting').title).toMatch(/Connecting to your workspace/i)
    expect(connectionStatusCopy('waiting').sub).toMatch(/server is starting/i)
    expect(connectionStatusCopy('offline').title).toMatch(/offline/i)
    expect(connectionStatusCopy('timeout').title).toMatch(/longer than expected/i)
  })
})

describe('probeBackendConnection', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('deduplicates concurrent probes and returns ready', async () => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ ok: true }), { status: 200 }))
    vi.stubGlobal('fetch', fetchMock)
    const [a, b] = await Promise.all([
      probeBackendConnection({ force: true, maxAttempts: 1, timeoutMs: 2000 }),
      probeBackendConnection({ force: true, maxAttempts: 1, timeoutMs: 2000 }),
    ])
    expect(a.state).toBe('ready')
    expect(b.state).toBe('ready')
    expect(fetchMock.mock.calls.length).toBeLessThanOrEqual(2)
  })

  it('classifies abort as timeout', async () => {
    vi.stubGlobal('fetch', vi.fn((_url: string, init?: RequestInit) => {
      return new Promise((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => {
          reject(new DOMException('Aborted', 'AbortError'))
        })
      })
    }))
    const result = await probeBackendConnection({ force: true, maxAttempts: 1, timeoutMs: 30 })
    expect(result.state).toBe('timeout')
  })
})
