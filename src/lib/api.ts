const API_BASE = import.meta.env.VITE_API_URL ?? ''

export class ApiError extends Error {
  status: number
  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}

async function parseError(res: Response): Promise<string> {
  try {
    const body = await res.json()
    return body.error ?? `Request failed (${res.status})`
  } catch {
    return `Request failed (${res.status})`
  }
}

export async function apiFetch<T>(
  path: string,
  opts: RequestInit & { token?: string } = {},
): Promise<T> {
  const { token, headers, ...rest } = opts
  const isForm = typeof FormData !== 'undefined' && rest.body instanceof FormData
  const hasJsonBody = rest.body != null && !isForm
  const res = await fetch(`${API_BASE}${path}`, {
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

/** Binary download (Excel etc.) */
export async function apiDownload(path: string, token?: string, fallbackName = 'download.bin') {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  })
  if (!res.ok) throw new ApiError(await parseError(res), res.status)
  const blob = await res.blob()
  const cd = res.headers.get('Content-Disposition') || ''
  const match = cd.match(/filename="?([^"]+)"?/i)
  const filename = match?.[1] || fallbackName
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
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
