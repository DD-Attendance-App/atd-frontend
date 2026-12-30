import { ApiError } from './api-error'

export type BackendConnectionState =
  | 'idle'
  | 'connecting'
  | 'waiting'
  | 'ready'
  | 'offline'
  | 'timeout'
  | 'error'

export type BackendConnectionResult = {
  state: BackendConnectionState
  message: string
  detail?: string
  elapsedMs: number
}

const API_BASE = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '')
/** Render free tier cold start can exceed ~30s; bounded retries avoid instant login failures. */
const DEFAULT_TIMEOUT_MS = 15_000
const SLOW_HINT_MS = 2_500
const MAX_ATTEMPTS = 4

let inFlight: Promise<BackendConnectionResult> | null = null
let lastReadyAt = 0
const READY_TTL_MS = 30_000

function resolveHealthUrl(): string {
  if (API_BASE) return `${API_BASE}/health`
  if (typeof window !== 'undefined' && window.location?.origin) {
    return `${window.location.origin}/health`
  }
  return '/health'
}

function classifyNetworkError(err: unknown): BackendConnectionState {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return 'offline'
  if (err instanceof DOMException && err.name === 'AbortError') return 'timeout'
  if (err instanceof Error && /abort|timeout/i.test(err.message)) return 'timeout'
  return 'error'
}

async function probeOnce(signal: AbortSignal): Promise<void> {
  const res = await fetch(resolveHealthUrl(), {
    method: 'GET',
    cache: 'no-store',
    signal,
    headers: { Accept: 'application/json' },
  })
  if (!res.ok) {
    throw new ApiError(`Server responded ${res.status}`, res.status)
  }
}

/**
 * Bounded health probe for native/web wake-up.
 * Deduplicates concurrent callers. Does not poll aggressively.
 */
export async function probeBackendConnection(options?: {
  timeoutMs?: number
  maxAttempts?: number
  force?: boolean
  onProgress?: (state: BackendConnectionState, elapsedMs: number) => void
}): Promise<BackendConnectionResult> {
  const now = Date.now()
  if (!options?.force && lastReadyAt && now - lastReadyAt < READY_TTL_MS) {
    return {
      state: 'ready',
      message: 'Connected',
      elapsedMs: 0,
    }
  }

  if (inFlight && !options?.force) return inFlight

  const timeoutMs = options?.timeoutMs ?? DEFAULT_TIMEOUT_MS
  const maxAttempts = options?.maxAttempts ?? MAX_ATTEMPTS
  const started = Date.now()

  inFlight = (async () => {
    options?.onProgress?.('connecting', 0)
    let lastState: BackendConnectionState = 'connecting'
    let lastDetail = ''

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      const elapsed = Date.now() - started
      if (elapsed >= SLOW_HINT_MS) {
        lastState = 'waiting'
        options?.onProgress?.('waiting', elapsed)
      } else {
        options?.onProgress?.('connecting', elapsed)
      }

      const controller = new AbortController()
      const timer = setTimeout(() => controller.abort(), timeoutMs)
      try {
        await probeOnce(controller.signal)
        lastReadyAt = Date.now()
        const result: BackendConnectionResult = {
          state: 'ready',
          message: 'Connected',
          elapsedMs: Date.now() - started,
        }
        return result
      } catch (err) {
        lastState = classifyNetworkError(err)
        lastDetail = err instanceof Error ? err.message : 'Connection failed'
        if (attempt < maxAttempts && lastState !== 'offline') {
          await new Promise(r => setTimeout(r, 400 * attempt))
          continue
        }
        const result: BackendConnectionResult = {
          state: lastState,
          message:
            lastState === 'offline'
              ? 'You appear to be offline'
              : lastState === 'timeout'
                ? 'Connection timed out'
                : 'Could not reach the server',
          detail: lastDetail,
          elapsedMs: Date.now() - started,
        }
        return result
      } finally {
        clearTimeout(timer)
      }
    }

    return {
      state: 'error',
      message: 'Could not reach the server',
      detail: lastDetail,
      elapsedMs: Date.now() - started,
    }
  })()

  try {
    return await inFlight
  } finally {
    inFlight = null
  }
}

export function connectionStatusCopy(state: BackendConnectionState): { title: string; sub: string } {
  switch (state) {
    case 'connecting':
      return { title: 'Connecting to your workspace', sub: 'Getting things ready for you' }
    case 'waiting':
      return {
        title: 'Getting things ready for you',
        sub: 'This may take a little longer if the server is starting.',
      }
    case 'offline':
      return { title: 'You are offline', sub: 'Check your connection, then try again.' }
    case 'timeout':
      return {
        title: 'Taking longer than expected',
        sub: 'The server did not respond in time. You can retry.',
      }
    case 'error':
      return { title: 'Could not connect', sub: 'Something went wrong reaching Attivro.' }
    case 'ready':
      return { title: 'Connected', sub: 'Loading your workspace…' }
    default:
      return { title: 'Attivro', sub: 'Preparing…' }
  }
}
