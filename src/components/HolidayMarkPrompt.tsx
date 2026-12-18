import { useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { CalendarHeart, Sparkles, X } from 'lucide-react'
import { useAuth } from '../auth/AuthContext'
import { getHolidayForDate } from '../data/india-holidays'
import { apiGet, apiPost } from '../lib/api'
import { todayISO } from '../lib/format'
import { invalidateAfterAttendance } from '../lib/invalidate'
import { useWarehouse } from '../lib/warehouse'
import type { AttendanceRecord, Employee } from '../types'
import { ModalPortal } from './ModalPortal'
import { useModalNativeBack } from '../hooks/useModalNativeBack'
import { Spinner } from './ui'
import { tenantQueryKey } from '../lib/tenant-query'

const DISMISS_KEY = (date: string) => `atd-holiday-dismiss-${date}`

export function HolidayMarkPrompt() {
  const { adminToken, admin } = useAuth()
  const { activeWarehouseId, warehouseLabel } = useWarehouse()
  const qc = useQueryClient()
  const today = todayISO()
  const holiday = useMemo(() => getHolidayForDate(today), [today])
  const [hidden, setHidden] = useState(() => localStorage.getItem(DISMISS_KEY(today)) === '1')

  const canEdit = admin?.permissions?.includes('attendance:edit') ?? false

  const d = new Date(today + 'T00:00:00')
  const month = d.getMonth() + 1
  const year = d.getFullYear()

  const employeesQ = useQuery({
    queryKey: tenantQueryKey(admin?.company_id, 'employees', activeWarehouseId),
    queryFn: () => apiGet<{ employees: Employee[] }>(
      `/api/admin/employees${activeWarehouseId ? `?warehouse_id=${activeWarehouseId}` : ''}`,
      adminToken!,
    ),
    enabled: !!adminToken && !!holiday && canEdit && !hidden,
  })

  const recordsQ = useQuery({
    queryKey: tenantQueryKey(admin?.company_id, 'attendance', month, year, activeWarehouseId),
    queryFn: () => apiGet<{ records: AttendanceRecord[] }>(
      `/api/admin/attendance?month=${month}&year=${year}`,
      adminToken!,
    ),
    enabled: !!adminToken && !!holiday && canEdit && !hidden,
  })

  const activeEmps = useMemo(
    () => (employeesQ.data?.employees ?? []).filter(e => e.is_active),
    [employeesQ.data],
  )

  const needsMark = useMemo(() => {
    if (!holiday || activeEmps.length === 0) return false
    const records = recordsQ.data?.records ?? []
    const byEmp = new Map(
      records.filter(r => r.date === today).map(r => [r.employee_id, r.status]),
    )
    const markedHd = activeEmps.filter(e => byEmp.get(e.id) === 'HD').length
    return markedHd < Math.max(1, Math.floor(activeEmps.length * 0.5))
  }, [holiday, activeEmps, recordsQ.data, today])

  const markMut = useMutation({
    mutationFn: () => {
      const marks = activeEmps.map(e => ({ employee_id: e.id, status: 'HD' }))
      return apiPost('/api/admin/attendance/bulk', { date: today, marks }, adminToken!)
    },
    onSuccess: () => {
      invalidateAfterAttendance(qc)
      localStorage.setItem(DISMISS_KEY(today), '1')
      setHidden(true)
    },
  })

  function dismiss() {
    localStorage.setItem(DISMISS_KEY(today), '1')
    setHidden(true)
  }

  const promptOpen = Boolean(
    holiday && canEdit && !hidden && needsMark && !employeesQ.isLoading && !recordsQ.isLoading,
  )
  useModalNativeBack(promptOpen, dismiss)

  if (!holiday || !canEdit || hidden || !needsMark) return null
  if (employeesQ.isLoading || recordsQ.isLoading) return null

  const busy = markMut.isPending

  return (
    <ModalPortal>
      <div className="modal-sheet" role="dialog" aria-modal="true" aria-label="Holiday attendance">
        <button type="button" className="modal-sheet__backdrop" aria-label="Close" disabled={busy} onClick={dismiss} />
        <div className="modal-sheet__panel holiday-prompt">
          <div className="modal-sheet__head">
            <div>
              <div className="holiday-prompt__badge">
                {holiday.kind === 'national' ? <CalendarHeart size={14} /> : <Sparkles size={14} />}
                {holiday.kind === 'national' ? 'National holiday' : 'Festival'}
              </div>
              <div className="modal-sheet__title">{holiday.name}</div>
              <div className="modal-sheet__sub">
                Today at <strong>{warehouseLabel}</strong> — mark all active staff as holiday (HD)?
              </div>
            </div>
            <button type="button" className="btn btn--ghost btn--sm" aria-label="Close" disabled={busy} onClick={dismiss}>
              <X size={16} />
            </button>
          </div>
          <div className="modal-sheet__body">
            <p className="holiday-prompt__note">
              {activeEmps.length} active employee{activeEmps.length === 1 ? '' : 's'} will get status <strong>HD</strong> for today.
              You can still edit individual marks on the Attendance page.
            </p>
            {markMut.error && (
              <div className="alert alert--danger">{(markMut.error as Error).message}</div>
            )}
          </div>
          <div className="modal-sheet__foot">
            <button type="button" className="btn btn--ghost" disabled={busy} onClick={dismiss}>
              Not now
            </button>
            <button
              type="button"
              className={`btn btn--primary${busy ? ' is-loading' : ''}`}
              disabled={busy}
              onClick={() => markMut.mutate()}
            >
              {busy && <Spinner size={14} />}
              Yes, mark holiday
            </button>
          </div>
        </div>
      </div>
    </ModalPortal>
  )
}