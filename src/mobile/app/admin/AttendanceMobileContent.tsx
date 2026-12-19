import { useEffect, useMemo, useState, useCallback } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react'
import { useAuth } from '../../../auth/AuthContext'
import { openDatePicker } from '../../../components/DateField'
import { Spinner } from '../../../components/ui'
import { apiGet, apiPost } from '../../../lib/api'
import { todayISO } from '../../../lib/format'
import { invalidateAfterAttendance } from '../../../lib/invalidate'
import { useWarehouse } from '../../../lib/warehouse'
import type { AttendanceRecord, AttendanceSetting, Employee } from '../../../types'
import { tenantQueryKey } from '../../../lib/tenant-query'
import { useMobileChrome } from '../../integration/MobileChromeContext'
import { M3Block, M3Div, M3List, M3Muted, M3Row, M3Small } from '../../components/ui-helpers'

const CYCLE_PRIORITY = ['P', 'A', 'H', 'L', 'OT', '2P', '2OT', '3OT', 'HD', 'WO', 'LP']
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
  const active = [...settings].filter(s => s.is_active).sort((a, b) => (a.sort_order ?? 99) - (b.sort_order ?? 99))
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

function initials(name: string) {
  return name.split(/\s+/).slice(0, 2).map(p => p[0]).join('').toUpperCase()
}

export function AttendanceMobileContent() {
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
    if (idx < 0) idx = 0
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
    if (!code || !s) return { background: 'var(--m3-surface-2)', color: 'var(--m3-text-muted)' }
    return { background: s.color, color: s.text_color }
  }

  const dateLabel = d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })

  const savePending = saveMut.isPending
  const mutateSave = saveMut.mutate
  const onSave = useCallback(() => mutateSave(), [mutateSave])
  const stickyFooter = useMemo(() => (
    <button
      type="button"
      className="m3-btn m3-btn--primary"
      disabled={savePending || dirtyCount === 0}
      onClick={onSave}
    >
      {savePending ? <Spinner size={16} /> : null}
      {savePending ? ' Saving…' : dirtyCount ? `Save changes (${dirtyCount})` : 'No changes'}
    </button>
  ), [dirtyCount, onSave, savePending])

  useMobileChrome({
    title: 'Attendance',
    subtitle: `${marked} of ${activeEmps.length} marked · ${warehouseLabel}`,
    stickyFooter,
  })

  return (
    <>
      <M3Row gap={8} style={{ marginBottom: 12 }}>
        <button type="button" className="m3-btn m3-btn--tonal" style={{ width: 48, minHeight: 48, padding: 0 }} aria-label="Previous day" onClick={() => shiftDate(date, -1, setDate, setDraft)}>
          <ChevronLeft size={20} />
        </button>
        <label className="m3-btn m3-btn--tonal" style={{ flex: 1, minHeight: 48, cursor: 'pointer' }}>
          <Calendar size={16} />
          <input
            type="date"
            value={date}
            style={{ position: 'absolute', opacity: 0, width: 1, height: 1 }}
            onChange={e => { setDate(e.target.value); setDraft({}); setMsg('') }}
            onClick={e => openDatePicker(e.currentTarget)}
          />
          {dateLabel}
        </label>
        <button type="button" className="m3-btn m3-btn--tonal" style={{ width: 48, minHeight: 48, padding: 0 }} aria-label="Next day" onClick={() => shiftDate(date, 1, setDate, setDraft)}>
          <ChevronRight size={20} />
        </button>
      </M3Row>

      <M3Row gap={8} style={{ marginBottom: 12 }}>
        <span className="m3-chip m3-chip--success">{marked}/{activeEmps.length} marked</span>
        <select
          className="m3-select"
          style={{ flex: 1, minHeight: 48 }}
          defaultValue=""
          disabled={activeEmps.length === 0}
          aria-label="Bulk mark"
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
        <button type="button" className="m3-btn m3-btn--tonal" style={{ width: 'auto', padding: '0 14px', minHeight: 48 }} onClick={clearDraft} disabled={dirtyCount === 0}>
          Undo
        </button>
      </M3Row>

      <M3Div className="m3-surface-card" style={{ marginBottom: 12, padding: 12 }}>
        <M3Small style={{ marginBottom: 8 }}>Legend</M3Small>
        <M3Row gap={6} wrap>
          {legendSettings.map(s => (
            <span key={s.code} className="m3-chip m3-chip--muted" style={{ background: `${s.color}33`, color: s.color }}>
              {s.code} {s.label}
            </span>
          ))}
        </M3Row>
      </M3Div>

      {msg && (
        <p className={`m3-field-hint${msg.includes('saved') ? ' m3-field-hint--ok' : ' m3-field-hint--error'}`} style={{ marginBottom: 8 }}>
          {msg}
        </p>
      )}

      {(employeesQ.isLoading || recordsQ.isLoading) && !employeesQ.data && (
        <M3Div className="m3-skeleton" style={{ height: 160, borderRadius: 12, marginBottom: 8 }} aria-busy="true" aria-label="Loading attendance" />
      )}
      {employeesQ.error && (
        <p className="m3-field-hint m3-field-hint--error">{(employeesQ.error as Error).message}</p>
      )}

      <M3List>
        {activeEmps.map(emp => {
          const status = statusFor(emp.id)
          const dirty = draft[emp.id] !== undefined
          return (
            <M3Div key={emp.id} className="m3-list-row">
              <M3Div className="m3-avatar" style={{ width: 40, height: 40, fontSize: '0.6875rem' }}>{initials(emp.name)}</M3Div>
              <M3Block style={{ flex: 1, minWidth: 0 }}>
                <M3Div style={{ fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{emp.name}</M3Div>
                <M3Muted>{emp.emp_code}{dirty ? ' · Unsaved' : ''}</M3Muted>
              </M3Block>
              <button
                type="button"
                aria-label={`Status for ${emp.name}`}
                onClick={() => cycle(emp.id)}
                style={{
                  minWidth: 48, minHeight: 48, borderRadius: 12, border: 'none', fontWeight: 800,
                  ...styleFor(status),
                }}
              >
                {status || '—'}
              </button>
            </M3Div>
          )
        })}
      </M3List>
    </>
  )
}

function shiftDate(iso: string, delta: number, setDate: (v: string) => void, setDraft: (v: Record<string, string>) => void) {
  const d = new Date(iso + 'T12:00:00')
  d.setDate(d.getDate() + delta)
  setDate(d.toISOString().slice(0, 10))
  setDraft({})
}