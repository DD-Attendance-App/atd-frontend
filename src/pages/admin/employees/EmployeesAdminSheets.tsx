import type { FormEvent } from 'react'
import { Archive, FileText, IndianRupee, RotateCcw, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { ModalPortal } from '../../../components/ModalPortal'
import { Spinner } from '../../../components/ui'
import { DateField } from '../../../components/DateField'
import { requestModalClose } from '../../../lib/guarded-close'
import type { ArchivedEmployee } from '../../../types'
import { ARCHIVE_OPTIONS, reasonLabel, type useAdminEmployeesPage } from './useAdminEmployeesPage'

type EmpPage = ReturnType<typeof useAdminEmployeesPage>

export function EmployeesAdminSheets({ e }: { e: EmpPage }) {
  return (
    <>
      {e.showArchive && (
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

      {e.formOpen && (
        <ModalPortal>
          <div className="modal-sheet" role="dialog" aria-modal="true" aria-label={e.editingId ? 'Edit employee' : 'New employee'}>
            <button type="button" className="modal-sheet__backdrop" aria-label="Close" onClick={() => requestModalClose(e.closeForm, e.formDirty)} />
            <form
              className="modal-sheet__panel modal-sheet__panel--wide"
              onSubmit={(ev: FormEvent) => { ev.preventDefault(); e.saveMut.mutate() }}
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
                <EmployeeFormFields e={e} />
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

      {e.archiving && (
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

function EmployeeFormFields({ e }: { e: EmpPage }) {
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
      <div className="field"><label>PIN (4–6 digits){e.editingId ? ' · leave blank to keep' : ''}</label>
        <input inputMode="numeric" maxLength={6} value={e.form.pin}
          onChange={ev => e.setForm(f => ({ ...f, pin: ev.target.value.replace(/\D/g, '').slice(0, 6) }))} /></div>
    </>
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