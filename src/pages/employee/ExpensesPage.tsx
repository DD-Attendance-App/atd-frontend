import { useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Plus, Trash2, Wallet } from 'lucide-react'
import { useAuth } from '../../auth/AuthContext'
import { DateField } from '../../components/DateField'
import { ProofUpload } from '../../components/ProofUpload'
import { LoadingState, PageHeader, PageStack, PageSticky, Spinner } from '../../components/ui'
import { apiDelete, apiGet, apiPost } from '../../lib/api'
import { formatCurrency, formatDateLong, todayISO } from '../../lib/format'
import { invalidateAfterExpense } from '../../lib/invalidate'

type Trip = {
  id: string
  title: string
  category: string
  location?: string | null
  start_date: string
  end_date?: string | null
  status: string
  totals: { given: number; spent: number; balance: number }
}

type Fund = {
  id: string
  amount: number
  given_date: string
  given_by: string
  payment_method?: string | null
  proof_url?: string | null
}

type Line = {
  id: string
  amount: number
  spend_date: string
  category: string
  description: string
  payment_method?: string | null
  proof_url?: string | null
  proof_name?: string | null
  spend_location?: string | null
  notes?: string | null
}

type Detail = {
  trip: Trip
  funds: Fund[]
  lines: Line[]
  totals: { given: number; spent: number; balance: number }
}

import { NativePageSwitch } from '../../mobile/integration/NativePageSwitch'
import { EmployeeExpensesMobileContent } from '../../mobile/app/employee/EmployeeExpensesMobileContent'

export function EmployeeExpensesPage() {
  return <NativePageSwitch mobile={EmployeeExpensesMobileContent} desktop={EmployeeExpensesPageDesktop} />
}

function EmployeeExpensesPageDesktop() {
  const { empToken } = useAuth()
  const qc = useQueryClient()
  const [selected, setSelected] = useState<string | null>(null)
  const [msg, setMsg] = useState('')
  const [proof, setProof] = useState<{ url: string; name: string; storage_ref?: string } | null>(null)
  const [form, setForm] = useState({
    amount: '',
    spend_date: todayISO(),
    category: 'misc',
    description: '',
    payment_method: 'cash',
    spend_location: '',
    notes: '',
  })

  const listQ = useQuery({
    queryKey: ['emp-expenses'],
    queryFn: () => apiGet<{ trips: Trip[] }>('/api/employee/expenses', empToken!),
    enabled: !!empToken,
  })

  const detailQ = useQuery({
    queryKey: ['emp-expense', selected],
    queryFn: () => apiGet<Detail>(`/api/employee/expenses/${selected}`, empToken!),
    enabled: !!empToken && !!selected,
  })

  const addLine = useMutation({
    mutationFn: () => apiPost(`/api/employee/expenses/${selected}/lines`, {
      amount: Number(form.amount),
      spend_date: form.spend_date,
      category: form.category,
      description: form.description.trim(),
      payment_method: form.payment_method || null,
      spend_location: form.spend_location || null,
      notes: form.notes || null,
      proof_url: proof?.storage_ref ?? proof?.url ?? null,
      proof_name: proof?.name ?? null,
    }, empToken!),
    onSuccess: () => {
      void invalidateAfterExpense(qc, selected ?? undefined)
      setForm(f => ({
        ...f, amount: '', description: '', spend_location: '', notes: '', payment_method: 'cash',
      }))
      setProof(null)
      setMsg('Expense saved')
    },
    onError: (e: Error) => setMsg(e.message),
  })

  async function delLine(lineId: string) {
    if (!window.confirm('Delete this expense?')) return
    try {
      await apiDelete(`/api/employee/expenses/lines/${lineId}`, empToken!)
      void invalidateAfterExpense(qc, selected ?? undefined)
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Delete failed')
    }
  }

  if (listQ.isLoading) return <LoadingState label="Loading expenses…" rows={4} />
  if (listQ.error) return <div className="alert alert--danger">{(listQ.error as Error).message}</div>

  const trips = listQ.data?.trips ?? []

  if (selected) {
    if (detailQ.isLoading) return <LoadingState label="Loading trip…" rows={4} />
    if (detailQ.error) {
      return (
        <div className="emp-page">
          <button type="button" className="btn btn--ghost btn--sm" onClick={() => setSelected(null)}>← Back</button>
          <div className="alert alert--danger">{(detailQ.error as Error).message}</div>
        </div>
      )
    }
    if (!detailQ.data || !empToken) return null

    const { trip, funds, lines, totals } = detailQ.data
    const open = trip.status === 'open'

    return (
      <div className="emp-page">
        <button type="button" className="btn btn--ghost btn--sm" onClick={() => { setSelected(null); setMsg('') }}
          style={{ alignSelf: 'start' }}>
          ← Back
        </button>
        <div className="page-head" style={{ marginBottom: 0 }}>
          <div>
            <h1 style={{ fontSize: '1.25rem' }}>{trip.title}</h1>
            <p>
              {trip.category.toUpperCase()} · {formatDateLong(trip.start_date)} · {trip.status}
            </p>
          </div>
        </div>

        {msg && (
          <div className={`alert ${/fail|error/i.test(msg) ? 'alert--danger' : 'alert--ok'}`}>{msg}</div>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
          <div className="panel" style={{ padding: 12 }}>
            <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-muted)' }}>RECEIVED</div>
            <div style={{ fontWeight: 800 }}>{formatCurrency(totals.given)}</div>
          </div>
          <div className="panel" style={{ padding: 12 }}>
            <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-muted)' }}>SPENT</div>
            <div style={{ fontWeight: 800 }}>{formatCurrency(totals.spent)}</div>
          </div>
          <div className="panel" style={{ padding: 12 }}>
            <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-muted)' }}>BAL</div>
            <div style={{ fontWeight: 800, color: totals.balance < 0 ? 'var(--tint-danger-fg)' : undefined }}>
              {formatCurrency(totals.balance)}
            </div>
          </div>
        </div>

        <div className="panel">
          <div className="panel__head">Money received (from admin)</div>
          <div className="panel__body" style={{ display: 'grid', gap: 8 }}>
            {funds.map(f => (
              <div key={f.id} style={{ fontSize: 13 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
                  <span>
                    {f.given_by} · {formatDateLong(f.given_date)}
                    {f.payment_method ? ` · ${f.payment_method.toUpperCase()}` : ''}
                  </span>
                  <strong>{formatCurrency(Number(f.amount))}</strong>
                </div>
                {f.proof_url && (
                  <a href={f.proof_url} target="_blank" rel="noreferrer" className="exp-proof-link">View proof</a>
                )}
              </div>
            ))}
            {funds.length === 0 && <div className="empty" style={{ padding: 8 }}>None yet</div>}
          </div>
        </div>

        <div className="panel">
          <div className="panel__head">My daily expenses</div>
          <div className="panel__body" style={{ display: 'grid', gap: 10 }}>
            {lines.map(l => (
              <div key={l.id} className="exp-entry">
                <div style={{ fontSize: 13 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                    <strong>{l.category}{l.payment_method ? ` · ${l.payment_method}` : ''}</strong>
                    <strong>{formatCurrency(Number(l.amount))}</strong>
                  </div>
                  <div>{l.description}</div>
                  <div style={{ color: 'var(--text-muted)', fontSize: 11 }}>
                    {formatDateLong(l.spend_date)}
                    {l.spend_location ? ` · ${l.spend_location}` : ''}
                  </div>
                  {l.notes && <div style={{ fontSize: 12 }}>{l.notes}</div>}
                  {l.proof_url && (
                    <a href={l.proof_url} target="_blank" rel="noreferrer" className="exp-proof-link">
                      Slip / screenshot{l.proof_name ? ` · ${l.proof_name}` : ''}
                    </a>
                  )}
                </div>
                {open && (
                  <button type="button" className="btn btn--ghost btn--sm" onClick={() => delLine(l.id)} aria-label="Delete">
                    <Trash2 size={14} />
                  </button>
                )}
              </div>
            ))}
            {lines.length === 0 && <div className="empty" style={{ padding: 8 }}>No spends logged yet</div>}

            {open ? (
              <form
                onSubmit={(e: FormEvent) => { e.preventDefault(); addLine.mutate() }}
                className="exp-entry-form"
              >
                <div style={{ fontWeight: 800, fontSize: 13, marginBottom: 2 }}>Add spend</div>
                <div className="modal-sheet__grid">
                  <div className="field"><label>Amount</label>
                    <input required type="number" min={1} value={form.amount}
                      onChange={e => setForm(f => ({ ...f, amount: e.target.value }))} /></div>
                  <div className="field"><label>Category</label>
                    <select value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))}>
                      {['travel', 'food', 'lodging', 'material', 'labour', 'misc'].map(c => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="modal-sheet__grid">
                  <DateField label="Date" value={form.spend_date}
                    onChange={iso => setForm(f => ({ ...f, spend_date: iso || todayISO() }))} required />
                  <div className="field"><label>Paid via</label>
                    <select value={form.payment_method}
                      onChange={e => setForm(f => ({ ...f, payment_method: e.target.value }))}>
                      <option value="cash">Cash</option>
                      <option value="upi">UPI</option>
                      <option value="online">Online</option>
                      <option value="other">Other</option>
                    </select>
                  </div>
                </div>
                <div className="field"><label>Where spent</label>
                  <input value={form.spend_location}
                    onChange={e => setForm(f => ({ ...f, spend_location: e.target.value }))}
                    placeholder="Shop / hotel / city" /></div>
                <div className="field"><label>Details</label>
                  <input required value={form.description}
                    onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                    placeholder="What did you spend on?" /></div>
                <div className="field"><label>Notes</label>
                  <input value={form.notes}
                    onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
                    placeholder="Optional" /></div>
                <ProofUpload
                  uploadPath={`/api/employee/expenses/${selected}/proofs`}
                  token={empToken}
                  value={proof}
                  onChange={setProof}
                  label="Slip / bill / screenshot"
                  hint="Attach photo of bill or UPI payment"
                />
                <button type="submit" className="btn btn--primary" disabled={addLine.isPending}>
                  {addLine.isPending ? <Spinner size={14} /> : <Plus size={14} />}
                  Save expense
                </button>
              </form>
            ) : (
              <div className="empty" style={{ padding: 10, fontSize: 13 }}>
                This trip is {trip.status} — new spends locked.
              </div>
            )}
          </div>
        </div>
      </div>
    )
  }

  return (
    <PageStack className="emp-page">
      <PageSticky>
        <PageHeader title="My expenses" subtitle="Log daily spends with slips · money received from admin" />
      </PageSticky>
      {trips.length === 0 && (
        <div className="panel empty" style={{ padding: 24 }}>
          <Wallet size={28} style={{ marginBottom: 8, opacity: .5 }} />
          <div style={{ fontWeight: 800 }}>No trips yet</div>
          <div style={{ fontSize: 13 }}>Admin will create a trip when you go for QC / loading.</div>
        </div>
      )}
      <div style={{ display: 'grid', gap: 10 }}>
        {trips.map(t => (
          <button
            key={t.id}
            type="button"
            className="panel"
            onClick={() => setSelected(t.id)}
            style={{ padding: 14, textAlign: 'left', cursor: 'pointer', border: '1px solid var(--border)', background: 'var(--panel)' }}
          >
            <div style={{ fontWeight: 800 }}>{t.title}</div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
              {t.category.toUpperCase()} · {formatDateLong(t.start_date)} · {t.status}
            </div>
            <div style={{ marginTop: 6, fontSize: 13, fontWeight: 700 }}>
              Received {formatCurrency(t.totals.given)} · Spent {formatCurrency(t.totals.spent)} · Bal {formatCurrency(t.totals.balance)}
            </div>
          </button>
        ))}
      </div>
    </PageStack>
  )
}
