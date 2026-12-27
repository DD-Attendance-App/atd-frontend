import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { CalendarHeart, Sparkles, X } from 'lucide-react'
import { useAttendanceRegister } from '../hooks/useAttendanceRegister'
import { useAuth } from '../auth/AuthContext'
import { getHolidayForDate } from '../data/india-holidays'
import { apiGet, apiPost } from '../lib/api'
import { todayISO } from '../lib/format'
import { tenantQueryKey } from '../lib/tenant-query'
import { useWarehouse } from '../lib/warehouse'
import { ModalPortal } from './ModalPortal'
import { useModalNativeBack } from '../hooks/useModalNativeBack'
import { Spinner } from './ui'

type DayKind = { kind: string; holiday?: { name: string; kind: string } }

export function HolidayMarkPrompt() {
  const { admin, adminToken } = useAuth()
  const { activeWarehouseId } = useWarehouse()
  const today = todayISO()
  const canEdit = !!admin?.permissions.includes('attendance:edit')

  const dayQ = useQuery({
    queryKey: tenantQueryKey(admin?.company_id, 'day-kind', today, activeWarehouseId),
    queryFn: () => {
      const qs = new URLSearchParams({ date: today })
      if (activeWarehouseId) qs.set('warehouse_id', activeWarehouseId)
      return apiGet<DayKind>(`/api/admin/attendance/day-kind?${qs}`, adminToken!)
    },
    enabled: canEdit && !!adminToken && !!admin?.company_id,
    staleTime: 60_000,
  })

  const staticHoliday = useMemo(() => getHolidayForDate(today), [today])
  const holiday = dayQ.data?.kind === 'holiday' && dayQ.data.holiday
    ? { name: dayQ.data.holiday.name, kind: dayQ.data.holiday.kind as 'national' | 'festival' | 'custom' }
    : dayQ.data?.kind === 'weekly_off'
      ? { name: 'Weekly off', kind: 'custom' as const }
      : staticHoliday

  const promptKind = dayQ.data?.kind === 'weekly_off' ? 'WO' : 'HD'
  const key = ['atd-holiday-dismiss', admin?.id, admin?.company_id, activeWarehouseId, today, promptKind].join(':')
  if (!holiday || !canEdit) return null
  if (dayQ.data && dayQ.data.kind === 'working' && !staticHoliday) return null
  return (
    <HolidayDialog
      key={key}
      storageKey={key}
      today={today}
      holiday={holiday}
      markStatus={promptKind}
    />
  )
}

function HolidayDialog({ storageKey, today, holiday, markStatus }: {
  storageKey: string
  today: string
  holiday: { name: string; kind: string }
  markStatus: 'HD' | 'WO'
}) {
  const { adminToken } = useAuth()
  const { activeWarehouseId } = useWarehouse()
  const [hidden, setHidden] = useState(() => localStorage.getItem(storageKey) === '1')
  const [busyAuto, setBusyAuto] = useState(false)
  const [autoMsg, setAutoMsg] = useState('')
  const register = useAttendanceRegister(today, !hidden)
  const { employees, warehouseLabel, holidays, pending: busy } = register
  const markedTarget = employees.filter(e => e.status === markStatus).length
  const needsMark = holidays.length > 0 && markedTarget < Math.max(1, Math.floor(employees.length * 0.5))
    && register.settings.some(s => s.code === markStatus)

  function dismiss() {
    localStorage.setItem(storageKey, '1')
    setHidden(true)
  }

  const promptOpen = !hidden && (needsMark || !!register.msg || busy || !!autoMsg)
  useModalNativeBack(promptOpen && !busy && !busyAuto, dismiss)
  if (!promptOpen) return null

  async function runAuto() {
    setBusyAuto(true)
    setAutoMsg('')
    try {
      await apiPost('/api/admin/attendance/auto-mark', {
        date: today,
        warehouse_id: activeWarehouseId,
        force_status: markStatus,
      }, adminToken!)
      await register.reload()
      dismiss()
    } catch (e) {
      setAutoMsg(e instanceof Error ? e.message : 'Auto-mark failed')
    } finally {
      setBusyAuto(false)
    }
  }

  return (
    <ModalPortal>
      <div className="modal-sheet" role="dialog" aria-modal="true" aria-label="Calendar attendance">
        <button type="button" className="modal-sheet__backdrop" aria-label="Close" disabled={busy || busyAuto} onClick={dismiss} />
        <div className="modal-sheet__panel holiday-prompt">
          <div className="modal-sheet__head">
            <div>
              <div className="holiday-prompt__badge">
                {holiday.kind === 'national' ? <CalendarHeart size={14} /> : <Sparkles size={14} />}
                {markStatus === 'WO' ? 'Weekly off' : holiday.kind === 'national' ? 'National holiday' : 'Holiday'}
              </div>
              <div className="modal-sheet__title">{holiday.name}</div>
              <div className="modal-sheet__sub">
                Today at <strong>{warehouseLabel}</strong> — mark unmarked staff as {markStatus}?
              </div>
            </div>
            <button type="button" className="btn btn--ghost btn--sm" aria-label="Close" disabled={busy || busyAuto} onClick={dismiss}>
              <X size={16} />
            </button>
          </div>
          <div className="modal-sheet__body">
            <p className="holiday-prompt__note">
              {holidays.length} unmarked employee{holidays.length === 1 ? '' : 's'} will get status <strong>{markStatus}</strong> for today.
              Existing marks, approved leave and finalized payroll stay protected.
            </p>
            {(register.msg || autoMsg) && <div className="alert alert--danger">{register.msg || autoMsg}</div>}
            {register.error && <button type="button" onClick={() => void register.reload()}>Reload</button>}
          </div>
          <div className="modal-sheet__foot">
            <button type="button" className="btn btn--ghost" disabled={busy || busyAuto} onClick={dismiss}>
              Not now
            </button>
            <button
              type="button"
              className={`btn btn--primary${busy || busyAuto ? ' is-loading' : ''}`}
              disabled={!register.canEdit || !needsMark || busy || busyAuto}
              onClick={() => void runAuto()}
            >
              {(busy || busyAuto) && <Spinner size={14} />}
              Yes, mark {markStatus}
            </button>
          </div>
        </div>
      </div>
    </ModalPortal>
  )
}
