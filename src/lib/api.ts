import { Capacitor } from '@capacitor/core'
import { Directory, Filesystem } from '@capacitor/filesystem'
import { Share } from '@capacitor/share'
import { AttivroDocumentExport } from '../plugins/attivro-document-export'
import { isNativeApp } from './platform'
import { ApiError } from './api-error'
import { probeBackendConnection } from './backend-connection'
import { humanizeApiError } from './humanize-api-error'
import { assertSpreadsheetBlob } from './spreadsheet-validation'

export { ApiError } from './api-error'

export type DownloadResult = {
  filename: string
  savedTo?: string
  via: 'share' | 'anchor' | 'filesystem' | 'saf'
}

const API_BASE = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '')

/** Baked VITE_API_URL without trailing slash (empty in web dev → Vite proxy). */
export function getApiBaseUrl(): string {
  return API_BASE
}

/** Active company for X-Company-Id (P1-C14). Set from AuthContext. */
let activeCompanyId: string | null = null

export function setActiveCompanyId(id: string | null) {
  activeCompanyId = id
}

export function getActiveCompanyId() {
  return activeCompanyId
}

function tenantHeaders(): Record<string, string> {
  return activeCompanyId ? { 'X-Company-Id': activeCompanyId } : {}
}

export function apiAbsoluteUrl(path: string): string {
  return resolveApiUrl(path)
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

async function parseError(res: Response): Promise<{ message: string; code?: string; update?: { android_min_version_name?: string; android_min_version_code?: number; web?: string } }> {
  try {
    const body = await res.json()
    const message = typeof body.error === 'string'
      ? body.error
      : body.error
        ? JSON.stringify(body.error)
        : `Request failed (${res.status})`
    return { message, code: typeof body.code === 'string' ? body.code : undefined, update: body.update }
  } catch {
    return { message: `Request failed (${res.status})` }
  }
}

export function isBrowserNetworkFailure(e: unknown): boolean {
  return e instanceof TypeError && e.message === 'Failed to fetch'
}

function networkApiError(message: string): ApiError {
  return new ApiError(humanizeApiError(message), 0)
}

function isSafeMethod(init: RequestInit) {
  const method = (init.method ?? 'GET').toUpperCase()
  return method === 'GET' || method === 'HEAD' || method === 'OPTIONS'
}

async function safeFetch(url: string, init: RequestInit): Promise<Response> {
  const request = () => fetch(url, init)
  try {
    return await request()
  } catch (e) {
    if (!isBrowserNetworkFailure(e)) {
      throw networkApiError(e instanceof Error ? e.message : 'Network error')
    }
    if (!isSafeMethod(init)) {
      throw networkApiError(e instanceof Error ? e.message : 'Network error')
    }
    const probe = await probeBackendConnection({ force: true })
    if (probe.state === 'ready') {
      try {
        return await request()
      } catch (retryErr) {
        if (isBrowserNetworkFailure(retryErr)) {
          throw networkApiError(probe.message || 'Could not reach the server')
        }
        throw networkApiError(retryErr instanceof Error ? retryErr.message : 'Network error')
      }
    }
    throw networkApiError(probe.message || 'Could not reach the server')
  }
}

const GATEWAY_RETRY_STATUSES = new Set([502, 503, 504])

export async function apiFetch<T>(
  path: string,
  opts: RequestInit & { token?: string } = {},
): Promise<T> {
  const { token, headers, ...rest } = opts
  const isForm = typeof FormData !== 'undefined' && rest.body instanceof FormData
  const hasJsonBody = rest.body != null && !isForm
  const fetchOpts: RequestInit = {
    ...rest,
    headers: {
      ...(hasJsonBody ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...tenantHeaders(),
      ...headers,
    },
  }
  let res = await safeFetch(resolveApiUrl(path), fetchOpts)
  const method = (fetchOpts.method ?? 'GET').toUpperCase()
  const safeGatewayRetry = method === 'GET' || method === 'HEAD' || method === 'OPTIONS'
  if (safeGatewayRetry && GATEWAY_RETRY_STATUSES.has(res.status)) {
    const probe = await probeBackendConnection({ force: true })
    if (probe.state === 'ready') {
      res = await safeFetch(resolveApiUrl(path), fetchOpts)
    }
  }
  if (!res.ok) {
    const err = await parseError(res)
    throw new ApiError(humanizeApiError(err.message), res.status, { code: err.code, update: err.update })
  }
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

async function blobToBase64(blob: Blob): Promise<string> {
  const buffer = await blob.arrayBuffer()
  const bytes = new Uint8Array(buffer)
  let binary = ''
  const chunk = 0x8000
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk))
  }
  return btoa(binary)
}

export { assertSpreadsheetBlob } from './spreadsheet-validation'

export type NativeExportMode = 'save' | 'share'

async function writeReportToAppCache(base64: string, safeName: string): Promise<string> {
  const relPath = `attivro-${Date.now()}-${safeName}`
  await Filesystem.writeFile({
    path: relPath,
    data: base64,
    directory: Directory.Cache,
    recursive: true,
  })
  return relPath
}

async function shareCachedReport(uri: string, safeName: string, relPath: string): Promise<DownloadResult> {
  try {
    await Share.share({
      title: safeName,
      text: 'Attivro Excel report',
      files: [uri],
      dialogTitle: 'Save or share report',
    })
    return { filename: safeName, savedTo: relPath, via: 'share' }
  } catch (e) {
    if (e instanceof Error && e.name === 'AbortError') {
      return { filename: safeName, savedTo: relPath, via: 'share' }
    }
    throw new ApiError('Could not open share sheet. Try Save to device again.', 0)
  }
}

async function saveNativeReport(
  blob: Blob,
  filename: string,
  mode: NativeExportMode = 'save',
): Promise<DownloadResult> {
  const safeName = filename.replace(/[^\w.\-() ]+/g, '_')
  const base64 = await blobToBase64(blob)
  const mime = blob.type || 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'

  if (Capacitor.getPlatform() === 'android' && mode === 'save') {
    try {
      const saf = await AttivroDocumentExport.saveSpreadsheet({ fileName: safeName, base64 })
      if (saf.saved) {
        return { filename: safeName, savedTo: saf.uri ?? safeName, via: 'saf' }
      }
      if (saf.cancelled) {
        throw new ApiError('Save cancelled', 0)
      }
    } catch (e) {
      if (e instanceof ApiError) throw e
      /* Fall through to cache + share */
    }
  }

  let relPath: string
  try {
    relPath = await writeReportToAppCache(base64, safeName)
  } catch {
    throw new ApiError('Could not prepare the file for export. Free storage and retry.', 0)
  }

  const { uri } = await Filesystem.getUri({
    path: relPath,
    directory: Directory.Cache,
  })

  if (mode === 'share' || Capacitor.getPlatform() === 'android') {
    return shareCachedReport(uri, safeName, relPath)
  }

  try {
    const file = new File([blob], safeName, { type: mime })
    if (navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file], title: safeName })
      return { filename: safeName, savedTo: relPath, via: 'share' }
    }
  } catch {
    /* fall through */
  }
  return shareCachedReport(uri, safeName, relPath)
}

async function downloadBlob(
  blob: Blob,
  filename: string,
  nativeMode: NativeExportMode = 'save',
): Promise<DownloadResult> {
  if (isNativeApp() && Capacitor.isNativePlatform()) {
    return saveNativeReport(blob, filename, nativeMode)
  }

  const file = new File([blob], filename, {
    type: blob.type || 'application/octet-stream',
  })

  if (
    typeof navigator !== 'undefined'
    && typeof navigator.share === 'function'
    && navigator.canShare?.({ files: [file] })
  ) {
    try {
      await navigator.share({ files: [file], title: filename })
      return { filename, via: 'share' }
    } catch (e) {
      if (e instanceof Error && e.name === 'AbortError') {
        return { filename, via: 'share' }
      }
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
  return { filename, via: 'anchor' }
}

/** Binary download (Excel etc.) */
export async function apiDownload(
  path: string,
  token?: string,
  fallbackName = 'download.bin',
  opts?: { nativeMode?: NativeExportMode },
): Promise<DownloadResult> {
  const res = await safeFetch(resolveApiUrl(path), {
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...tenantHeaders(),
    },
  })
  if (!res.ok) {
    const err = await parseError(res)
    throw new ApiError(humanizeApiError(err.message), res.status, { code: err.code, update: err.update })
  }
  const blob = await res.blob()
  const cd = res.headers.get('Content-Disposition') || ''
  const filename = parseFilename(cd, fallbackName)
  await assertSpreadsheetBlob(blob, filename)
  return downloadBlob(blob, filename, opts?.nativeMode ?? 'save')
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