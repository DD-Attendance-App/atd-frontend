import type { FormEvent } from 'react'
import { X } from 'lucide-react'
import { ModalPortal } from '../../../components/ModalPortal'
import { Spinner } from '../../../components/ui'
import { requestModalClose } from '../../../lib/guarded-close'
import { CALC_TYPES, type useAttendanceSettingsAdmin } from './useAttendanceSettingsAdmin'

type Ctx = ReturnType<typeof useAttendanceSettingsAdmin>

export function AttendanceSettingsSheets({ a }: { a: Ctx }) {
  if (!a.formOpen) return null
  return (
    <ModalPortal>
      <div className="modal-sheet" role="dialog" aria-modal="true" aria-label={a.editing ? `Edit ${a.editing.code}` : 'New attendance type'}>
        <button type="button" className="modal-sheet__backdrop" aria-label="Close" onClick={() => requestModalClose(a.closeForm, a.formDirty)} />
        <form
          className="modal-sheet__panel modal-sheet__panel--wide"
          onSubmit={(e: FormEvent) => { e.preventDefault(); a.saveMut.mutate() }}
        >
          <div className="modal-sheet__head">
            <div>
              <div className="modal-sheet__title">{a.editing ? `Edit ${a.editing.code}` : 'New attendance type'}</div>
              <div className="modal-sheet__sub">Salary rule · badge colors</div>
            </div>
            <button type="button" className="btn btn--ghost btn--sm" onClick={a.closeForm} aria-label="Close">
              <X size={16} />
            </button>
          </div>
          <div className="modal-sheet__body">
            <div className="field">
              <label>Code</label>
              <input required placeholder="OT" value={a.form.code} disabled={!!a.editing} onChange={e => a.setForm(f => ({ ...f, code: e.target.value }))} />
            </div>
            <div className="field">
              <label>Label</label>
              <input required value={a.form.label} onChange={e => a.setForm(f => ({ ...f, label: e.target.value }))} />
            </div>
            <div className="field">
              <label>Salary rule</label>
              <select value={a.form.calc_type} onChange={e => a.setForm(f => ({ ...f, calc_type: e.target.value }))}>
                {CALC_TYPES.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
              </select>
            </div>
            {a.form.calc_type === 'ot_fixed' && (
              <div className="field">
                <label>Fixed amount (₹)</label>
                <input type="number" value={a.form.fixed_amount} onChange={e => a.setForm(f => ({ ...f, fixed_amount: e.target.value }))} />
              </div>
            )}
            {a.form.calc_type === 'per_day_multiply' && (
              <div className="field">
                <label>Multiplier</label>
                <input type="number" step="0.1" value={a.form.multiplier} onChange={e => a.setForm(f => ({ ...f, multiplier: e.target.value }))} />
              </div>
            )}
            <div className="modal-sheet__grid">
              <div className="field">
                <label>Badge color</label>
                <input type="color" value={a.form.color} onChange={e => a.setForm(f => ({ ...f, color: e.target.value }))} style={{ height: 40, padding: 4 }} />
              </div>
              <div className="field">
                <label>Text color</label>
                <input type="color" value={a.form.text_color} onChange={e => a.setForm(f => ({ ...f, text_color: e.target.value }))} style={{ height: 40, padding: 4 }} />
              </div>
            </div>
          </div>
          <div className="modal-sheet__foot">
            <button type="button" className="btn btn--ghost" onClick={a.closeForm}>Cancel</button>
            <button type="submit" className={`btn btn--primary${a.saveMut.isPending ? ' is-loading' : ''}`} disabled={a.saveMut.isPending}>
              {a.saveMut.isPending && <Spinner size={14} />}
              {a.editing ? 'Save changes' : 'Create type'}
            </button>
          </div>
        </form>
      </div>
    </ModalPortal>
  )
}