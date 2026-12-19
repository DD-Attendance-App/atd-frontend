import { useMemo, useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowRight, MapPin, Plus, Search, Wallet, X } from 'lucide-react'
import { useAuth } from '../../auth/AuthContext'
import { DateField } from '../../components/DateField'
import { ModalPortal } from '../../components/ModalPortal'
import { useModalNativeBack } from '../../hooks/useModalNativeBack'
import { requestModalClose } from '../../lib/guarded-close'
import { Alert, LoadingState, PageHeader, PageStack, PageSticky, Spinner } from '../../components/ui'
import { apiGet, apiPost, apiUpload } from '../../lib/api'
import { formatCurrency, formatDateLong, todayISO } from '../../lib/format'
import { invalidateAfterExpense } from '../../lib/invalidate'
import { useWarehouse } from '../../lib/warehouse'
import type { Employee } from '../../types'
import { tenantQueryKey } from '../../lib/tenant-query'
import { NativePageSwitch } from '../../mobile/integration/NativePageSwitch'
import { ExpensesMobileContent } from '../../mobile/app/admin/ExpensesMobileContent'

type Trip = {
  id: string
  title: string
  category: string
  location?: string | null
  start_date: string
  end_date?: string | null
  status: string
  employees?: { name: string; emp_code: string } | { name: string; emp_code: string }[]
  totals: { given: number; spent: number; balance: number }
}

function empOf(t: Trip) {
  const e = t.employees
  if (!e) return { name: '—', code: '' }
  const one = Array.isArray(e) ? e[0] : e
  return { name: one?.name ?? '—', code: one?.emp_code ?? '' }
}

function statusBadge(status: string) {
  if (status === 'open') return 'badge--warn'
  if (status === 'settled') return 'badge--ok'
  return 'badge--muted'
}

export function ExpensesPage() {
  return <NativePageSwitch mobile={ExpensesMobileContent} desktop={ExpensesPageDesktop} />
}

function ExpensesPageDesktop() {
  const { adminToken, admin } = useAuth()
  const { activeWarehouseId, warehouseLabel } = useWarehouse()
  const qc = useQueryClient()
  const navigate = useNavigate()
  const [sp, setSp] = useSearchParams()
  const empFilter = sp.get('employee_id') ?? ''
  const statusFilter = sp.get('status') ?? ''
  const [search, setSearch] = useState('')
  const [creating, setCreating] = useState(false)
  const [msg, setMsg] = useState('')
  const [form, setForm] = useState({
    employee_id: empFilter,
    category: 'qc',
    title: '',
    location: '',
    start_date: todayISO(),
    end_date: '',
    notes: '',
    fund_amount: '',
    given_by: admin?.email ?? 'Admin',
    payment_method: 'cash' as 'cash' | 'upi' | 'online',
  })
  const [fundProofFile, setFundProofFile] = useState<File | null>(null)

  function closeCreate() {
    setCreating(false)
    setFundProofFile(null)
  }

  const createDirty = creating && (
    form.title.trim() !== ''
    || form.location.trim() !== ''
    || form.notes.trim() !== ''
    || form.fund_amount.trim() !== ''
    || fundProofFile != null
  )
  useModalNativeBack(creating, closeCreate, { dirty: createDirty })

  const query = useMemo(() => {
    const p = new URLSearchParams()
    if (empFilter) p.set('employee_id', empFilter)
    if (statusFilter) p.set('status', statusFilter)
    if (activeWarehouseId) p.set('warehouse_id', activeWarehouseId)
    const s = p.toString()
    return s ? `?${s}` : ''
  }, [empFilter, statusFilter, activeWarehouseId])

  const { data, isLoading, error } = useQuery({
    queryKey: tenantQueryKey(admin?.company_id, 'expenses', query),
    queryFn: () => apiGet<{ trips: Trip[] }>(`/api/admin/expenses${query}`, adminToken!),
    enabled: !!adminToken,
  })

  const empsQ = useQuery({
    queryKey: tenantQueryKey(admin?.company_id, 'employees', activeWarehouseId),
    queryFn: () => apiGet<{ employees: Employee[] }>(
      `/api/admin/employees${activeWarehouseId ? `?warehouse_id=${activeWarehouseId}` : ''}`,
      adminToken!,
    ),
    enabled: !!adminToken,
  })

  const createMut = useMutation({
    mutationFn: async () => {
      const needsProof = form.payment_method === 'upi' || form.payment_method === 'online'
      if (form.fund_amount && Number(form.fund_amount) > 0 && needsProof && !fundProofFile) {
        throw new Error('UPI / Online given requires a payment screenshot')
      }

      const trip = await apiPost<{ trip: { id: string } }>('/api/admin/expenses', {
        employee_id: form.employee_id,
        category: form.category,
        title: form.title.trim(),
        location: form.location || null,
        start_date: form.start_date,
        end_date: form.end_date || null,
        notes: form.notes || null,
        created_by_name: form.given_by,
      }, adminToken!)

      if (form.fund_amount && Number(form.fund_amount) > 0) {
        let proof: { url: string; name: string } | null = null
        if (fundProofFile) {
          const fd = new FormData()
          fd.append('file', fundProofFile)
          proof = await apiUpload(`/api/admin/expenses/${trip.trip.id}/proofs?kind=fund`, fd, adminToken!)
        }
        await apiPost(`/api/admin/expenses/${trip.trip.id}/funds`, {
          amount: Number(form.fund_amount),
          given_by: form.given_by.trim() || 'Admin',
          given_date: form.start_date,
          payment_method: form.payment_method,
          proof_url: proof?.url ?? null,
          proof_name: proof?.name ?? null,
        }, adminToken!)
      }
      return trip
    },
    onSuccess: (res) => {
      void invalidateAfterExpense(qc, res.trip.id)
      setCreating(false)
      setFundProofFile(null)
      setMsg('Trip created')
      setForm(f => ({
        ...f,
        title: '',
        location: '',
        notes: '',
        fund_amount: '',
        employee_id: empFilter,
        start_date: todayISO(),
        end_date: '',
        category: 'qc',
        payment_method: 'cash',
      }))
      navigate(`/admin/expenses/${res.trip.id}`)
    },
    onError: (e: Error) => setMsg(e.message),
  })

  const trips = data?.trips ?? []

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return trips
    return trips.filter(t => {
      const emp = empOf(t)
      return (
        t.title.toLowerCase().includes(q)
        || t.category.toLowerCase().includes(q)
        || (t.location ?? '').toLowerCase().includes(q)
        || emp.name.toLowerCase().includes(q)
        || emp.code.toLowerCase().includes(q)
      )
    })
  }, [trips, search])

  const kpis = useMemo(() => {
    const open = trips.filter(t => t.status === 'open').length
    const given = trips.reduce((s, t) => s + (t.totals?.given ?? 0), 0)
    const spent = trips.reduce((s, t) => s + (t.totals?.spent ?? 0), 0)
    const balance = given - spent
    return { open, given, spent, balance, total: trips.length }
  }, [trips])

  function setStatus(s: string) {
    const next = new URLSearchParams(sp)
    if (s) next.set('status', s)
    else next.delete('status')
    setSp(next)
  }

  function openCreate() {
    setForm(f => ({
      ...f,
      employee_id: empFilter || f.employee_id,
      given_by: admin?.email || f.given_by || 'Admin',
    }))
    setCreating(true)
  }

  return (
    <PageStack className="exp-page">
      <PageSticky>
        <PageHeader
          title="Expenses"
          subtitle={<>{warehouseLabel} · QC · loading · field trips</>}
          actions={
            <button type="button" className="btn btn--primary" onClick={openCreate}>
              <Plus size={16} /> New trip
            </button>
          }
        />
      </PageSticky>

      {msg && <Alert variant={/fail|error/i.test(msg) ? 'danger' : 'ok'}>{msg}</Alert>}
      {error && <Alert variant="danger">{(error as Error).message}</Alert>}

      <div className="org-kpis exp-kpis">
        <div className="kpi-card">
          <div className="kpi-card__value">{kpis.open}</div>
          <div className="kpi-card__label">Open trips</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-card__value">{formatCurrency(kpis.given)}</div>
          <div className="kpi-card__label">Cash given</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-card__value">{formatCurrency(kpis.spent)}</div>
          <div className="kpi-card__label">Spent</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-card__value" style={{
            color: kpis.balance < 0 ? 'var(--tint-danger-fg)' : 'var(--green-primary)',
          }}>
            {formatCurrency(kpis.balance)}
          </div>
          <div className="kpi-card__label">Balance</div>
        </div>
      </div>

      <div className="exp-toolbar">
        <div className="exp-search">
          <Search size={16} className="exp-search__icon" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search title, employee, location…"
            aria-label="Search trips"
          />
        </div>
        <select
          className="exp-toolbar__select"
          value={empFilter}
          onChange={e => {
            const next = new URLSearchParams(sp)
            if (e.target.value) next.set('employee_id', e.target.value)
            else next.delete('employee_id')
            setSp(next)
            setForm(f => ({ ...f, employee_id: e.target.value }))
          }}
        >
          <option value="">All employees</option>
          {(empsQ.data?.employees ?? []).filter(e => e.is_active).map(e => (
            <option key={e.id} value={e.id}>{e.emp_code} — {e.name}</option>
          ))}
        </select>
        <div className="exp-status-pills" role="tablist" aria-label="Status filter">
          {(['', 'open', 'settled', 'cancelled'] as const).map(s => (
            <button
              key={s || 'all'}
              type="button"
              role="tab"
              aria-selected={(statusFilter || '') === s}
              className={`exp-status-pills__btn${(statusFilter || '') === s ? ' is-active' : ''}`}
              onClick={() => setStatus(s)}
            >
              {s || 'All'}
            </button>
          ))}
        </div>
      </div>

      {isLoading && <LoadingState label="Loading expenses…" rows={4} />}

      {!isLoading && filtered.length === 0 && (
        <div className="panel empty org-empty">
          <Wallet size={28} style={{ marginBottom: 8, opacity: 0.45 }} />
          <div style={{ fontWeight: 800 }}>
            {trips.length === 0 ? 'No expense trips yet' : 'No matches'}
          </div>
          <div>
            {trips.length === 0
              ? 'Create a trip when an employee goes out for QC / loading.'
              : 'Try a different search or filter.'}
          </div>
          {trips.length === 0 && (
            <button type="button" className="btn btn--primary btn--sm" style={{ marginTop: 12 }} onClick={openCreate}>
              <Plus size={14} /> New trip
            </button>
          )}
        </div>
      )}

      <div className="exp-list">
        {filtered.map(t => {
          const emp = empOf(t)
          return (
            <Link key={t.id} to={`/admin/expenses/${t.id}`} className="exp-card">
              <div className="exp-card__top">
                <div className="exp-card__title-row">
                  <span className="exp-card__cat">{t.category}</span>
                  <h2 className="exp-card__title">{t.title}</h2>
                </div>
                <span className={`badge ${statusBadge(t.status)}`}>{t.status}</span>
              </div>
              <div className="exp-card__meta">
                <span>{emp.code ? `${emp.code} · ${emp.name}` : emp.name}</span>
                {t.location && (
                  <span className="exp-card__loc">
                    <MapPin size={12} /> {t.location}
                  </span>
                )}
                <span>
                  {formatDateLong(t.start_date)}
                  {t.end_date ? ` → ${formatDateLong(t.end_date)}` : ''}
                </span>
              </div>
              <div className="exp-card__foot">
                <div className="exp-card__totals">
                  <div>
                    <span className="exp-card__tot-label">Given</span>
                    <span className="exp-card__tot-val">{formatCurrency(t.totals.given)}</span>
                  </div>
                  <div>
                    <span className="exp-card__tot-label">Spent</span>
                    <span className="exp-card__tot-val">{formatCurrency(t.totals.spent)}</span>
                  </div>
                  <div>
                    <span className="exp-card__tot-label">Balance</span>
                    <span className="exp-card__tot-val" style={{
                      color: t.totals.balance < 0 ? 'var(--tint-danger-fg)' : 'var(--green-primary)',
                    }}>
                      {formatCurrency(t.totals.balance)}
                    </span>
                  </div>
                </div>
                <span className="exp-card__open">
                  Open <ArrowRight size={14} />
                </span>
              </div>
            </Link>
          )
        })}
      </div>

      {creating && (
        <ModalPortal>
        <div className="modal-sheet" role="dialog" aria-modal="true" aria-label="New expense trip">
          <button type="button" className="modal-sheet__backdrop" aria-label="Close" onClick={() => requestModalClose(closeCreate, createDirty)} />
          <form
            className="modal-sheet__panel modal-sheet__panel--wide"
            onSubmit={(e: FormEvent) => { e.preventDefault(); createMut.mutate() }}
          >
            <div className="modal-sheet__head">
              <div>
                <div className="modal-sheet__title">New expense trip</div>
                <div className="modal-sheet__sub">Cash given + daily spends tracked per trip</div>
              </div>
              <button type="button" className="btn btn--ghost btn--sm" onClick={() => setCreating(false)} aria-label="Close">
                <X size={16} />
              </button>
            </div>
            <div className="modal-sheet__body">
              <div className="field">
                <label>Employee</label>
                <select required value={form.employee_id} onChange={e => setForm(f => ({ ...f, employee_id: e.target.value }))}>
                  <option value="">Select…</option>
                  {(empsQ.data?.employees ?? []).filter(e => e.is_active).map(e => (
                    <option key={e.id} value={e.id}>{e.emp_code} — {e.name}</option>
                  ))}
                </select>
              </div>
              <div className="modal-sheet__grid">
                <div className="field">
                  <label>Category</label>
                  <select value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))}>
                    <option value="qc">QC</option>
                    <option value="loading">Loading</option>
                    <option value="trip">Trip</option>
                    <option value="other">Other</option>
                  </select>
                </div>
                <div className="field">
                  <label>Location</label>
                  <input value={form.location} onChange={e => setForm(f => ({ ...f, location: e.target.value }))} placeholder="City / site" />
                </div>
              </div>
              <div className="field">
                <label>Title</label>
                <input required value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
                  placeholder="QC visit — Vendor X" />
              </div>
              <div className="modal-sheet__grid">
                <DateField label="Start" value={form.start_date} onChange={iso => setForm(f => ({ ...f, start_date: iso || todayISO() }))} required />
                <DateField label="End (optional)" value={form.end_date} onChange={iso => setForm(f => ({ ...f, end_date: iso }))} />
              </div>
              <div className="field">
                <label>Given method (admin)</label>
                <div className="pay-method">
                  {(['cash', 'upi', 'online'] as const).map(m => (
                    <button
                      key={m}
                      type="button"
                      className={`pay-method__btn${form.payment_method === m ? ' is-active' : ''}`}
                      onClick={() => setForm(f => ({ ...f, payment_method: m }))}
                    >
                      {m === 'cash' ? 'Cash' : m === 'upi' ? 'UPI' : 'Online'}
                    </button>
                  ))}
                </div>
              </div>
              <div className="modal-sheet__grid">
                <div className="field">
                  <label>Amount given now (₹)</label>
                  <input type="number" min={0} value={form.fund_amount}
                    onChange={e => setForm(f => ({ ...f, fund_amount: e.target.value }))} placeholder="0" />
                </div>
                <div className="field">
                  <label>Given by</label>
                  <input required value={form.given_by} onChange={e => setForm(f => ({ ...f, given_by: e.target.value }))} />
                </div>
              </div>
              {(form.payment_method !== 'cash' || fundProofFile) && Number(form.fund_amount) > 0 && (
                <div className="field">
                  <label>
                    Payment screenshot
                    {form.payment_method !== 'cash' ? ' *' : ' (optional)'}
                  </label>
                  <input
                    type="file"
                    accept="image/*,application/pdf"
                    onChange={e => setFundProofFile(e.target.files?.[0] ?? null)}
                  />
                </div>
              )}
              <div className="field">
                <label>Notes</label>
                <input value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} placeholder="Optional" />
              </div>
            </div>
            <div className="modal-sheet__foot">
              <button type="button" className="btn btn--ghost" onClick={() => setCreating(false)}>Cancel</button>
              <button type="submit" className={`btn btn--primary${createMut.isPending ? ' is-loading' : ''}`} disabled={createMut.isPending}>
                {createMut.isPending && <Spinner size={14} />}
                Create trip
              </button>
            </div>
          </form>
        </div>
        </ModalPortal>
      )}
    </PageStack>
  )
}
