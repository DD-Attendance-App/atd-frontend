import { isNativeApp } from './platform'

const API_BASE = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '')

export class ApiError extends Error {
  status: number
  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}

function resolveApiUrl(path: string): string {
  if (/^https?:\/\//i.test(path)) return path
  const normalized = path.startsWith('/') ? path : `/${path}`
  if (API_BASE) return `${API_BASE}${normalized}`
  // Same-origin /api (Vite dev proxy or nginx in web production).
  if (import.meta.env.DEV || !isNativeApp()) return normalized
  throw new ApiError(
    'Server URL is not configured in this app build (VITE_API_URL). Rebuild the APK with your production API URL.',
    0,
  )
}

async function parseError(res: Response): Promise<string> {
  try {
    const body = await res.json()
    if (typeof body.error === 'string') return body.error
    if (body.error) return JSON.stringify(body.error)
    return `Request failed (${res.status})`
  } catch {
    return `Request failed (${res.status})`
  }
}

async function safeFetch(url: string, init: RequestInit): Promise<Response> {
  try {
    return await fetch(url, init)
  } catch (e) {
    const hint =
      e instanceof TypeError && e.message === 'Failed to fetch'
        ? `Cannot reach the API${API_BASE ? ` at ${API_BASE}` : ''}. Check internet, HTTPS certificate, and server CORS (include https://localhost for the Android app).`
        : e instanceof Error
          ? e.message
          : 'Network error'
    throw new ApiError(hint, 0)
  }
}

export async function apiFetch<T>(
  path: string,
  opts: RequestInit & { token?: string } = {},
): Promise<T> {
  const { token, headers, ...rest } = opts
  const isForm = typeof FormData !== 'undefined' && rest.body instanceof FormData
  const hasJsonBody = rest.body != null && !isForm
  const res = await safeFetch(resolveApiUrl(path), {
    ...rest,
    headers: {
      ...(hasJsonBody ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
  })
  if (!res.ok) throw new ApiError(await parseError(res), res.status)
  if (res.status === 204) return undefined as T
  return res.json() as Promise<T>
}

/** Multipart upload (do not set Content-Type — browser sets boundary). */
export function apiUpload<T>(path: string, formData: FormData, token?: string) {
  return apiFetch<T>(path, { method: 'POST', token, body: formData })
}

function parseFilename(cd: string, fallback: string) {
  const m = /filename\*=UTF-8''([^;]+)|filename="?([^"]+)"?/i.exec(cd)
  if (!m) return fallback
  try {
    return decodeURIComponent(m[1] || m[2] || fallback)
  } catch {
    return m[2] || m[1] || fallback
  }
}

async function downloadBlob(blob: Blob, filename: string) {
  const file = new File([blob], filename, {
    type: blob.type || 'application/octet-stream',
  })

  if (
    isNativeApp()
    && typeof navigator !== 'undefined'
    && typeof navigator.share === 'function'
    && navigator.canShare?.({ files: [file] })
  ) {
    try {
      await navigator.share({ files: [file], title: filename })
      return
    } catch (e) {
      if (e instanceof Error && e.name === 'AbortError') return
    }
  }

  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.rel = 'noopener'
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}

/** Binary download (Excel etc.) */
export async function apiDownload(path: string, token?: string, fallbackName = 'download.bin') {
  const res = await safeFetch(resolveApiUrl(path), {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  })
  if (!res.ok) throw new ApiError(await parseError(res), res.status)
  const blob = await res.blob()
  const cd = res.headers.get('Content-Disposition') || ''
  const filename = parseFilename(cd, fallbackName)
  await downloadBlob(blob, filename)
}

export function apiGet<T>(path: string, token?: string) {
  return apiFetch<T>(path, { method: 'GET', token })
}

export function apiPost<T>(path: string, body?: unknown, token?: string) {
  return apiFetch<T>(path, {
    method: 'POST',
    token,
    body: body != null ? JSON.stringify(body) : undefined,
  })
}

export function apiPatch<T>(path: string, body?: unknown, token?: string) {
  return apiFetch<T>(path, {
    method: 'PATCH',
    token,
    body: body != null ? JSON.stringify(body) : undefined,
  })
}

export function apiPut<T>(path: string, body?: unknown, token?: string) {
  return apiFetch<T>(path, {
    method: 'PUT',
    token,
    body: body != null ? JSON.stringify(body) : undefined,
  })
}

export function apiDelete<T>(path: string, token?: string) {
  return apiFetch<T>(path, { method: 'DELETE', token })
}