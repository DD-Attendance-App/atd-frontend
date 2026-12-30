import { useEffect, useState, type FormEvent } from 'react'
import { Archive, FileText, IndianRupee, RotateCcw, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { ModalPortal } from '../../../components/ModalPortal'
import { Spinner } from '../../../components/ui'
import { DateField } from '../../../components/DateField'
import { requestModalClose } from '../../../lib/guarded-close'
import { isNativeApp } from '../../../lib/platform'
import { Action, androidUi, Card, Choice, Identity, Notice, Rows } from '../../../mobile/ui/Android'
import { M3BottomSheet } from '../../../mobile/ui/M3BottomSheet'
import { sanitizeEmployeePinDigits } from '../../../lib/login-validation'
import type { ArchivedEmployee } from '../../../types'
import { ARCHIVE_OPTIONS, reasonLabel, type useAdminEmployeesPage } from './useAdminEmployeesPage'

type EmpPage = ReturnType<typeof useAdminEmployeesPage>

export function EmployeesAdminSheets({ e }: { e: EmpPage }) {
  const native = isNativeApp()
  const [changingPin, setChangingPin] = useState(false)
  const [pinConfirm, setPinConfirm] = useState('')
  useEffect(() => {
    setChangingPin(false)
    setPinConfirm('')
  }, [e.formOpen, e.editingId])

  function submit(ev: FormEvent<HTMLFormElement>) {
    ev.preventDefault()
    const fd = new FormData(ev.currentTarget)
    const live = sanitizeEmployeePinDigits(String(fd.get('atd-employee-login-pin') ?? e.form.pin))
    const confirm = sanitizeEmployeePinDigits(String(fd.get('atd-employee-login-pin-confirm') ?? pinConfirm))
    if (live !== e.form.pin) e.setForm(f => ({ ...f, pin: live }))
    const pinRequired = !e.editingId || changingPin
    if (!pinRequired) {
      e.saveMut.mutate('')
      return
    }
    if (!native && e.editingId && changingPin && !live) {
      e.setMsg('Enter a new 4–6 digit PIN, or keep the current PIN')
      return
    }
    if (live || confirm) {
      if (live !== confirm) {
        e.setMsg('PIN and confirmation do not match')
        return
      }
    }
    e.saveMut.mutate(live)
  }

  const close = () => {
    if (!e.saveMut.isPending) requestModalClose(e.closeForm, e.formDirty || Boolean(pinConfirm))
  }
  const fields = <EmployeeFormFields e={e} native={native} changingPin={changingPin}
    setChangingPin={setChangingPin} pinConfirm={pinConfirm} setPinConfirm={setPinConfirm} />

  return (
    <>
      {e.showArchive && androidUi() && (
        <Card className="at-list">
          {e.archivedQ.isLoading && <p role="status">Loading past employees...</p>}
          {e.archivedQ.error && <Notice message={e.archivedQ.error.message} retry={() => void e.archivedQ.refetch()} />}
          {e.archivedQ.isSuccess && !e.archived.length && <p>No archived employees</p>}
          <Rows items={e.archived} render={emp => (
            <div className="at-archive" key={emp.id}>
              <Identity name={emp.name} detail={`${emp.emp_code} · ${reasonLabel(emp.archive_reason)}`} />
              <div className="at-toolbar">
                <Link className="at-action at-soft" to={`/admin/employees/${emp.id}`}>Record</Link>
                <Link className="at-action at-soft" to={`/admin/salary/${emp.id}?month=${e.month}&year=${e.year}`}>Salary</Link>
                <Action tone="plain" disabled={e.restoreMut.isPending} onClick={() => e.restoreMut.mutate(emp)}>Restore</Action>
              </div>
            </div>
          )} />
        </Card>
      )}
      {e.showArchive && !androidUi() && (
        <div className="panel emp-archive">
          <div className="panel__head">
            <span>Past · long leave · exited</span>
          </div>
          <div className="panel__body" style={{ paddingTop: 0 }}>
            {e.archivedQ.isLoading && <p className="m3-muted">Loading archive…</p>}
            {e.archivedQ.error && (
              <p className="m3-field-hint m3-field-hint--error">{(e.archivedQ.error as Error).message}</p>
            )}
            {!e.archivedQ.isLoading && e.archived.length === 0 && (
              <p className="m3-empty">No archived employees</p>
            )}
            <ArchiveEmployeeList e={e} />
          </div>
        </div>
      )}

      {e.formOpen && androidUi() && (
        <M3BottomSheet title={e.editingId ? 'Edit employee' : 'New employee'} onClose={close}
          footer={<>
            <Action disabled={e.saveMut.isPending} onClick={close}>Cancel</Action>
            <Action type="submit" form="at-employee-form" tone="primary" disabled={e.saveMut.isPending}>
              {e.saveMut.isPending && <Spinner size={14} />}
              {e.editingId ? 'Save changes' : 'Save employee'}
            </Action>
          </>}>
          <form id="at-employee-form" className="at-page at-form" onSubmit={submit}>
            {fields}
            {e.msg && <Notice message={e.msg} />}
          </form>
        </M3BottomSheet>
      )}

      {e.formOpen && !androidUi() && (
        <ModalPortal>
          <div className="modal-sheet" role="dialog" aria-modal="true" aria-label={e.editingId ? 'Edit employee' : 'New employee'}>
            <button type="button" className="modal-sheet__backdrop" aria-label="Close" onClick={() => requestModalClose(e.closeForm, e.formDirty)} />
            <form
              className="modal-sheet__panel modal-sheet__panel--wide"
              onSubmit={submit}
            >
              <div className="modal-sheet__head">
                <div>
                  <div className="modal-sheet__title">{e.editingId ? 'Edit employee' : 'New employee'}</div>
                  <div className="modal-sheet__sub">Profile · salary · warehouse · PIN</div>
                </div>
                <button type="button" className="btn btn--ghost btn--sm" onClick={e.closeForm} aria-label="Close">
                  <X size={16} />
                </button>
              </div>
              <div className="modal-sheet__body">
                {fields}
              </div>
              <div className="modal-sheet__foot">
                <button type="button" className="btn btn--ghost" onClick={e.closeForm}>Cancel</button>
                <button type="submit" className={`btn btn--primary${e.saveMut.isPending ? ' is-loading' : ''}`} disabled={e.saveMut.isPending}>
                  {e.saveMut.isPending && <Spinner size={14} />}
                  {e.editingId ? 'Save changes' : 'Save employee'}
                </button>
              </div>
            </form>
          </div>
        </ModalPortal>
      )}

      {e.archiving && androidUi() && (
        <M3BottomSheet title="Move off active list" subtitle={`${e.archiving.name} · History is retained`}
          onClose={() => { if (!e.archiveMut.isPending) e.setArchiving(null) }}
          footer={<Action tone="danger" disabled={e.archiveMut.isPending}
            onClick={() => e.archiveMut.mutate({ emp: e.archiving!, reason: e.archiveReason })}>
            {e.archiveMut.isPending ? 'Saving...' : 'Confirm archive'}
          </Action>}>
          <div className="at-menu">
            {ARCHIVE_OPTIONS.map(opt => (
              <Choice key={opt.value} active={e.archiveReason === opt.value}
                disabled={e.archiveMut.isPending} onClick={() => e.setArchiveReason(opt.value)}>
                {opt.label}<small>{opt.hint}</small>
              </Choice>
            ))}
            {e.msg && <Notice message={e.msg} />}
          </div>
        </M3BottomSheet>
      )}
      {e.archiving && !androidUi() && (
        <ModalPortal>
          <div className="modal-sheet" role="dialog" aria-modal="true" aria-label="Archive employee">
            <button
              type="button"
              className="modal-sheet__backdrop"
              aria-label="Close"
              disabled={e.archiveMut.isPending}
              onClick={() => e.setArchiving(null)}
            />
            <ArchiveDialog e={e} />
          </div>
        </ModalPortal>
      )}
    </>
  )
}

function PinField({
  name, value, onChange, label,
}: { name: string; value: string; onChange: (v: string) => void; label: string }) {
  return (
    <div className="field">
      <label>{label}</label>
      <input
        name={name}
        className="pin-digits"
        data-masked="true"
        type={isNativeApp() ? 'tel' : 'text'}
        inputMode="numeric"
        pattern="[0-9]*"
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="off"
        spellCheck={false}
        data-lpignore="true"
        data-1p-ignore
        maxLength={6}
        value={value}
        onInput={ev => onChange(sanitizeEmployeePinDigits((ev.target as HTMLInputElement).value))}
        onChange={ev => onChange(sanitizeEmployeePinDigits(ev.target.value))}
      />
    </div>
  )
}

function EmployeeFormFields({
  e, native, changingPin, setChangingPin, pinConfirm, setPinConfirm,
}: {
  e: EmpPage
  native: boolean
  changingPin: boolean
  setChangingPin: (v: boolean) => void
  pinConfirm: string
  setPinConfirm: (v: string) => void
}) {
  return (
    <>
      <div className="field"><label>Name</label>
        <input required value={e.form.name} onChange={ev => e.setForm(f => ({ ...f, name: ev.target.value }))} /></div>
      <div className="modal-sheet__grid">
        <div className="field"><label>Emp code</label>
          <input required value={e.form.emp_code} onChange={ev => e.setForm(f => ({ ...f, emp_code: ev.target.value }))} /></div>
        <div className="field"><label>Phone</label>
          <input value={e.form.phone} onChange={ev => e.setForm(f => ({ ...f, phone: ev.target.value }))} /></div>
      </div>
      <div className="modal-sheet__grid">
        <div className="field"><label>Monthly salary (₹)</label>
          <input required type="number" min={0} value={e.form.monthly_salary}
            onChange={ev => e.setForm(f => ({ ...f, monthly_salary: ev.target.value }))} /></div>
        <DateField
          label="Joining date"
          value={e.form.joining_date}
          onChange={iso => e.setForm(f => ({ ...f, joining_date: iso }))}
          required
        />
      </div>
      <div className="field"><label>Warehouse</label>
        <select required value={e.form.warehouse_id}
          onChange={ev => e.setForm(f => ({ ...f, warehouse_id: ev.target.value }))}>
          <option value="">Select warehouse…</option>
          {e.warehouses.map(w => (
            <option key={w.id} value={w.id}>{w.name} ({w.code})</option>
          ))}
        </select>
      </div>
      {native ? (
        <NativePinSection
          e={e}
          changingPin={changingPin}
          setChangingPin={setChangingPin}
          pinConfirm={pinConfirm}
          setPinConfirm={setPinConfirm}
        />
      ) : (
        <DesktopPinSection
          e={e}
          changingPin={changingPin}
          setChangingPin={setChangingPin}
          pinConfirm={pinConfirm}
          setPinConfirm={setPinConfirm}
        />
      )}
    </>
  )
}

function DesktopPinSection({
  e, changingPin, setChangingPin, pinConfirm, setPinConfirm,
}: {
  e: EmpPage
  changingPin: boolean
  setChangingPin: (v: boolean) => void
  pinConfirm: string
  setPinConfirm: (v: string) => void
}) {
  const emp = e.editingId ? e.employees.find(x => x.id === e.editingId) : null
  const hasPin = Boolean(emp?.has_pin)
  const showFields = !e.editingId || changingPin

  return (
    <div className="emp-pin-card">
      {e.editingId && (
        <div className="emp-pin-card__status">
          <div>
            <div className="emp-pin-card__title">Login PIN</div>
            <p className="emp-pin-card__hint">
              {hasPin
                ? 'A PIN is already set. It is never shown here — change it only if needed.'
                : 'No login PIN yet. Set one so this employee can sign in.'}
            </p>
          </div>
          <span className={`emp-pin ${hasPin ? 'emp-pin--set' : ''}`}>
            {hasPin ? 'PIN set' : 'Not set'}
          </span>
        </div>
      )}
      {e.editingId && (
        <button
          type="button"
          className="btn btn--secondary btn--sm"
          onClick={() => {
            setChangingPin(!changingPin)
            e.setForm(f => ({ ...f, pin: '' }))
            setPinConfirm('')
            e.setMsg('')
          }}
        >
          {changingPin ? 'Keep current PIN' : hasPin ? 'Change PIN' : 'Set PIN'}
        </button>
      )}
      {showFields && (
        <div className="emp-pin-card__fields">
          <PinField
            name="atd-employee-login-pin"
            label={e.editingId ? 'New PIN (4–6 digits)' : 'PIN (4–6 digits)'}
            value={e.form.pin}
            onChange={v => e.setForm(f => ({ ...f, pin: v }))}
          />
          <PinField
            name="atd-employee-login-pin-confirm"
            label="Confirm PIN"
            value={pinConfirm}
            onChange={setPinConfirm}
          />
        </div>
      )}
    </div>
  )
}

function NativePinSection({
  e, changingPin, setChangingPin, pinConfirm, setPinConfirm,
}: {
  e: EmpPage
  changingPin: boolean
  setChangingPin: (v: boolean) => void
  pinConfirm: string
  setPinConfirm: (v: string) => void
}) {
  const emp = e.editingId ? e.employees.find(x => x.id === e.editingId) : null
  const hasPin = Boolean(emp?.has_pin)
  const showFields = !e.editingId || changingPin

  return (
    <div className="m3-surface-card" style={{ padding: 12 }}>
      {e.editingId && (
        <div className="m3-pin-status">
          <div>
            <div style={{ fontWeight: 700 }}>Login PIN</div>
            <span className={`m3-chip ${hasPin ? 'm3-chip--success' : 'm3-chip--muted'}`}>
              {hasPin ? '•••• configured' : 'No PIN set'}
            </span>
          </div>
          <button
            type="button"
            className="m3-btn m3-btn--tonal"
            style={{ width: 'auto', minHeight: 40, padding: '0 12px' }}
            onClick={() => {
              setChangingPin(!changingPin)
              e.setForm(f => ({ ...f, pin: '' }))
              setPinConfirm('')
            }}
          >
            {changingPin ? 'Cancel' : hasPin ? 'Change PIN' : 'Set PIN'}
          </button>
        </div>
      )}
      {showFields && (
        <>
          <PinField
            name="atd-employee-login-pin"
            label={e.editingId ? 'New PIN (4–6 digits)' : 'PIN (4–6 digits)'}
            value={e.form.pin}
            onChange={v => e.setForm(f => ({ ...f, pin: v }))}
          />
          <PinField
            name="atd-employee-login-pin-confirm"
            label="Confirm PIN"
            value={pinConfirm}
            onChange={setPinConfirm}
          />
        </>
      )}
    </div>
  )
}

function ArchiveDialog({ e }: { e: EmpPage }) {
  const archiving = e.archiving!
  return (
    <div className="modal-sheet__panel">
      <div className="modal-sheet__head">
        <div>
          <div className="modal-sheet__title">Move off active list</div>
          <div className="modal-sheet__sub">History is kept — joining, attendance, salary, payments</div>
        </div>
        <button type="button" className="btn btn--ghost btn--sm" aria-label="Close" disabled={e.archiveMut.isPending} onClick={() => e.setArchiving(null)}>
          <X size={16} />
        </button>
      </div>
      <div className="modal-sheet__body">
        <div className="emp-delete-preview">
          <div className="emp-name">{archiving.name}</div>
          <div className="emp-meta">
            {archiving.emp_code}
            {archiving.warehouse?.name ? ` · ${archiving.warehouse.name}` : ''}
            {' · '}
            {e.formatCurrency(archiving.monthly_salary)}
          </div>
        </div>
        <div className="emp-reason-grid" role="radiogroup" aria-label="Archive reason">
          {ARCHIVE_OPTIONS.map(opt => (
            <button
              key={opt.value}
              type="button"
              role="radio"
              aria-checked={e.archiveReason === opt.value}
              className={`emp-reason ${e.archiveReason === opt.value ? 'emp-reason--on' : ''}`}
              onClick={() => e.setArchiveReason(opt.value)}
            >
              <div className="emp-reason__label">{opt.label}</div>
              <div className="emp-reason__hint">{opt.hint}</div>
            </button>
          ))}
        </div>
      </div>
      <div className="modal-sheet__foot">
        <button type="button" className="btn btn--ghost" disabled={e.archiveMut.isPending} onClick={() => e.setArchiving(null)}>Cancel</button>
        <button
          type="button"
          className={`btn btn--danger${e.archiveMut.isPending ? ' is-loading' : ''}`}
          disabled={e.archiveMut.isPending}
          onClick={() => e.archiveMut.mutate({ emp: archiving, reason: e.archiveReason })}
        >
          {e.archiveMut.isPending && <Spinner size={14} />}
          <Archive size={14} /> Confirm
        </button>
      </div>
    </div>
  )
}

function ArchiveEmployeeList({ e }: { e: EmpPage }) {
  return (
    <div className="emp-archive-list">
      {e.archived.map((emp: ArchivedEmployee) => (
        <div key={emp.id} className="emp-archive-row">
          <div className="emp-archive-row__main">
            <div className="emp-name">{emp.name}</div>
            <div className="emp-meta">
              {emp.emp_code}
              {emp.warehouse?.name ? ` · ${emp.warehouse.name}` : ''}
              {' · joined '}
              {emp.joining_date?.slice(0, 10) || '—'}
            </div>
          </div>
          <span className="m3-chip m3-chip--muted">{reasonLabel(emp.archive_reason)}</span>
          <ArchiveRowActions emp={emp} e={e} />
        </div>
      ))}
    </div>
  )
}

function ArchiveRowActions({ emp, e }: { emp: ArchivedEmployee; e: EmpPage }) {
  return (
    <div className="emp-actions" style={{ flexWrap: 'wrap', gap: 6 }}>
      <Link to={`/admin/employees/${emp.id}`} className="m3-btn m3-btn--tonal" style={{ width: 'auto', minHeight: 36, textDecoration: 'none' }}>
        <FileText size={14} /> Record
      </Link>
      <Link
        to={`/admin/salary/${emp.id}?month=${e.month}&year=${e.year}`}
        className="m3-btn m3-btn--tonal"
        style={{ width: 'auto', minHeight: 36, textDecoration: 'none' }}
      >
        <IndianRupee size={14} />
      </Link>
      <button type="button" className="m3-btn m3-btn--primary" style={{ width: 'auto', minHeight: 36 }} disabled={e.restoreMut.isPending} onClick={() => e.restoreMut.mutate(emp)}>
        {e.restoreMut.isPending ? <Spinner size={14} /> : <RotateCcw size={14} />} Restore
      </button>
    </div>
  )
}
