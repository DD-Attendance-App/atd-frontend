import { useEffect, useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Save } from 'lucide-react'
import { useAuth } from '../../auth/AuthContext'
import { openDatePicker } from '../../components/DateField'
import { Alert, LoadingState, PageStack, PageSticky, ProcessOverlay, Spinner } from '../../components/ui'
import { apiGet, apiPost } from '../../lib/api'
import { todayISO } from '../../lib/format'
import { invalidateAfterAttendance } from '../../lib/invalidate'
import { useWarehouse } from '../../lib/warehouse'
import type { AttendanceRecord, AttendanceSetting, Employee } from '../../types'
import { tenantQueryKey } from '../../lib/tenant-query'
import { useNativeMobileV3 } from '../../mobile/integration/useNativeMobileV3'
import { AttendanceMobileContent } from '../../mobile/app/admin/AttendanceMobileContent'

/** First click from empty → P, then common statuses, then any custom types */
const CYCLE_PRIORITY = ['P', 'A', 'H', 'L', 'OT', '2P', '2OT', '3OT', 'HD', 'WO', 'LP']

/** Fast bulk actions shown as “All …” chips (only if that code is active) */
const QUICK_ALL: { code: string; short: string }[] = [
  { code: 'P', short: 'Present all' },
  { code: 'H', short: 'Half day all' },
  { code: 'HD', short: 'Holiday all' },
  { code: 'WO', short: 'Week off all' },
  { code: 'A', short: 'Absent all' },
  { code: 'L', short: 'Leave all' },
  { code: 'OT', short: 'OT all' },
]

function buildCycle(settings: AttendanceSetting[]): string[] {
  const active = [...settings]
    .filter(s => s.is_active)
    .sort((a, b) => (a.sort_order ?? 99) - (b.sort_order ?? 99))

  const byCode = new Map(active.map(s => [s.code, s]))
  const ordered: string[] = []

  for (const code of CYCLE_PRIORITY) {
    if (byCode.has(code)) {
      ordered.push(code)
      byCode.delete(code)
    }
  }
  for (const s of active) {
    if (byCode.has(s.code)) ordered.push(s.code)
  }

  return ['', ...ordered]
}

export function AttendancePage() {
  if (useNativeMobileV3()) return <AttendanceMobileContent />
  return <AttendancePageDesktop />
}

function AttendancePageDesktop() {
  const { admin, adminToken } = useAuth()
  const { activeWarehouseId, warehouseLabel } = useWarehouse()
  const qc = useQueryClient()
  const [date, setDate] = useState(todayISO())
  const d = new Date(date + 'T00:00:00')
  const month = d.getMonth() + 1
  const year = d.getFullYear()
  const [draft, setDraft] = useState<Record<string, string>>({})
  const [msg, setMsg] = useState('')

  const employeesQ = useQuery({
    queryKey: tenantQueryKey(admin?.company_id, 'employees', activeWarehouseId),
    queryFn: () => apiGet<{ employees: Employee[] }>(
      `/api/admin/employees${activeWarehouseId ? `?warehouse_id=${activeWarehouseId}` : ''}`,
      adminToken!,
    ),
    enabled: !!adminToken,
  })
  const settingsQ = useQuery({
    queryKey: tenantQueryKey(admin?.company_id, 'attendance-settings'),
    queryFn: () => apiGet<{ settings: AttendanceSetting[] }>('/api/admin/attendance/settings', adminToken!),
    enabled: !!adminToken,
  })
  const recordsQ = useQuery({
    queryKey: tenantQueryKey(admin?.company_id, 'attendance', month, year, activeWarehouseId),
    queryFn: () => apiGet<{ records: AttendanceRecord[] }>(
      `/api/admin/attendance?month=${month}&year=${year}`,
      adminToken!,
    ),
    enabled: !!adminToken,
  })

  // Don't carry draft marks across warehouses
  useEffect(() => {
    setDraft({})
    setMsg('')
  }, [activeWarehouseId])

  const activeSettings = useMemo(() => {
    return [...(settingsQ.data?.settings ?? [])]
      .filter(s => s.is_active)
      .sort((a, b) => (a.sort_order ?? 99) - (b.sort_order ?? 99))
  }, [settingsQ.data])

  const cycleCodes = useMemo(() => buildCycle(settingsQ.data?.settings ?? []), [settingsQ.data])

  const legendSettings = useMemo(() => {
    const map = new Map(activeSettings.map(s => [s.code, s]))
    const ordered: AttendanceSetting[] = []
    for (const code of CYCLE_PRIORITY) {
      const s = map.get(code)
      if (s) {
        ordered.push(s)
        map.delete(code)
      }
    }
    for (const s of activeSettings) {
      if (map.has(s.code)) ordered.push(s)
    }
    return ordered
  }, [activeSettings])

  const activeEmps = useMemo(
    () => (employeesQ.data?.employees ?? []).filter(e => e.is_active),
    [employeesQ.data],
  )

  const quickActions = useMemo(() => {
    const byCode = new Map(activeSettings.map(s => [s.code, s]))
    return QUICK_ALL.filter(q => byCode.has(q.code)).map(q => ({
      ...q,
      setting: byCode.get(q.code)!,
    }))
  }, [activeSettings])

  const statusFor = (empId: string) => {
    if (draft[empId] !== undefined) return draft[empId]
    return (recordsQ.data?.records ?? []).find(r => r.employee_id === empId && r.date === date)?.status ?? ''
  }

  const cycle = (empId: string) => {
    const cur = statusFor(empId)
    let idx = cycleCodes.indexOf(cur)
    if (idx < 0) idx = 0 // unknown / empty → next is P
    const next = cycleCodes[(idx + 1) % cycleCodes.length]
    setDraft(prev => ({ ...prev, [empId]: next }))
  }

  const markAll = (status: string) => {
    const next: Record<string, string> = {}
    for (const e of activeEmps) next[e.id] = status
    setDraft(next)
    setMsg('')
  }

  const clearDraft = () => {
    setDraft({})
    setMsg('')
  }

  const dirtyCount = Object.keys(draft).length
  const marked = activeEmps.filter(e => statusFor(e.id)).length

  const saveMut = useMutation({
    mutationFn: async () => {
      const marks = activeEmps
        .map(e => ({ employee_id: e.id, status: statusFor(e.id) }))
        .filter(m => m.status)
      return apiPost('/api/admin/attendance/bulk', { date, marks }, adminToken!)
    },
    onSuccess: () => {
      setDraft({})
      setMsg('Attendance saved')
      void invalidateAfterAttendance(qc)
    },
    onError: (e: Error) => setMsg(e.message),
  })

  const styleFor = (code: string) => {
    const s = activeSettings.find(x => x.code === code)
    if (!code || !s) return { background: 'var(--gray-50)', color: 'var(--text-muted)' }
    return { background: s.color, color: s.text_color }
  }

  return (
    <PageStack className="attendance-page">
      <PageSticky>
        <div className="page-head page-head--row att-head">
          <div className="page-head__main att-head__main">
            <h1>Attendance</h1>
            <p className="att-head__meta">
              <span className="att-head__wh">{warehouseLabel}</span>
              <span className="att-head__dot" aria-hidden />
              <span>Tap a name to cycle · first tap = Present</span>
              <span className="att-head__dot" aria-hidden />
              <span className="att-head__count">{marked}/{activeEmps.length} marked</span>
            </p>
          </div>
          <div className="date-input-wrap page-head__actions att-head__date">
            <input
              type="date"
              value={date}
              onChange={e => { setDate(e.target.value); setDraft({}); setMsg('') }}
              onClick={e => openDatePicker(e.currentTarget)}
              onFocus={e => openDatePicker(e.currentTarget)}
              className="btn btn--ghost date-input"
              aria-label="Attendance date"
            />
          </div>
        </div>

        <div className="attendance-quick desktop-only">
          <div className="attendance-quick__label">Mark all</div>
          <div className="attendance-quick__row">
            {quickActions.map(q => (
              <button
                key={q.code}
                type="button"
                className="attendance-quick__btn"
                style={{ background: q.setting.color, color: q.setting.text_color }}
                onClick={() => markAll(q.code)}
                disabled={activeEmps.length === 0}
              >
                {q.short}
              </button>
            ))}
            <button
              type="button"
              className="attendance-quick__btn attendance-quick__btn--clear"
              onClick={clearDraft}
              disabled={dirtyCount === 0}
            >
              Undo
            </button>
          </div>
        </div>

        <div className="att-toolbar mobile-only">
          <span className="att-toolbar__stat">{marked}/{activeEmps.length} marked</span>
          <label className="visually-hidden" htmlFor="att-bulk-mark">Bulk mark all employees</label>
          <select
            id="att-bulk-mark"
            className="att-bulk-select"
            defaultValue=""
            disabled={activeEmps.length === 0}
            onChange={e => {
              const v = e.target.value
              if (v) markAll(v)
              e.target.value = ''
            }}
          >
            <option value="">Bulk mark…</option>
            {quickActions.map(q => (
              <option key={q.code} value={q.code}>{q.short}</option>
            ))}
          </select>
          <button
            type="button"
            className="btn btn--ghost btn--sm"
            onClick={clearDraft}
            disabled={dirtyCount === 0}
          >
            Undo
          </button>
        </div>

        <div className="attendance-legend desktop-only" role="list" aria-label="Status legend">
          {legendSettings.map(s => (
            <span
              key={s.code}
              role="listitem"
              className="badge attendance-legend__item"
              style={{ background: s.color, color: s.text_color }}
            >
              {s.code} · {s.label}
            </span>
          ))}
        </div>

        <details className="att-legend-fold mobile-only">
          <summary>Status legend ({legendSettings.length})</summary>
          <div className="att-legend-fold__row" role="list" aria-label="Status legend">
            {legendSettings.map(s => (
              <span
                key={s.code}
                role="listitem"
                className="badge attendance-legend__item"
                style={{ background: s.color, color: s.text_color }}
              >
                {s.code}
              </span>
            ))}
          </div>
        </details>
      </PageSticky>

      {msg && (
        <Alert variant={msg.includes('saved') || msg === 'Attendance saved' ? 'ok' : 'danger'}>{msg}</Alert>
      )}

      {(employeesQ.isLoading || recordsQ.isLoading) && (
        <LoadingState label="Loading employees…" rows={5} />
      )}
      {employeesQ.error && <Alert variant="danger">{(employeesQ.error as Error).message}</Alert>}

      <div className="attendance-list">
        {activeEmps.map(emp => {
          const status = statusFor(emp.id)
          const dirty = draft[emp.id] !== undefined
          return (
            <button
              key={emp.id}
              type="button"
              onClick={() => cycle(emp.id)}
              className={`panel attendance-row${dirty ? ' attendance-row--dirty' : ''}`}
            >
              <div className="attendance-row__info">
                <div className="attendance-row__name">{emp.name}</div>
                <div className="attendance-row__code">{emp.emp_code}</div>
              </div>
              <span
                className={`attendance-row__status${dirty ? ' attendance-row__status--dirty' : ''}`}
                style={styleFor(status)}
              >
                {status || '—'}
              </span>
            </button>
          )
        })}
      </div>

      <div className="attendance-save-bar">
        <button
          type="button"
          className={`btn btn--primary attendance-save-bar__btn${saveMut.isPending ? ' is-loading' : ''}`}
          disabled={saveMut.isPending || dirtyCount === 0}
          onClick={() => saveMut.mutate()}
        >
          {saveMut.isPending ? <Spinner size={16} /> : <Save size={16} />}
          {saveMut.isPending ? 'Saving…' : dirtyCount ? `Save changes (${dirtyCount})` : 'No changes'}
        </button>
      </div>

      <ProcessOverlay show={saveMut.isPending} label="Saving attendance…" />
    </PageStack>
  )
}
