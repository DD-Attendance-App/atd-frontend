import { Calculator, Pencil, Plus, Trash2 } from 'lucide-react'
import { LoadingState, Spinner } from '../../components/ui'
import { LeaveBonusRulesSheets } from './settings/LeaveBonusRulesSheets'
import { useLeaveBonusRules } from './settings/useLeaveBonusRules'

export function LeaveBonusRulesPanel() {
  const lb = useLeaveBonusRules()

  return (
    <section style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 8 }}>
      <div className="page-head" style={{ marginBottom: 0 }}>
        <div>
          <h2 style={{ fontSize: '1.1rem', margin: 0 }}>Leave bonus rules</h2>
          <p style={{ margin: '4px 0 0' }}>
            Yearly (or period) bonus paid once — not added to monthly salary. E.g. ≤25 leaves → bonus; more → no bonus. Admin + employee both see eligibility after Compute.
          </p>
        </div>
        <button type="button" className="btn btn--primary btn--sm" onClick={lb.openCreate}>
          <Plus size={14} /> Add rule
        </button>
      </div>

      {lb.msg && (
        <div className={`alert ${/fail|error/i.test(lb.msg) ? 'alert--danger' : 'alert--ok'}`}>{lb.msg}</div>
      )}
      {lb.error && <div className="alert alert--danger">{(lb.error as Error).message}</div>}

      {lb.isLoading && <LoadingState label="Loading bonus rules…" rows={3} />}

      <div style={{ display: 'grid', gap: 8 }}>
        {lb.rules.map(r => (
          <div key={r.id} className="panel" style={{ padding: 14, display: 'grid', gap: 8 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
              <div>
                <div style={{ fontWeight: 800 }}>{r.label}</div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                  {r.code} · {r.period_type} · {r.period_start.slice(0, 10)} → {r.period_end.slice(0, 10)}
                </div>
              </div>
              <span className={`badge ${r.is_active ? 'badge--ok' : 'badge--muted'}`}>
                {r.is_active ? 'Active' : 'Off'}
              </span>
            </div>
            <div style={{ fontSize: 13, fontWeight: 700 }}>
              ≤ {r.max_leave_days} leaves → {lb.formatCurrency(Number(r.bonus_amount))} bonus
              <span style={{ color: 'var(--text-muted)', fontWeight: 600 }}> · count {(r.count_statuses ?? ['L']).join(', ')}</span>
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button type="button" className="btn btn--primary btn--sm" disabled={lb.busyId === r.id} onClick={() => void lb.compute(r)}>
                {lb.busyId === r.id ? <Spinner size={14} /> : <Calculator size={14} />}
                Compute all emp
              </button>
              <button type="button" className="btn btn--ghost btn--sm" onClick={() => lb.openEdit(r)}>
                <Pencil size={14} /> Edit
              </button>
              <button type="button" className="btn btn--danger btn--sm" onClick={() => void lb.remove(r)} disabled={lb.busyId === r.id}>
                <Trash2 size={14} />
              </button>
            </div>
          </div>
        ))}
        {!lb.isLoading && lb.rules.length === 0 && (
          <div className="panel empty" style={{ padding: 16 }}>No leave bonus rules yet — add one (e.g. 25 leaves / year).</div>
        )}
      </div>

      <LeaveBonusRulesSheets lb={lb} />
    </section>
  )
}