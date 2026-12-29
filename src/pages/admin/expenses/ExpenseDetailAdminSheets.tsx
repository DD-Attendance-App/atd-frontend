import type { FormEvent } from 'react'
import { X } from 'lucide-react'
import { ModalPortal } from '../../../components/ModalPortal'
import { DateField } from '../../../components/DateField'
import { ProofUpload } from '../../../components/ProofUpload'
import type { useAdminExpenseDetail } from './useAdminExpenseDetail'

type Ctx = ReturnType<typeof useAdminExpenseDetail>

export function ExpenseDetailAdminSheets({ x }: { x: Ctx }) {
  return (
    <>
      {x.fundOpen && (
        <ModalPortal>
          <div className="modal-sheet" role="dialog" aria-modal="true" aria-label="Add funds given">
            <button type="button" className="modal-sheet__backdrop" aria-label="Close" onClick={() => x.setFundOpen(false)} />
            <form className="modal-sheet__panel" onSubmit={(e: FormEvent) => { e.preventDefault(); x.addFund.mutate() }}>
              <SheetHead title="Add funds given" onClose={() => x.setFundOpen(false)} />
              <div className="modal-sheet__body">
                <div className="field"><label>Amount (₹)</label>
                  <input required type="number" min={1} step="0.01" value={x.fundForm.amount} onChange={e => x.setFundForm(f => ({ ...f, amount: e.target.value }))} /></div>
                <DateField label="Given date" value={x.fundForm.given_date} onChange={iso => x.setFundForm(f => ({ ...f, given_date: iso }))} required />
                <div className="field"><label>Given by</label>
                  <input value={x.fundForm.given_by} onChange={e => x.setFundForm(f => ({ ...f, given_by: e.target.value }))} /></div>
                <div className="field"><label>Payment</label>
                  <select value={x.fundForm.payment_method} onChange={e => x.setFundForm(f => ({ ...f, payment_method: e.target.value as 'cash' | 'upi' | 'online' }))}>
                    <option value="cash">Cash</option><option value="upi">UPI</option><option value="online">Online</option>
                  </select></div>
                <div className="field"><label>Notes</label>
                  <input value={x.fundForm.notes} onChange={e => x.setFundForm(f => ({ ...f, notes: e.target.value }))} /></div>
                {x.id && x.adminToken && (
                  <ProofUpload
                    uploadPath={`/api/admin/expenses/${x.id}/proofs?kind=fund`}
                    token={x.adminToken}
                    value={x.fundProof}
                    onChange={x.setFundProof}
                    required={x.fundForm.payment_method === 'upi' || x.fundForm.payment_method === 'online'}
                    label={x.fundForm.payment_method === 'upi' || x.fundForm.payment_method === 'online' ? 'Payment screenshot' : 'Payment screenshot (optional)'}
                    hint={x.fundForm.payment_method === 'upi' || x.fundForm.payment_method === 'online' ? 'Required for UPI / Online' : 'Optional for cash'}
                  />
                )}
              </div>
              <SheetFoot onCancel={() => x.setFundOpen(false)} busy={x.addFund.isPending} label="Add given" />
            </form>
          </div>
        </ModalPortal>
      )}
      {x.lineOpen && (
        <ModalPortal>
          <div className="modal-sheet" role="dialog" aria-modal="true" aria-label="Add spend line">
            <button type="button" className="modal-sheet__backdrop" aria-label="Close" onClick={() => x.setLineOpen(false)} />
            <form className="modal-sheet__panel" onSubmit={(e: FormEvent) => { e.preventDefault(); x.addLine.mutate() }}>
              <SheetHead title="Add spend line" onClose={() => x.setLineOpen(false)} />
              <div className="modal-sheet__body">
                <div className="field"><label>Amount (₹)</label>
                  <input required type="number" min={1} step="0.01" value={x.lineForm.amount} onChange={e => x.setLineForm(f => ({ ...f, amount: e.target.value }))} /></div>
                <DateField label="Spend date" value={x.lineForm.spend_date} onChange={iso => x.setLineForm(f => ({ ...f, spend_date: iso }))} required />
                <div className="field"><label>Category</label>
                  <input value={x.lineForm.category} onChange={e => x.setLineForm(f => ({ ...f, category: e.target.value }))} /></div>
                <div className="field"><label>Description</label>
                  <input required value={x.lineForm.description} onChange={e => x.setLineForm(f => ({ ...f, description: e.target.value }))} /></div>
                <div className="field"><label>Location</label>
                  <input value={x.lineForm.spend_location} onChange={e => x.setLineForm(f => ({ ...f, spend_location: e.target.value }))} /></div>
                {x.id && x.adminToken && (
                  <ProofUpload
                    uploadPath={`/api/admin/expenses/${x.id}/proofs?kind=line`}
                    token={x.adminToken}
                    value={x.lineProof}
                    onChange={x.setLineProof}
                    label="Slip / bill / screenshot"
                    hint="Optional — emp can also attach from their app"
                  />
                )}
              </div>
              <SheetFoot onCancel={() => x.setLineOpen(false)} busy={x.addLine.isPending} label="Add spend" />
            </form>
          </div>
        </ModalPortal>
      )}
    </>
  )
}

function SheetHead({ title, onClose }: { title: string; onClose: () => void }) {
  return (
    <div className="modal-sheet__head">
      <div className="modal-sheet__title">{title}</div>
      <button type="button" className="btn btn--ghost btn--sm" onClick={onClose} aria-label="Close"><X size={16} /></button>
    </div>
  )
}

function SheetFoot({ onCancel, busy, label }: { onCancel: () => void; busy: boolean; label: string }) {
  return (
    <div className="modal-sheet__foot">
      <button type="button" className="btn btn--ghost" onClick={onCancel}>Cancel</button>
      <button type="submit" className={`btn btn--primary${busy ? ' is-loading' : ''}`} disabled={busy}>{busy ? 'Saving…' : label}</button>
    </div>
  )
}