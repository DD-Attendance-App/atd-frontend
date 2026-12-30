import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '../auth/AuthContext'
import { ApiError, apiFetch } from '../lib/api'
import { invalidateAfterAttendance } from '../lib/invalidate'
import { adminQueryKey, androidUi } from '../lib/android-ui'
import { useWarehouse } from '../lib/warehouse'
import type { AttendanceSetting } from '../types'

export type RegisterSetting = Pick<AttendanceSetting, 'code' | 'label' | 'color' | 'text_color' | 'sort_order' | 'is_active'>
type Row = {
  id: string
  emp_code: string
  name: string
  warehouse_id: string | null
  status: string | null
  revision: string | null
  protected: boolean
  day_kind?: 'working' | 'weekly_off' | 'holiday'
}
type Day = {
  date: string
  company_id: string
  warehouse_id: string | null
  complete: boolean
  count: number
  employees: Row[]
  settings: RegisterSetting[]
}
type Edit = { original: Row; value: string }
type Draft = Record<string, Edit>
type State = { draft: Draft; msg?: string; ok?: boolean; review?: boolean }
const empty: State = { draft: {} }
const incomplete = 'Unable to verify the full attendance register. Reload before editing.'

function validDay(data: Day, company: string, warehouse: string | null, date: string) {
  return data?.complete === true && data.company_id === company && data.warehouse_id === warehouse
    && data.date === date && Array.isArray(data.employees) && data.count === data.employees.length
    && new Set(data.employees.map(e => e.id)).size === data.count
    && data.employees.every(e => e.id && (warehouse == null || e.warehouse_id === warehouse)
      && (e.warehouse_id === null || typeof e.warehouse_id === 'string') && typeof e.protected === 'boolean'
      && ((e.status === null && e.revision === null)
        || (typeof e.status === 'string' && e.status && typeof e.revision === 'string' && e.revision))
      && (e.day_kind == null || e.day_kind === 'working' || e.day_kind === 'weekly_off' || e.day_kind === 'holiday'))
    && Array.isArray(data.settings) && data.settings.every(s => s.is_active && s.code)
}

function edit(draft: Draft, row: Row, value: string) {
  const original = draft[row.id]?.original ?? row
  if (value === (original.status ?? '')) delete draft[row.id]
  else draft[row.id] = { original, value }
}

function changesFor(draft: Draft) {
  return Object.values(draft).map(({ original, value }) => {
    const base = { employee_id: original.id, warehouse_id: original.warehouse_id, expected: original.revision }
    return value ? { ...base, op: 'set', status: value } : { ...base, op: 'clear' }
  })
}

// The Android register can keep drafts across visits. The holiday prompt
// uses its own state, and drafts never go into persistent storage.
function useDraftStore() {
  const [states, setStates] = useState<Record<string, State>>({})
  const busy = useRef(false)
  const [pending, setPending] = useState(false)
  return { states, setStates, busy, pending, setPending }
}

const DraftContext = createContext<ReturnType<typeof useDraftStore> | null>(null)

export function AttendanceDraftProvider({ children }: { children: ReactNode }) {
  const store = useDraftStore()
  return <DraftContext.Provider value={store}>{children}</DraftContext.Provider>
}

export function useAttendanceRegister(date: string, enabled = true, restoreDrafts = false) {
  const { admin, adminToken } = useAuth()
  const { activeWarehouseId: warehouse, warehouseLabel } = useWarehouse()
  const company = admin?.company_id
  const qc = useQueryClient()
  const key = adminQueryKey(admin, 'attendance-day', admin?.id, warehouse, date)
  const scope = JSON.stringify(key)
  const local = useDraftStore()
  const shared = useContext(DraftContext)
  const { states, setStates, busy, pending, setPending } = (restoreDrafts && shared) || local
  const state = states[scope] ?? empty
  const { draft } = state
  const canRead = !!(enabled && adminToken && company && date)
  // Pin both requests to this render's authenticated scope, even if the user
  // switches company while a response is in flight.
  const options = { token: adminToken!, headers: { 'X-Company-Id': company! } }
  const queryFn = async ({ signal }: { signal: AbortSignal }) => {
    const params = new URLSearchParams({ date })
    if (warehouse) params.set('warehouse_id', warehouse)
    const data = await apiFetch<Day>('/api/admin/attendance/day?' + params, { ...options, signal })
    if (!validDay(data, company!, warehouse, date)) throw new Error(incomplete)
    return data
  }
  const query = useQuery({
    queryKey: key,
    queryFn,
    enabled: canRead,
    retry: false,
  })
  const scopeMatches = !!query.data && validDay(query.data, company!, warehouse, date)
  const day = canRead && scopeMatches ? query.data : undefined
  const employees = day?.employees ?? []
  const settings = day?.settings ?? []
  const byId = useMemo(() => new Map(employees.map(row => [row.id, row])), [employees])
  const registerReady = canRead && scopeMatches && query.isSuccess
  const scopeLoading = canRead && !registerReady && (query.isLoading || query.isFetching)
  const writable = registerReady && !!admin?.permissions?.includes('attendance:edit') && !pending
  const edits = Object.values(draft)
  const blocked = edits.some(({ original, value }) => {
    const row = byId.get(original.id)
    return !row || row.protected || row.warehouse_id !== original.warehouse_id
      || (value && !settings.some(s => s.code === value))
  })
  const stale = edits.some(({ original }) => byId.get(original.id)?.revision !== original.revision)
  const review = !!day && !!edits.length && (state.review || stale || blocked)
  const statusFor = (id: string) => draft[id]?.value ?? byId.get(id)?.status ?? ''
  const calendarHint = (id: string) => {
    const row = byId.get(id)
    if (!row || statusFor(id) || !row.day_kind || row.day_kind === 'working') return ''
    return row.day_kind === 'weekly_off' ? 'Weekly off · no mark required' : 'Holiday · no mark required'
  }
  const pendingMark = (id: string) => {
    const row = byId.get(id)
    return !statusFor(id) && (!row?.day_kind || row.day_kind === 'working')
  }

  function replace(next: State) {
    setStates(prev => ({ ...prev, [scope]: next }))
  }
  const mark = useCallback((rows: Row[], value: string) => {
    if (!writable || busy.current || review) return
    setStates(prev => {
      const next = { ...prev[scope]?.draft }
      for (const row of rows) if (!row.protected) edit(next, row, value)
      return { ...prev, [scope]: { draft: next } }
    })
  }, [writable, review, scope, setStates, busy])
  function cycle(id: string, codes: string[]) {
    const row = byId.get(id)
    if (row && codes.length > 1) mark([row], codes[(Math.max(0, codes.indexOf(statusFor(id))) + 1) % codes.length])
  }
  function markAll(status: string) {
    mark(employees.filter(e => status !== 'HD' || (e.status === null && !statusFor(e.id))), status)
  }
  const markSelected = useCallback((ids: string[], status: string) => {
    const set = new Set(ids)
    mark(employees.filter(e => set.has(e.id) && (status !== 'HD' || (e.status === null && !statusFor(e.id)))), status)
  }, [mark, employees, draft, byId])
  function acceptLatest() {
    if (!writable || busy.current || blocked) return
    const next: Draft = {}
    for (const { original, value } of edits) edit(next, byId.get(original.id)!, value)
    replace({ draft: next })
  }
  function clearDraft() {
    if (!busy.current) replace(empty)
  }

  const holidays = employees.filter(e => !e.protected && e.status === null)
  async function save(holiday = false) {
    if (!writable || busy.current || review || (androidUi() && query.isFetching)) return false
    const submission = holiday ? {} : draft
    if (holiday) for (const row of holidays) edit(submission, row, 'HD')
    const changes = changesFor(submission)
    if (!changes.length) return false
    busy.current = true
    setPending(true)
    let confirmed = false
    let failure: unknown
    try {
      try {
        const ack = await apiFetch<{ saved: number; date: string }>('/api/admin/attendance/bulk', {
          ...options, method: 'POST', body: JSON.stringify({ date, warehouse_id: warehouse, changes }),
        })
        confirmed = ack.date === date && ack.saved === changes.length
      } catch (error) {
        failure = error
      }

      // A failed connection may have lost the acknowledgement after commit.
      // Cancel older reads and verify every intended value without replaying the POST.
      await qc.cancelQueries({ queryKey: key, exact: true })
      const latest = await qc.fetchQuery({ queryKey: key, queryFn, retry: false, staleTime: 0 })
      const matches = Object.values(submission).every(({ original, value }) =>
        latest.employees.some(row => row.id === original.id && row.warehouse_id === original.warehouse_id
          && (row.status ?? '') === value))
      const rejected = failure instanceof ApiError && failure.status >= 400 && failure.status < 500
      if (matches && !rejected) {
        replace({ draft: {}, msg: confirmed ? 'Attendance saved' : 'Latest attendance matches your changes.', ok: true })
        void invalidateAfterAttendance(qc, company, key)
        return true
      }
      replace({
        draft, review: true,
        msg: failure instanceof ApiError && failure.status
          ? failure.message : 'Could not confirm every change. Review the latest attendance before saving.',
      })
      return false
    } catch {
      replace({ draft, review: true, msg: 'Save outcome unknown. Reload and review before trying again.' })
      return false
    } finally {
      busy.current = false
      setPending(false)
    }
  }

  async function applyDateRange(from: string, to: string, status: string, employeeIds?: string[]) {
    if (!writable || !adminToken || (androidUi() && query.isFetching)) return null
    const allow = employeeIds ? new Set(employeeIds) : null
    const targets = employees.filter(e => !e.protected && (!allow || allow.has(e.id)))
    if (!targets.length) {
      return {
        summary: { days: 0, succeeded: 0, failed: 0 },
        results: [] as { date: string; ok: boolean; error?: string }[],
        retry_hint: null,
      }
    }
    const changes = targets.map(e => ({
      employee_id: e.id,
      op: 'set' as const,
      status,
      expected: null as string | null,
    }))
    const res = await apiFetch<{
      results: { date: string; ok: boolean; error?: string }[]
      summary: { days: number; succeeded: number; failed: number }
      retry_hint: string | null
    }>('/api/admin/attendance/range', {
      ...options,
      method: 'POST',
      body: JSON.stringify({ date_from: from, date_to: to, warehouse_id: warehouse, changes }),
    })
    void invalidateAfterAttendance(qc, company)
    return res
  }

  return {
    employees, settings, warehouseLabel, draft, dirtyCount: edits.length, statusFor, calendarHint, pendingMark,
    marked: employees.filter(e => statusFor(e.id)).length,
    pending,
    registerReady,
    scopeLoading,
    scopeEmpty: registerReady && employees.length === 0,
    loading: scopeLoading,
    fetching: query.isFetching,
    canEdit: writable && !review,
    refreshing: androidUi() && query.isFetching && registerReady,
    error: !canRead || query.isError ? incomplete : '',
    reload: () => query.refetch(), cycle, markAll, markSelected, clearDraft, save, applyDateRange,
    msg: state.msg, ok: state.ok, holidays, acceptLatest, blocked,
    review: review ? edits.map(({ original, value }) => {
      const latest = byId.get(original.id)
      return `${original.emp_code}: current ${latest ? latest.status ?? 'blank' : 'unavailable'}, yours ${value || 'blank'}`
    }) : [],
  }
}

export function AttendanceFeedback({
  register,
  mobile,
}: {
  register: ReturnType<typeof useAttendanceRegister>
  mobile?: boolean
}) {
  const { error, msg, ok, review, blocked, pending, reload, acceptLatest, clearDraft } = register
  if (!error && !msg && !review.length) return null
  const cls = mobile
    ? (ok && !error ? 'm3-banner m3-banner--ok' : 'm3-banner m3-banner--danger')
    : (ok && !error ? 'alert alert--ok' : 'alert alert--danger')
  return (
    <div className={cls} role="status">
      {msg && <p>{msg}</p>}
      {error && <p>{error} <button type="button" onClick={() => void reload()}>Reload</button></p>}
      {review.length > 0 && (
        <>
          <p>Review changes before saving again. {blocked && 'A change is no longer allowed. Undo and reselect available marks.'}</p>
          <ol>{review.map((line, index) => <li key={index}>{line}</li>)}</ol>
          <button type="button" disabled={pending} onClick={clearDraft}>Use latest marks</button>
          {!blocked && <button type="button" disabled={pending} onClick={acceptLatest}>Keep my edits for review</button>}
        </>
      )}
    </div>
  )
}
