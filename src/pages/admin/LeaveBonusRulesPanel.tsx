import { useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Calculator, Pencil, Plus, Trash2, X } from 'lucide-react'
import { useAuth } from '../../auth/AuthContext'
import { ModalPortal } from '../../components/ModalPortal'
import { useModalNativeBack } from '../../hooks/useModalNativeBack'
import { requestModalClose } from '../../lib/guarded-close'
import { LoadingState, Spinner } from '../../components/ui'
import { DateField } from '../../components/DateField'
import { apiDelete, apiGet, apiPatch, apiPost } from '../../lib/api'
import { formatCurrency, todayISO } from '../../lib/format'
import { invalidateAfterLeaveBonus } from '../../lib/invalidate'
import { tenantQueryKey } from '../../lib/tenant-query'

type Rule = {
  id: string
  code: string
  label: string
  period_type: string
  period_start: string
  period_end: string
  max_leave_days: number
  bonus_amount: number
  count_statuses: string[]
  is_active: boolean
}

type FormState = {
  code: string
  label: string
  period_type: string
  period_start: string
  period_end: string
  max_leave_days: string
  bonus_amount: string
  count_statuses: string
  is_active: boolean
}

const EMPTY: FormState = {
  code: '',
  label: '',
  period_type: 'yearly',
  period_start: `${new Date().getFullYear()}-01-01`,
  period_end: `${new Date().getFullYear()}-12-31`,
  max_leave_days: '25',
  bonus_amount: '5000',
  count_statuses: 'L',
  is_active: true,
}

export function LeaveBonusRulesPanel() {
  const { admin, adminToken } = useAuth()
  const qc = useQueryClient()
  const [creating, setCreating] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState<FormState>(EMPTY)
  const [msg, setMsg] = useState('')
  const [busyId, setBusyId] = useState<string | null>(null)

  const { data, isLoading, error } = useQuery({
    queryKey: tenantQueryKey(admin?.company_id, 'leave-bonus-rules'),
    queryFn: () => apiGet<{ rules: Rule[] }>('/api/admin/leave-bonus-rules', adminToken!),
    enabled: !!adminToken,
  })

  const rules = data?.rules ?? []
  const formOpen = creating || !!editingId
  const editingRule = editingId ? rules.find(r => r.id === editingId) : null
  const formBaseline: FormState = editingRule
    ? {
      code: editingRule.code,
      label: editingRule.label,
      period_type: editingRule.period_type,
      period_start: editingRule.period_start.slice(0, 10),
      period_end: editingRule.period_end.slice(0, 10),
      max_leave_days: String(editingRule.max_leave_days),
      bonus_amount: String(editingRule.bonus_amount),
      count_statuses: (editingRule.count_statuses ?? ['L']).join(','),
      is_active: editingRule.is_active,
    }
    : EMPTY
  const formDirty = formOpen && JSON.stringify(form) !== JSON.stringify(formBaseline)

  function openCreate() {
    setEditingId(null)
    setCreating(true)
    setForm(EMPTY)
    setMsg('')
  }

  function openEdit(r: Rule) {
    setCreating(false)
    setEditingId(r.id)
    setForm({
      code: r.code,
      label: r.label,
      period_type: r.period_type,
      period_start: r.period_start.slice(0, 10),
      period_end: r.period_end.slice(0, 10),
      max_leave_days: String(r.max_leave_days),
      bonus_amount: String(r.bonus_amount),
      count_statuses: (r.count_statuses ?? ['L']).join(','),
      is_active: r.is_active,
    })
    setMsg('')
  }

  function closeForm() {
    setCreating(false)
    setEditingId(null)
    setForm(EMPTY)
  }

  useModalNativeBack(formOpen, closeForm, { dirty: formDirty })

  const saveMut = useMutation({
    mutationFn: async () => {
      const payload = {
        code: form.code.trim().toUpperCase(),
        label: form.label.trim(),
        period_type: form.period_type,
        period_start: form.period_start,
        period_end: form.period_end,
        max_leave_days: Number(form.max_leave_days),
        bonus_amount: Number(form.bonus_amount),
        count_statuses: form.count_statuses.split(/[\s,]+/).map(s => s.trim().toUpperCase()).filter(Boolean),
        is_active: form.is_active,
      }
      if (editingId) {
        const { code: _c, ...patch } = payload
        return apiPatch(`/api/admin/leave-bonus-rules/${editingId}`, patch, adminToken!)
      }
      return apiPost('/api/admin/leave-bonus-rules', payload, adminToken!)
    },
    onSuccess: () => {
      const wasEdit = !!editingId
      void invalidateAfterLeaveBonus(qc)
      closeForm()
      setMsg(wasEdit ? 'Bonus rule updated' : 'Bonus rule created')
    },
    onError: (e: Error) => setMsg(e.message),
  })

  async function compute(r: Rule) {
    setBusyId(r.id)
    setMsg('')
    try {
      const res = await apiPost<{ count: number }>(
        `/api/admin/leave-bonus-rules/${r.id}/compute`,
        {},
        adminToken!,
      )
      setMsg(`Computed for ${res.count} employees · ≤${r.max_leave_days} leaves = bonus`)
      void invalidateAfterLeaveBonus(qc)
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Compute failed')
    } finally {
      setBusyId(null)
    }
  }

  async function remove(r: Rule) {
    if (!window.confirm(`Delete rule "${r.label}"?`)) return
    setBusyId(r.id)
    try {
      await apiDelete(`/api/admin/leave-bonus-rules/${r.id}`, adminToken!)
      if (editingId === r.id) closeForm()
      void invalidateAfterLeaveBonus(qc)
      setMsg('Rule deleted')
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Delete failed')
    } finally {
      setBusyId(null)
    }
  }

  return (
    <section style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 8 }}>
      <div className="page-head" style={{ marginBottom: 0 }}>
        <div>
          <h2 style={{ fontSize: '1.1rem', margin: 0 }}>Leave bonus rules</h2>
          <p style={{ margin: '4px 0 0' }}>
            Yearly (or period) bonus paid once — not added to monthly salary. E.g. ≤25 leaves → bonus; more → no bonus. Admin + employee both see eligibility after Compute.
          </p>
        </div>
        <button type="button" className="btn btn--primary btn--sm" onClick={openCreate}>
          <Plus size={14} /> Add rule
        </button>
      </div>

      {msg && (
        <div className={`alert ${/fail|error/i.test(msg) ? 'alert--danger' : 'alert--ok'}`}>{msg}</div>
      )}
      {error && <div className="alert alert--danger">{(error as Error).message}</div>}

      {isLoading && <LoadingState label="Loading bonus rules…" rows={3} />}

      <div style={{ display: 'grid', gap: 8 }}>
        {rules.map(r => (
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
              ≤ {r.max_leave_days} leaves → {formatCurrency(Number(r.bonus_amount))} bonus
              <span style={{ color: 'var(--text-muted)', fontWeight: 600 }}> · count { (r.count_statuses ?? ['L']).join(', ') }</span>
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button type="button" className="btn btn--primary btn--sm"
                disabled={busyId === r.id} onClick={() => compute(r)}>
                {busyId === r.id ? <Spinner size={14} /> : <Calculator size={14} />}
                Compute all emp
              </button>
              <button type="button" className="btn btn--ghost btn--sm" onClick={() => openEdit(r)}>
                <Pencil size={14} /> Edit
              </button>
              <button type="button" className="btn btn--danger btn--sm" onClick={() => remove(r)} disabled={busyId === r.id}>
                <Trash2 size={14} />
              </button>
            </div>
          </div>
        ))}
        {!isLoading && rules.length === 0 && (
          <div className="panel empty" style={{ padding: 16 }}>No leave bonus rules yet — add one (e.g. 25 leaves / year).</div>
        )}
      </div>

      {formOpen && (
        <ModalPortal>
        <div className="modal-sheet" role="dialog" aria-modal="true" aria-label={editingId ? 'Edit leave bonus rule' : 'New leave bonus rule'}>
          <button type="button" className="modal-sheet__backdrop" aria-label="Close" onClick={() => requestModalClose(closeForm, formDirty)} />
          <form
            className="modal-sheet__panel modal-sheet__panel--wide"
            onSubmit={(e: FormEvent) => { e.preventDefault(); saveMut.mutate() }}
          >
            <div className="modal-sheet__head">
              <div>
                <div className="modal-sheet__title">{editingId ? 'Edit leave bonus rule' : 'New leave bonus rule'}</div>
                <div className="modal-sheet__sub">Period bonus — not in monthly salary</div>
              </div>
              <button type="button" className="btn btn--ghost btn--sm" onClick={closeForm} aria-label="Close">
                <X size={16} />
              </button>
            </div>
            <div className="modal-sheet__body">
              <div className="modal-sheet__grid">
                <div className="field">
                  <label>Code</label>
                  <input required disabled={!!editingId} value={form.code}
                    onChange={e => setForm(f => ({ ...f, code: e.target.value }))}
                    placeholder="YEARLY_2026" />
                </div>
                <div className="field">
                  <label>Period type</label>
                  <select value={form.period_type} onChange={e => setForm(f => ({ ...f, period_type: e.target.value }))}>
                    <option value="yearly">Yearly</option>
                    <option value="half_yearly">Half yearly</option>
                    <option value="quarterly">Quarterly</option>
                    <option value="custom">Custom</option>
                  </select>
                </div>
              </div>
              <div className="field">
                <label>Label</label>
                <input required value={form.label} onChange={e => setForm(f => ({ ...f, label: e.target.value }))} />
              </div>
              <div className="modal-sheet__grid">
                <DateField label="Period start" value={form.period_start}
                  onChange={iso => setForm(f => ({ ...f, period_start: iso || todayISO() }))} required />
                <DateField label="Period end" value={form.period_end}
                  onChange={iso => setForm(f => ({ ...f, period_end: iso || todayISO() }))} required />
              </div>
              <div className="modal-sheet__grid">
                <div className="field">
                  <label>Max leave days (inclusive)</label>
                  <input type="number" min={0} required value={form.max_leave_days}
                    onChange={e => setForm(f => ({ ...f, max_leave_days: e.target.value }))} />
                </div>
                <div className="field">
                  <label>Bonus amount (₹)</label>
                  <input type="number" min={0} required value={form.bonus_amount}
                    onChange={e => setForm(f => ({ ...f, bonus_amount: e.target.value }))} />
                </div>
              </div>
              <div className="field">
                <label>Count statuses (comma)</label>
                <input value={form.count_statuses}
                  onChange={e => setForm(f => ({ ...f, count_statuses: e.target.value }))}
                  placeholder="L" />
              </div>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, fontWeight: 600 }}>
                <input type="checkbox" checked={form.is_active}
                  onChange={e => setForm(f => ({ ...f, is_active: e.target.checked }))} />
                Active
              </label>
            </div>
            <div className="modal-sheet__foot">
              <button type="button" className="btn btn--ghost" onClick={closeForm}>Cancel</button>
              <button type="submit" className={`btn btn--primary${saveMut.isPending ? ' is-loading' : ''}`} disabled={saveMut.isPending}>
                {saveMut.isPending && <Spinner size={14} />}
                Save rule
              </button>
            </div>
          </form>
        </div>
        </ModalPortal>
      )}
    </section>
  )
}
