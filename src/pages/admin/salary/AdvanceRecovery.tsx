import { recoveryDetails } from '../../../lib/advance-workflow'
import { formatCurrency, formatDateLong } from '../../../lib/format'
import type { useAdminSalaryDetail } from './useAdminSalaryDetail'

export function AdvanceRecovery({ sheet }: { sheet: ReturnType<typeof useAdminSalaryDetail> }) {
  const { advanceState, operations, previousPayments, addAdvMut, stored, locked } = sheet
  const busy = addAdvMut.isPending || !operations.isSuccess
  if (locked) return null
  if (operations.isError) {
    return (
      <div role="alert">
        Previous payments could not be checked. Refresh before saving.
        <button type="button" onClick={() => void operations.refetch()}>Retry payment check</button>
      </div>
    )
  }
  if (operations.isLoading) return <p role="status">Checking previous payments.</p>
  if (advanceState === 'separate') return <p role="status">New separate payment</p>
  if (advanceState === 'completed') return null
  if (!previousPayments.length && advanceState !== 'outcome-unknown') return null

  return (
    <section aria-label="Previous advance payments" className="notice"
      style={{ display: 'grid', gap: 10, marginBottom: 12 }}>
      <span>{advanceState === 'outcome-unknown'
        ? 'The last payment may have been saved. Check it before paying again.'
        : 'Choose a previous payment to recover, or start a separate payment.'}</span>
      {previousPayments.map(operation => {
        const payment = operation.result?.advance ?? recoveryDetails(operation)
        const reference = operation.advance_id ?? operation.operation_key
        const recorded = operation.status === 'completed'
        return (
          <div key={operation.operation_key} style={{ display: 'grid', gap: 4 }}>
            <span>{formatCurrency(payment.amount)} · {formatDateLong(payment.date)}
              {payment.description ? ' · ' + payment.description : ''}</span>
            <small>{recorded ? 'Recorded' : 'Unconfirmed'} · {reference}
              {operation.updated_at ? ' · ' + new Date(operation.updated_at).toLocaleString() : ''}</small>
            <button type="button" className="btn btn--secondary btn--sm"
              disabled={busy || (!!stored && stored.operationKey !== operation.operation_key)}
              onClick={() => addAdvMut.mutate(operation)}>
              {recorded ? 'Recover previous payment' : 'Resume previous payment'} · {reference.slice(-8)}
            </button>
          </div>
        )
      })}
      {advanceState === 'outcome-unknown' && stored && !previousPayments.some(op => op.operation_key === stored.operationKey) && (
        <button type="button" className="btn btn--secondary btn--sm" disabled={busy}
          onClick={() => sheet.setShowAdv(true)}>
          Resume previous payment
        </button>
      )}
      <button type="button" className="btn btn--ghost btn--sm" disabled={busy}
        onClick={sheet.startNewAdvancePayment}>
        New separate payment
      </button>
    </section>
  )
}
