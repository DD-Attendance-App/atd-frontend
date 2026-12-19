import type { FormEvent } from 'react'
import { X } from 'lucide-react'
import { ModalPortal } from '../../../components/ModalPortal'
import { Spinner } from '../../../components/ui'
import { DateField } from '../../../components/DateField'
import { requestModalClose } from '../../../lib/guarded-close'
import { todayISO } from '../../../lib/format'
import type { useLeaveBonusRules } from './useLeaveBonusRules'

type Ctx = ReturnType<typeof useLeaveBonusRules>

export function LeaveBonusRulesSheets({ lb }: { lb: Ctx }) {
  if (!lb.formOpen) return null
  return (
    <ModalPortal>
      <div className="modal-sheet" role="dialog" aria-modal="true" aria-label={lb.editingId ? 'Edit leave bonus rule' : 'New leave bonus rule'}>
        <button type="button" className="modal-sheet__backdrop" aria-label="Close" onClick={() => requestModalClose(lb.closeForm, lb.formDirty)} />
        <form
          className="modal-sheet__panel modal-sheet__panel--wide"
          onSubmit={(e: FormEvent) => { e.preventDefault(); lb.saveMut.mutate() }}
        >
          <div className="modal-sheet__head">
            <div>
              <div className="modal-sheet__title">{lb.editingId ? 'Edit leave bonus rule' : 'New leave bonus rule'}</div>
              <div className="modal-sheet__sub">Period bonus — not in monthly salary</div>
            </div>
            <button type="button" className="btn btn--ghost btn--sm" onClick={lb.closeForm} aria-label="Close">
              <X size={16} />
            </button>
          </div>
          <div className="modal-sheet__body">
            <div className="modal-sheet__grid">
              <div className="field">
                <label>Code</label>
                <input required disabled={!!lb.editingId} value={lb.form.code} onChange={e => lb.setForm(f => ({ ...f, code: e.target.value }))} placeholder="YEARLY_2026" />
              </div>
              <div className="field">
                <label>Period type</label>
                <select value={lb.form.period_type} onChange={e => lb.setForm(f => ({ ...f, period_type: e.target.value }))}>
                  <option value="yearly">Yearly</option>
                  <option value="half_yearly">Half yearly</option>
                  <option value="quarterly">Quarterly</option>
                  <option value="custom">Custom</option>
                </select>
              </div>
            </div>
            <div className="field">
              <label>Label</label>
              <input required value={lb.form.label} onChange={e => lb.setForm(f => ({ ...f, label: e.target.value }))} />
            </div>
            <div className="modal-sheet__grid">
              <DateField label="Period start" value={lb.form.period_start} onChange={iso => lb.setForm(f => ({ ...f, period_start: iso || todayISO() }))} required />
              <DateField label="Period end" value={lb.form.period_end} onChange={iso => lb.setForm(f => ({ ...f, period_end: iso || todayISO() }))} required />
            </div>
            <div className="modal-sheet__grid">
              <div className="field">
                <label>Max leave days (inclusive)</label>
                <input type="number" min={0} required value={lb.form.max_leave_days} onChange={e => lb.setForm(f => ({ ...f, max_leave_days: e.target.value }))} />
              </div>
              <div className="field">
                <label>Bonus amount (₹)</label>
                <input type="number" min={0} required value={lb.form.bonus_amount} onChange={e => lb.setForm(f => ({ ...f, bonus_amount: e.target.value }))} />
              </div>
            </div>
            <div className="field">
              <label>Count statuses (comma)</label>
              <input value={lb.form.count_statuses} onChange={e => lb.setForm(f => ({ ...f, count_statuses: e.target.value }))} placeholder="L" />
            </div>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, fontWeight: 600 }}>
              <input type="checkbox" checked={lb.form.is_active} onChange={e => lb.setForm(f => ({ ...f, is_active: e.target.checked }))} />
              Active
            </label>
          </div>
          <div className="modal-sheet__foot">
            <button type="button" className="btn btn--ghost" onClick={lb.closeForm}>Cancel</button>
            <button type="submit" className={`btn btn--primary${lb.saveMut.isPending ? ' is-loading' : ''}`} disabled={lb.saveMut.isPending}>
              {lb.saveMut.isPending && <Spinner size={14} />}
              Save rule
            </button>
          </div>
        </form>
      </div>
    </ModalPortal>
  )
}