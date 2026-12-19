import { Calculator, Pencil, Plus, Trash2 } from 'lucide-react'
import { LeaveBonusRulesSheets } from '../../../pages/admin/settings/LeaveBonusRulesSheets'
import { useLeaveBonusRules } from '../../../pages/admin/settings/useLeaveBonusRules'
import { Spinner } from '../../../components/ui'
import { M3Block, M3Div, M3List, M3Muted, M3Row } from '../../components/ui-helpers'
import { MobileErrorBlock, MobileLoadingBlock } from '../shared/mobile-states'

export function LeaveBonusRulesMobileContent() {
  const lb = useLeaveBonusRules()

  if (lb.isLoading) return <MobileLoadingBlock />
  if (lb.error) return <MobileErrorBlock message={(lb.error as Error).message} onRetry={() => void lb.refetch()} />

  return (
    <>
      <M3Muted style={{ marginBottom: 10, lineHeight: 1.45 }}>
        Yearly or period bonus paid once — not added to monthly salary. Admin and employees see eligibility after Compute.
      </M3Muted>
      <M3Row gap={8} style={{ marginBottom: 12 }}>
        <button type="button" className="m3-btn m3-btn--primary" style={{ flex: 1 }} onClick={lb.openCreate}>
          <Plus size={18} /> Add rule
        </button>
      </M3Row>
      {lb.msg && (
        <p className={`m3-field-hint${/fail|error/i.test(lb.msg) ? ' m3-field-hint--error' : ' m3-field-hint--ok'}`} style={{ marginBottom: 8 }}>{lb.msg}</p>
      )}
      <M3List>
        {lb.rules.length === 0 && <M3Div className="m3-empty">No leave bonus rules yet — add one (e.g. 25 leaves / year).</M3Div>}
        {lb.rules.map(r => (
          <M3Div key={r.id} className="m3-surface-card" style={{ marginBottom: 10, padding: 12 }}>
            <M3Row justify="space-between" gap={8} style={{ marginBottom: 6 }}>
              <M3Block style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 700 }}>{r.label}</div>
                <M3Muted>{r.code} · {r.period_type} · {r.period_start.slice(0, 10)} → {r.period_end.slice(0, 10)}</M3Muted>
              </M3Block>
              <span className={`m3-chip ${r.is_active ? 'm3-chip--success' : 'm3-chip--muted'}`}>{r.is_active ? 'Active' : 'Off'}</span>
            </M3Row>
            <div style={{ fontWeight: 700, fontSize: 'var(--m3-caption)', marginBottom: 10 }}>
              ≤ {r.max_leave_days} leaves → {lb.formatCurrency(Number(r.bonus_amount))} bonus
              <M3Muted> · count {(r.count_statuses ?? ['L']).join(', ')}</M3Muted>
            </div>
            <M3Row gap={8}>
              <button type="button" className="m3-btn m3-btn--primary" style={{ flex: 1, minHeight: 40 }} disabled={lb.busyId === r.id} onClick={() => void lb.compute(r)}>
                {lb.busyId === r.id ? <Spinner size={16} /> : <Calculator size={16} />} Compute
              </button>
              <button type="button" className="m3-btn m3-btn--tonal" style={{ width: 48, minHeight: 40 }} aria-label="Edit rule" onClick={() => lb.openEdit(r)}><Pencil size={16} /></button>
              <button type="button" className="m3-btn m3-btn--tonal" style={{ width: 48, minHeight: 40 }} aria-label="Delete rule" disabled={lb.busyId === r.id} onClick={() => void lb.remove(r)}><Trash2 size={16} /></button>
            </M3Row>
          </M3Div>
        ))}
      </M3List>
      <LeaveBonusRulesSheets lb={lb} />
    </>
  )
}