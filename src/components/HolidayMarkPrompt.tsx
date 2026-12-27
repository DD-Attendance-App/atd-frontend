import { useMemo, useState } from 'react'
import { useAttendanceRegister } from '../hooks/useAttendanceRegister'
import { CalendarHeart, Sparkles, X } from 'lucide-react'
import { useAuth } from '../auth/AuthContext'
import { getHolidayForDate } from '../data/india-holidays'
import { todayISO } from '../lib/format'
import { useWarehouse } from '../lib/warehouse'
import { ModalPortal } from './ModalPortal'
import { useModalNativeBack } from '../hooks/useModalNativeBack'
import { Spinner } from './ui'

export function HolidayMarkPrompt() {
  const { admin } = useAuth()
  const { activeWarehouseId } = useWarehouse()
  const today = todayISO()
  const holiday = useMemo(() => getHolidayForDate(today), [today])
  const key = ['atd-holiday-dismiss', admin?.id, admin?.company_id, activeWarehouseId, today].join(':')
  if (!holiday || !admin?.permissions.includes('attendance:edit')) return null
  return <HolidayDialog key={key} storageKey={key} today={today} holiday={holiday} />
}

function HolidayDialog({ storageKey, today, holiday }: {
  storageKey: string; today: string; holiday: NonNullable<ReturnType<typeof getHolidayForDate>>
}) {
  const [hidden, setHidden] = useState(() => localStorage.getItem(storageKey) === '1')
  const register = useAttendanceRegister(today, !hidden)
  const { employees, warehouseLabel, holidays, pending: busy } = register
  const markedHd = employees.filter(e => e.status === 'HD').length
  const needsMark = holidays.length > 0 && markedHd < Math.max(1, Math.floor(employees.length * 0.5))
    && register.settings.some(s => s.code === 'HD')

  function dismiss() {
    localStorage.setItem(storageKey, '1')
    setHidden(true)
  }

  const promptOpen = !hidden && (needsMark || !!register.msg || busy)
  useModalNativeBack(promptOpen && !busy, dismiss)
  if (!promptOpen) return null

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
                Today at <strong>{warehouseLabel}</strong> — mark unmarked staff as holiday (HD)?
              </div>
            </div>
            <button type="button" className="btn btn--ghost btn--sm" aria-label="Close" disabled={busy} onClick={dismiss}>
              <X size={16} />
            </button>
          </div>
          <div className="modal-sheet__body">
            <p className="holiday-prompt__note">
              {holidays.length} unmarked employee{holidays.length === 1 ? '' : 's'} will get status <strong>HD</strong> for today.
              Existing marks and approved leave are preserved.
            </p>
            {register.msg && <div className="alert alert--danger">{register.msg}</div>}
            {register.error && <button type="button" onClick={() => void register.reload()}>Reload</button>}
          </div>
          <div className="modal-sheet__foot">
            <button type="button" className="btn btn--ghost" disabled={busy} onClick={dismiss}>
              Not now
            </button>
            <button
              type="button"
              className={`btn btn--primary${busy ? ' is-loading' : ''}`}
              disabled={!register.canEdit || !needsMark}
              onClick={async () => { if (await register.save(true)) dismiss() }}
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