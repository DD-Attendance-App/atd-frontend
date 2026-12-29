import { useRef, useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, ChevronDown, ChevronRight, Download, FileSpreadsheet, Plus, Trash2, Upload } from 'lucide-react'
import { useAuth } from '../../auth/AuthContext'
import { DateField } from '../../components/DateField'
import { ProofUpload } from '../../components/ProofUpload'
import { LoadingState, PageStack, Spinner } from '../../components/ui'
import { apiDelete, apiDownload, apiGet, apiPatch, apiPost, apiUpload } from '../../lib/api'
import { ensureFundOperation, readFundOperation, writeFundOperation } from '../../lib/expense-operation-store'
import { formatCurrency, formatDateLong, todayISO } from '../../lib/format'
import { invalidateAfterExpense } from '../../lib/invalidate'
import { tenantQueryKey } from '../../lib/tenant-query'
import { NativePageSwitch } from '../../mobile/integration/NativePageSwitch'
import { ExpenseDetailMobileContent } from '../../mobile/app/admin/ExpenseDetailMobileContent'

type Fund = {
  id: string
  amount: number
  given_date: string
  given_by: string
  notes?: string | null
  payment_method?: string | null
  proof_url?: string | null
  proof_name?: string | null
}

type Line = {
  id: string
  amount: number
  spend_date: string
  category: string
  description: string
  receipt_ref?: string | null
  payment_method?: string | null
  proof_url?: string | null
  proof_name?: string | null
  spend_location?: string | null
  notes?: string | null
}

type Detail = {
  trip: {
    id: string
    title: string
    category: string
    location?: string | null
    start_date: string
    end_date?: string | null
    status: string
    notes?: string | null
    employees?: { id: string; name: string; emp_code: string } | { id: string; name: string; emp_code: string }[]
  }
  funds: Fund[]
  lines: Line[]
  totals: { given: number; spent: number; balance: number }
}

function statusBadge(status: string) {
  if (status === 'open') return 'badge--warn'
  if (status === 'settled') return 'badge--ok'
  return 'badge--muted'
}

function methodLabel(m?: string | null) {
  if (!m) return null
  return m.toUpperCase()
}

export function ExpenseDetailPage() {
  return <NativePageSwitch mobile={ExpenseDetailMobileContent} desktop={ExpenseDetailPageDesktop} />
}

function ExpenseDetailPageDesktop() {
  const { id } = useParams<{ id: string }>()
  const { adminToken, admin } = useAuth()
  const qc = useQueryClient()
  const bulkRef = useRef<HTMLInputElement>(null)
  const [msg, setMsg] = useState('')
  const [fundProof, setFundProof] = useState<{ url: string; name: string; storage_ref?: string } | null>(null)
  const [lineProof, setLineProof] = useState<{ url: string; name: string; storage_ref?: string } | null>(null)
  const [fundForm, setFundForm] = useState({
    amount: '',
    given_by: admin?.email ?? 'Admin',
    given_date: todayISO(),
    notes: '',
    payment_method: 'cash' as 'cash' | 'upi' | 'online',
  })
  const [lineForm, setLineForm] = useState({
    amount: '',
    spend_date: todayISO(),
    category: 'misc',
    description: '',
    receipt_ref: '',
    payment_method: 'cash',
    spend_location: '',
    notes: '',
  })
  const [bulkBusy, setBulkBusy] = useState(false)
  const [showEmpExpenses, setShowEmpExpenses] = useState(false)

  const { data, isLoading, error } = useQuery({
    queryKey: tenantQueryKey(admin?.company_id, 'expense', id),
    queryFn: () => apiGet<Detail>(`/api/admin/expenses/${id}`, adminToken!),
    enabled: !!adminToken && !!id,
  })

  function refresh() {
    void invalidateAfterExpense(qc, id)
  }

  const addFund = useMutation({
    mutationFn: () => {
      const fingerprint = JSON.stringify({
        amount: fundForm.amount,
        given_by: fundForm.given_by,
        given_date: fundForm.given_date,
        notes: fundForm.notes,
        payment_method: fundForm.payment_method,
        proof: fundProof?.storage_ref ?? fundProof?.url ?? null,
      })
      const op = readFundOperation(admin?.company_id, id!) ?? ensureFundOperation(admin?.company_id, id!, fingerprint)
      setMsg('Recording cash given…')
      return apiPost(`/api/admin/expenses/${id}/funds`, {
        amount: Number(fundForm.amount),
        given_by: fundForm.given_by.trim(),
        given_date: fundForm.given_date,
        notes: fundForm.notes || null,
        payment_method: fundForm.payment_method,
        proof_url: fundProof?.storage_ref ?? fundProof?.url ?? null,
        proof_name: fundProof?.name ?? null,
        operation_key: op.fundKey,
      }, adminToken!)
    },
    onSuccess: () => {
      writeFundOperation(admin?.company_id, id!, null)
      refresh()
      setFundForm(f => ({ ...f, amount: '', notes: '', payment_method: 'cash' }))
      setFundProof(null)
      setMsg('Given entry added')
    },
    onError: (e: Error) => setMsg(e.message),
  })

  const addLine = useMutation({
    mutationFn: () => apiPost(`/api/admin/expenses/${id}/lines`, {
      amount: Number(lineForm.amount),
      spend_date: lineForm.spend_date,
      category: lineForm.category,
      description: lineForm.description.trim(),
      receipt_ref: lineForm.receipt_ref || null,
      payment_method: lineForm.payment_method || null,
      spend_location: lineForm.spend_location || null,
      notes: lineForm.notes || null,
      proof_url: lineProof?.storage_ref ?? lineProof?.url ?? null,
      proof_name: lineProof?.name ?? null,
    }, adminToken!),
    onSuccess: () => {
      refresh()
      setLineForm(f => ({
        ...f, amount: '', description: '', receipt_ref: '', spend_location: '', notes: '', payment_method: 'cash',
      }))
      setLineProof(null)
      setMsg('Daily expense added')
    },
    onError: (e: Error) => setMsg(e.message),
  })

  const setStatus = useMutation({
    mutationFn: (status: string) => apiPatch(`/api/admin/expenses/${id}`, { status }, adminToken!),
    onSuccess: () => { refresh(); setMsg('Status updated') },
    onError: (e: Error) => setMsg(e.message),
  })

  const delFundMut = useMutation({
    mutationFn: (fundId: string) =>
      apiDelete(`/api/admin/expenses/${id}/funds/${fundId}`, adminToken!),
    onSuccess: () => {
      refresh()
      setMsg('Given entry deleted')
    },
    onError: (e: Error) => setMsg(e.message || 'Delete failed'),
  })

  const delLineMut = useMutation({
    mutationFn: (lineId: string) =>
      apiDelete(`/api/admin/expenses/${id}/lines/${lineId}`, adminToken!),
    onSuccess: () => {
      refresh()
      setMsg('Expense deleted')
    },
    onError: (e: Error) => setMsg(e.message || 'Delete failed'),
  })

  function delFund(fundId: string) {
    if (!window.confirm('Delete this given entry?')) return
    delFundMut.mutate(fundId)
  }

  function delLine(lineId: string) {
    if (!window.confirm('Delete this expense line?')) return
    delLineMut.mutate(lineId)
  }

  async function downloadTemplate() {
    try {
      await apiDownload(`/api/admin/expenses/${id}/lines/template`, adminToken!, 'expense_lines.xlsx')
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Download failed')
    }
  }

  async function onBulkFile(file: File | null) {
    if (!file || !id || !adminToken) return
    setBulkBusy(true)
    setMsg('')
    try {
      const fd = new FormData()
      fd.append('file', file)
      const res = await apiUpload<{ inserted: number; skipped_errors?: string[] }>(
        `/api/admin/expenses/${id}/lines/bulk`,
        fd,
        adminToken,
      )
      refresh()
      const skip = res.skipped_errors?.length ? ` (${res.skipped_errors.length} rows skipped)` : ''
      setMsg(`Bulk upload: ${res.inserted} expenses added${skip}`)
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Bulk upload failed')
    } finally {
      setBulkBusy(false)
      if (bulkRef.current) bulkRef.current.value = ''
    }
  }

  if (isLoading) return <LoadingState label="Loading trip…" rows={5} />
  if (error) return <div className="alert alert--danger">{(error as Error).message}</div>
  if (!data || !id || !adminToken) return null

  const { trip, funds, lines, totals } = data
  const emp = trip.employees
    ? (Array.isArray(trip.employees) ? trip.employees[0] : trip.employees)
    : null
  const needsProof = fundForm.payment_method === 'upi' || fundForm.payment_method === 'online'

  return (
    <PageStack className="exp-page">
      <div className="page-head">
        <div>
          <Link to="/admin/expenses" className="exp-back">
            <ArrowLeft size={14} /> Expenses
          </Link>
          <h1 style={{ marginTop: 4 }}>{trip.title}</h1>
          <p>
            {emp ? `${emp.emp_code} · ${emp.name}` : 'Employee'}
            {' · '}{trip.category.toUpperCase()}
            {trip.location ? ` · ${trip.location}` : ''}
            {' · '}{formatDateLong(trip.start_date)}
            {trip.end_date ? ` → ${formatDateLong(trip.end_date)}` : ''}
          </p>
        </div>
        <div className="page-head__actions">
          <span className={`badge ${statusBadge(trip.status)}`}>{trip.status}</span>
          {trip.status === 'open' ? (
            <button type="button" className="btn btn--primary btn--sm" onClick={() => setStatus.mutate('settled')}
              disabled={setStatus.isPending}>
              Mark settled
            </button>
          ) : (
            <button type="button" className="btn btn--ghost btn--sm" onClick={() => setStatus.mutate('open')}
              disabled={setStatus.isPending}>
              Reopen
            </button>
          )}
        </div>
      </div>

      {msg && <div className={`alert ${/fail|error|invalid|required/i.test(msg) ? 'alert--danger' : 'alert--ok'}`}>{msg}</div>}

      <div className="org-kpis exp-kpis">
        <div className="kpi-card">
          <div className="kpi-card__value">{formatCurrency(totals.given)}</div>
          <div className="kpi-card__label">Given (admin)</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-card__value">{formatCurrency(totals.spent)}</div>
          <div className="kpi-card__label">Spent (employee)</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-card__value" style={{
            color: totals.balance < 0 ? 'var(--tint-danger-fg)' : 'var(--green-primary)',
          }}>
            {formatCurrency(totals.balance)}
          </div>
          <div className="kpi-card__label">Balance</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-card__value" style={{ fontSize: '1rem', textTransform: 'capitalize' }}>{trip.status}</div>
          <div className="kpi-card__label">Status</div>
        </div>
      </div>

      {trip.notes && (
        <div className="panel" style={{ padding: 14, fontSize: 13 }}>{trip.notes}</div>
      )}

      <div className="exp-detail-grid">
        {/* Admin: Given */}
        <section className="panel">
          <div className="panel__head org-panel__head">
            <span>Given · admin</span>
            <span className="org-panel__meta">Cash / UPI / Online</span>
          </div>
          <div className="panel__body" style={{ display: 'grid', gap: 10 }}>
            {funds.map(f => (
              <div key={f.id} className="exp-entry">
                <div>
                  <div style={{ fontWeight: 800, display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                    {formatCurrency(Number(f.amount))}
                    {f.payment_method && <span className="badge badge--muted">{methodLabel(f.payment_method)}</span>}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                    {f.given_by} · {formatDateLong(f.given_date)}
                  </div>
                  {f.notes && <div style={{ fontSize: 12 }}>{f.notes}</div>}
                  {f.proof_url && (
                    <a href={f.proof_url} target="_blank" rel="noreferrer" className="exp-proof-link">
                      View payment proof{f.proof_name ? ` · ${f.proof_name}` : ''}
                    </a>
                  )}
                </div>
                <button
                  type="button"
                  className="btn btn--danger btn--sm"
                  disabled={delFundMut.isPending}
                  onClick={(e) => { e.preventDefault(); e.stopPropagation(); delFund(f.id) }}
                  aria-label="Delete given entry"
                  title="Delete"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
            {funds.length === 0 && <div className="empty" style={{ padding: 8 }}>No money given yet</div>}

            <form
              onSubmit={(e: FormEvent) => {
                e.preventDefault()
                if (needsProof && !fundProof) {
                  setMsg('UPI / Online given requires a payment screenshot')
                  return
                }
                addFund.mutate()
              }}
              className="exp-entry-form"
            >
              <div className="field">
                <label>Payment method</label>
                <div className="pay-method">
                  {(['cash', 'upi', 'online'] as const).map(m => (
                    <button
                      key={m}
                      type="button"
                      className={`pay-method__btn${fundForm.payment_method === m ? ' is-active' : ''}`}
                      onClick={() => setFundForm(f => ({ ...f, payment_method: m }))}
                    >
                      {m === 'cash' ? 'Cash' : m === 'upi' ? 'UPI' : 'Online'}
                    </button>
                  ))}
                </div>
              </div>
              <div className="modal-sheet__grid">
                <div className="field"><label>Amount</label>
                  <input required type="number" min={1} value={fundForm.amount}
                    onChange={e => setFundForm(f => ({ ...f, amount: e.target.value }))} /></div>
                <div className="field"><label>Given by</label>
                  <input required value={fundForm.given_by}
                    onChange={e => setFundForm(f => ({ ...f, given_by: e.target.value }))} /></div>
              </div>
              <DateField label="Date" value={fundForm.given_date}
                onChange={iso => setFundForm(f => ({ ...f, given_date: iso || todayISO() }))} required />
              <ProofUpload
                uploadPath={`/api/admin/expenses/${id}/proofs?kind=fund`}
                token={adminToken}
                value={fundProof}
                onChange={setFundProof}
                required={needsProof}
                label={needsProof ? 'Payment screenshot' : 'Payment screenshot (optional)'}
                hint={needsProof ? 'Required for UPI / Online' : 'Optional for cash'}
              />
              <div className="field"><label>Notes</label>
                <input value={fundForm.notes} onChange={e => setFundForm(f => ({ ...f, notes: e.target.value }))}
                  placeholder="Optional" /></div>
              <button type="submit" className="btn btn--primary btn--sm" disabled={addFund.isPending}>
                {addFund.isPending ? <Spinner size={14} /> : <Plus size={14} />} Add given
              </button>
            </form>
          </div>
        </section>

        {/* Employee spends — collapsed by default */}
        <section className="panel">
          <button
            type="button"
            className="exp-collapse-toggle"
            onClick={() => setShowEmpExpenses(v => !v)}
            aria-expanded={showEmpExpenses}
          >
            <span className="exp-collapse-toggle__left">
              {showEmpExpenses ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
              <span>Daily expenses · employee</span>
              <span className="badge badge--muted">{lines.length}</span>
            </span>
            <span className="exp-collapse-toggle__right">
              {showEmpExpenses ? 'Hide' : 'Open'}
            </span>
          </button>

          {showEmpExpenses && (
          <div className="panel__body" style={{ display: 'grid', gap: 10, borderTop: '1px solid var(--border)' }}>
            <div className="exp-bulk-bar">
              <button type="button" className="btn btn--ghost btn--sm" onClick={downloadTemplate}>
                <Download size={14} /> Template
              </button>
              <button
                type="button"
                className="btn btn--ghost btn--sm"
                disabled={bulkBusy}
                onClick={() => bulkRef.current?.click()}
              >
                {bulkBusy ? <Spinner size={14} /> : <Upload size={14} />}
                Bulk Excel
              </button>
              <input
                ref={bulkRef}
                type="file"
                accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                hidden
                onChange={e => onBulkFile(e.target.files?.[0] ?? null)}
              />
              <span className="exp-bulk-bar__hint">
                <FileSpreadsheet size={12} /> Upload emp spends from Excel
              </span>
            </div>

            {lines.map(l => (
              <div key={l.id} className="exp-entry">
                <div>
                  <div style={{ fontWeight: 800, display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                    {formatCurrency(Number(l.amount))} · {l.category}
                    {l.payment_method && <span className="badge badge--muted">{methodLabel(l.payment_method)}</span>}
                  </div>
                  <div style={{ fontSize: 13 }}>{l.description}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                    {formatDateLong(l.spend_date)}
                    {l.spend_location ? ` · ${l.spend_location}` : ''}
                  </div>
                  {l.notes && <div style={{ fontSize: 12 }}>{l.notes}</div>}
                  {l.proof_url && (
                    <a href={l.proof_url} target="_blank" rel="noreferrer" className="exp-proof-link">
                      View slip / screenshot{l.proof_name ? ` · ${l.proof_name}` : ''}
                    </a>
                  )}
                </div>
                <button
                  type="button"
                  className="btn btn--danger btn--sm"
                  disabled={delLineMut.isPending}
                  onClick={(e) => { e.preventDefault(); e.stopPropagation(); delLine(l.id) }}
                  aria-label="Delete expense"
                  title="Delete"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
            {lines.length === 0 && <div className="empty" style={{ padding: 8 }}>No daily spends yet</div>}

            <form onSubmit={(e: FormEvent) => { e.preventDefault(); addLine.mutate() }} className="exp-entry-form">
              <div className="modal-sheet__grid">
                <div className="field"><label>Amount</label>
                  <input required type="number" min={1} value={lineForm.amount}
                    onChange={e => setLineForm(f => ({ ...f, amount: e.target.value }))} /></div>
                <div className="field"><label>Category</label>
                  <select value={lineForm.category} onChange={e => setLineForm(f => ({ ...f, category: e.target.value }))}>
                    {['travel', 'food', 'lodging', 'material', 'labour', 'misc'].map(c => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="modal-sheet__grid">
                <DateField label="Spend date" value={lineForm.spend_date}
                  onChange={iso => setLineForm(f => ({ ...f, spend_date: iso || todayISO() }))} required />
                <div className="field"><label>Paid via</label>
                  <select value={lineForm.payment_method}
                    onChange={e => setLineForm(f => ({ ...f, payment_method: e.target.value }))}>
                    <option value="cash">Cash</option>
                    <option value="upi">UPI</option>
                    <option value="online">Online</option>
                    <option value="other">Other</option>
                  </select>
                </div>
              </div>
              <div className="field"><label>Where spent</label>
                <input value={lineForm.spend_location}
                  onChange={e => setLineForm(f => ({ ...f, spend_location: e.target.value }))}
                  placeholder="City / vendor / site" /></div>
              <div className="field"><label>Description</label>
                <input required value={lineForm.description}
                  onChange={e => setLineForm(f => ({ ...f, description: e.target.value }))}
                  placeholder="Auto fare / hotel / food…" /></div>
              <ProofUpload
                uploadPath={`/api/admin/expenses/${id}/proofs?kind=line`}
                token={adminToken}
                value={lineProof}
                onChange={setLineProof}
                label="Slip / bill / screenshot"
                hint="Optional — emp can also attach from their app"
              />
              <button type="submit" className="btn btn--primary btn--sm" disabled={addLine.isPending}>
                {addLine.isPending ? <Spinner size={14} /> : <Plus size={14} />} Add expense
              </button>
            </form>
          </div>
          )}
        </section>
      </div>
    </PageStack>
  )
}
