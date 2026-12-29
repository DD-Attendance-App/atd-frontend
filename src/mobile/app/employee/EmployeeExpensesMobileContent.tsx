import { useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Plus, Trash2 } from 'lucide-react'
import { androidUi } from '../../../lib/android-ui'
import { employeeQueryKey } from '../../../lib/tenant-query'
import { useAuth } from '../../../auth/AuthContext'
import { apiDelete, apiGet, apiPost } from '../../../lib/api'
import { formatCurrency, formatDateLong, todayISO } from '../../../lib/format'
import { invalidateAfterExpense } from '../../../lib/invalidate'
import { DateField } from '../../../components/DateField'
import { ProofUpload } from '../../../components/ProofUpload'
import { Spinner } from '../../../components/ui'
import { useMobileChrome } from '../../integration/MobileChromeContext'
import { M3Block, M3Div, M3List, M3Muted, M3Row, M3Small } from '../../components/ui-helpers'
import { MobileErrorBlock, MobileListSkeleton, MobileDetailSkeleton } from '../shared/mobile-states'

type Trip = {
  id: string
  title: string
  category: string
  location?: string | null
  start_date: string
  status: string
  totals?: { given: number; spent: number; balance: number }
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

export function EmployeeExpensesMobileContent() {
  const { empToken, employee } = useAuth()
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
    queryKey: androidUi() ? employeeQueryKey(employee?.id, 'expenses') : ['emp-expenses'],
    queryFn: () => apiGet<{ trips: Trip[] }>('/api/employee/expenses', empToken!),
    enabled: !!empToken && (!androidUi() || !!employee?.id),
  })

  const detailQ = useQuery({
    queryKey: androidUi() ? employeeQueryKey(employee?.id, 'expense', selected) : ['emp-expense', selected],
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
      setForm(f => ({ ...f, amount: '', description: '', spend_location: '', notes: '', payment_method: 'cash' }))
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

  useMobileChrome({
    title: selected ? (detailQ.data?.trip.title ?? 'Expense trip') : 'My expenses',
    subtitle: selected ? detailQ.data?.trip.status : 'Trips and reimbursements',
    hideNav: !!selected,
  })

  if (!selected) {
    if (listQ.isLoading) return <MobileListSkeleton />
    if (listQ.error && (!androidUi() || !listQ.data)) {
      return <MobileErrorBlock message={(listQ.error as Error).message} onRetry={() => void listQ.refetch()} />
    }
    const trips = listQ.data?.trips ?? []
    return (
      <M3List>
        {trips.length === 0 && <div className="m3-empty">No expense trips assigned to you.</div>}
        {trips.map(t => (
          <button key={t.id} type="button" className="m3-list-row m3-list-row--tap"
            style={{ flexDirection: 'column', alignItems: 'stretch', display: 'flex', width: '100%', textAlign: 'left' }}
            onClick={() => { setSelected(t.id); setMsg('') }}>
            <M3Row justify="space-between">
              <M3Block style={{ minWidth: 0, flex: 1 }}>
                <div style={{ fontWeight: 700 }}>{t.title}</div>
                <M3Muted>{formatDateLong(t.start_date)}</M3Muted>
              </M3Block>
              <span className="m3-chip m3-chip--muted">{t.status}</span>
            </M3Row>
            {t.totals && (
              <M3Muted style={{ marginTop: 6 }}>Spent {formatCurrency(t.totals.spent)} · Balance {formatCurrency(t.totals.balance)}</M3Muted>
            )}
          </button>
        ))}
      </M3List>
    )
  }

  if (detailQ.isLoading) return <MobileDetailSkeleton />
  if (detailQ.error) {
    return (
      <>
        <button type="button" className="m3-btn m3-btn--ghost" onClick={() => setSelected(null)}>‹ Expenses</button>
        <MobileErrorBlock message={(detailQ.error as Error).message} onRetry={() => void detailQ.refetch()} />
      </>
    )
  }
  if (!detailQ.data || !empToken) return null

  const { trip, funds, lines, totals } = detailQ.data
  const open = trip.status === 'open'
  const ok = msg && !/fail|error/i.test(msg)

  return (
    <>
      <button type="button" className="m3-btn m3-btn--ghost" style={{ width: 'auto', marginBottom: 12, minHeight: 36 }}
        onClick={() => { setSelected(null); setMsg('') }}>‹ Expenses</button>
      {msg && <p className={`m3-field-hint${ok ? ' m3-field-hint--ok' : ' m3-field-hint--error'}`}>{msg}</p>}
      <M3Div className="m3-surface-card" style={{ marginBottom: 12 }}>
        <M3Muted>{trip.category.toUpperCase()} · {formatDateLong(trip.start_date)}</M3Muted>
        <M3Row justify="space-between" style={{ marginTop: 10 }}>
          <M3Block><M3Small>Received</M3Small><strong>{formatCurrency(totals.given)}</strong></M3Block>
          <M3Block><M3Small>Spent</M3Small><strong>{formatCurrency(totals.spent)}</strong></M3Block>
          <M3Block><M3Small>Balance</M3Small><strong>{formatCurrency(totals.balance)}</strong></M3Block>
        </M3Row>
      </M3Div>
      <M3Small>Money received</M3Small>
      <M3List style={{ marginBottom: 14 }}>
        {funds.map(f => (
          <M3Row key={f.id} justify="space-between" style={{ marginBottom: 8, alignItems: 'flex-start' }}>
            <M3Block>
              <div>{f.given_by} · {formatDateLong(f.given_date)}{f.payment_method ? ` · ${f.payment_method.toUpperCase()}` : ''}</div>
              {f.proof_url && <a href={f.proof_url} target="_blank" rel="noreferrer">View proof</a>}
            </M3Block>
            <strong>{formatCurrency(Number(f.amount))}</strong>
          </M3Row>
        ))}
        {funds.length === 0 && <div className="m3-empty">None yet</div>}
      </M3List>
      <M3Small>My daily expenses</M3Small>
      <M3List style={{ marginBottom: 14 }}>
        {lines.map(l => (
          <M3Row key={l.id} style={{ flexDirection: 'column', alignItems: 'stretch', gap: 6, marginBottom: 8 }}>
            <M3Row justify="space-between">
              <strong>{l.category}{l.payment_method ? ` · ${l.payment_method}` : ''}</strong>
              <strong>{formatCurrency(Number(l.amount))}</strong>
            </M3Row>
            <div>{l.description}</div>
            <M3Muted>{formatDateLong(l.spend_date)}{l.spend_location ? ` · ${l.spend_location}` : ''}</M3Muted>
            {l.proof_url && <a href={l.proof_url} target="_blank" rel="noreferrer">Slip / screenshot{l.proof_name ? ` · ${l.proof_name}` : ''}</a>}
            {open && (
              <button type="button" className="m3-btn m3-btn--ghost" onClick={() => void delLine(l.id)}>
                <Trash2 size={14} /> Delete
              </button>
            )}
          </M3Row>
        ))}
        {lines.length === 0 && <div className="m3-empty">No spends logged yet</div>}
      </M3List>
      {open ? (
        <form className="m3-surface-card" style={{ display: 'grid', gap: 10, padding: 12 }}
          onSubmit={(e: FormEvent) => { e.preventDefault(); addLine.mutate() }}>
          <div style={{ fontWeight: 800 }}>Add spend</div>
          <div className="field"><label htmlFor="emp-spend-amount">Amount</label>
            <input id="emp-spend-amount" required type="number" min={1} value={form.amount} onChange={e => setForm(f => ({ ...f, amount: e.target.value }))} /></div>
          <div className="field"><label htmlFor="emp-spend-category">Category</label>
            <select id="emp-spend-category" value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))}>
              {['travel', 'food', 'lodging', 'material', 'labour', 'misc'].map(c => <option key={c} value={c}>{c}</option>)}
            </select></div>
          <DateField label="Date" value={form.spend_date} onChange={iso => setForm(f => ({ ...f, spend_date: iso || todayISO() }))} required />
          <div className="field"><label htmlFor="emp-spend-method">Paid via</label>
            <select id="emp-spend-method" value={form.payment_method} onChange={e => setForm(f => ({ ...f, payment_method: e.target.value }))}>
              <option value="cash">Cash</option>
              <option value="upi">UPI</option>
              <option value="online">Online</option>
              <option value="other">Other</option>
            </select></div>
          <div className="field"><label htmlFor="emp-spend-where">Where spent</label>
            <input id="emp-spend-where" value={form.spend_location} onChange={e => setForm(f => ({ ...f, spend_location: e.target.value }))} /></div>
          <div className="field"><label htmlFor="emp-spend-details">Details</label>
            <input id="emp-spend-details" required value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} /></div>
          <div className="field"><label htmlFor="emp-spend-notes">Notes</label>
            <input id="emp-spend-notes" value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} /></div>
          <ProofUpload
            uploadPath={`/api/employee/expenses/${selected}/proofs`}
            token={empToken}
            value={proof}
            onChange={setProof}
            label="Slip / bill / screenshot"
            hint="Attach photo of bill or UPI payment"
          />
          <button type="submit" className="m3-btn m3-btn--primary" disabled={addLine.isPending}>
            {addLine.isPending ? <Spinner size={14} /> : <Plus size={14} />} Save expense
          </button>
        </form>
      ) : (
        <div className="m3-empty">This trip is {trip.status} — new spends locked.</div>
      )}
    </>
  )
}
