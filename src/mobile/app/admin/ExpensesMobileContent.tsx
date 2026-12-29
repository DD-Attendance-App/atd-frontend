import { useEffect, useState, type FormEvent } from 'react'
import { androidUi } from '../../../lib/android-ui'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Plus, Search } from 'lucide-react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { formatCurrency, formatDateLong, todayISO } from '../../../lib/format'
import { tripEmployee, useAdminExpensesList } from '../../../pages/admin/expenses/useAdminExpensesList'
import { useMobileChrome } from '../../integration/MobileChromeContext'
import { M3Block, M3List, M3Muted, M3Row } from '../../components/ui-helpers'
import { MobileErrorBlock, MobileListSkeleton } from '../shared/mobile-states'
import { DateField } from '../../../components/DateField'
import { ModalPortal } from '../../../components/ModalPortal'
import { useModalNativeBack } from '../../../hooks/useModalNativeBack'
import { createOrResumeExpenseTrip, listRecoverableExpenseOperations } from '../../../lib/expense-trip-workflow'
import { readTripOperation } from '../../../lib/expense-operation-store'
import { useAuth } from '../../../auth/AuthContext'
import { invalidateAfterExpense } from '../../../lib/invalidate'
import { Spinner } from '../../../components/ui'

function statusChip(status: string) {
  if (status === 'open') return 'm3-chip--warn'
  if (status === 'settled') return 'm3-chip--success'
  return 'm3-chip--muted'
}

export function ExpensesMobileContent() {
  const e = useAdminExpensesList()
  const { adminToken, admin } = useAuth()
  const qc = useQueryClient()
  const navigate = useNavigate()
  const [sp, setSp] = useSearchParams()
  const [creating, setCreating] = useState(sp.get('create') === '1')
  const [msg, setMsg] = useState('')
  const [fundProofFile, setFundProofFile] = useState<File | null>(null)
  const storedTripKey = readTripOperation(admin?.company_id)?.tripKey ?? ''
  const [recoverable, setRecoverable] = useState(() => Boolean(storedTripKey))
  const [form, setForm] = useState({
    employee_id: e.empFilter,
    category: 'qc',
    title: '',
    location: '',
    start_date: todayISO(),
    end_date: '',
    notes: '',
    fund_amount: '',
    given_by: e.adminEmail ?? 'Admin',
    payment_method: 'cash' as 'cash' | 'upi' | 'online',
  })

  useMobileChrome({ title: 'Expenses', subtitle: e.warehouseLabel })
  useModalNativeBack(creating, () => setCreating(false), { dirty: creating && !!form.title.trim() })

  useEffect(() => {
    if (sp.get('create') === '1') setCreating(true)
  }, [sp])

  useEffect(() => {
    if (!adminToken) return
    const storedTrip = readTripOperation(admin?.company_id)
    if (storedTrip) {
      setMsg(storedTrip.step === 'failed'
        ? `Trip workflow failed: ${storedTrip.lastError ?? 'retry continues the same trip'}`
        : 'An incomplete trip is pending. Resume continues the same trip.')
      return
    }
    void listRecoverableExpenseOperations(adminToken).then(ops => {
      if (ops.length) {
        setRecoverable(true)
        setMsg('An incomplete trip can be recovered. Resume continues the same trip.')
      }
    }).catch(() => { /* recovery list is optional until the paired API is available */ })
  }, [adminToken, admin?.company_id, storedTripKey])

  const createMut = useMutation({
    mutationFn: async () => createOrResumeExpenseTrip({
      form,
      fundProofFile,
      adminToken: adminToken!,
      companyId: admin?.company_id,
      resume: recoverable,
      onProgress: progress => setMsg(progress.message),
    }),
    onSuccess: (res) => {
      void invalidateAfterExpense(qc, res.trip.id)
      setCreating(false)
      setFundProofFile(null)
      setRecoverable(false)
      if (sp.get('create') === '1') {
        const next = new URLSearchParams(sp)
        next.delete('create')
        setSp(next, { replace: true })
      }
      navigate(`/admin/expenses/${res.trip.id}`)
    },
    onError: (err: Error) => setMsg(err.message),
  })

  if (e.isLoading) return <MobileListSkeleton />
  if (e.error && (!androidUi() || !e.data)) return <MobileErrorBlock message={(e.error as Error).message} onRetry={() => void e.refetch()} />

  return (
    <>
      {e.error && <MobileErrorBlock message="Could not refresh expenses." onRetry={() => void e.refetch()} />}
      {msg && <p className="m3-field-hint m3-field-hint--error" style={{ marginBottom: 8 }}>{msg}</p>}
      {recoverable && (
        <button type="button" className="m3-btn m3-btn--primary" style={{ width: '100%', marginBottom: 8 }} onClick={() => setCreating(true)}>
          Resume incomplete trip
        </button>
      )}
      <M3Row gap={8} style={{ marginBottom: 12 }}>
        <button type="button" className="m3-btn m3-btn--primary" style={{ flex: 1 }} onClick={() => setCreating(true)}>
          <Plus size={18} /> New trip
        </button>
      </M3Row>
      <div className="m3-input-row" style={{ marginBottom: 12 }}>
        <Search size={18} color="var(--m3-text-muted)" />
        <input type="search" placeholder="Search trips" value={e.search} onChange={ev => e.setSearch(ev.target.value)} aria-label="Search expenses" />
      </div>
      <M3List>
        {e.trips.map(t => {
          const emp = tripEmployee(t)
          return (
            <Link key={t.id} to={`/admin/expenses/${t.id}`} className="m3-list-row m3-list-row--tap" style={{ flexDirection: 'column', alignItems: 'stretch', textDecoration: 'none', color: 'inherit' }}>
              <M3Row justify="space-between" gap={8}>
                <M3Block style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{t.title}</div>
                  <M3Muted>{emp.name} · {formatDateLong(t.start_date)}</M3Muted>
                </M3Block>
                <span className={`m3-chip ${statusChip(t.status)}`}>{t.status}</span>
              </M3Row>
              <M3Row justify="space-between" style={{ marginTop: 8, fontSize: 'var(--m3-caption)' }}>
                <span>Balance <strong>{formatCurrency(t.totals.balance)}</strong></span>
                <span>Spent {formatCurrency(t.totals.spent)}</span>
              </M3Row>
            </Link>
          )
        })}
      </M3List>
      {creating && (
        <ModalPortal>
          <div className="modal-sheet" role="dialog" aria-modal="true" aria-label="New expense trip">
            <button type="button" className="modal-sheet__backdrop" aria-label="Close" onClick={() => setCreating(false)} />
            <form className="modal-sheet__panel" onSubmit={(ev: FormEvent) => { ev.preventDefault(); createMut.mutate() }}>
              <div className="modal-sheet__head">
                <div className="modal-sheet__title">New expense trip</div>
              </div>
              <div className="modal-sheet__body">
                <div className="field">
                  <label>Employee</label>
                  <select required value={form.employee_id} onChange={ev => setForm(f => ({ ...f, employee_id: ev.target.value }))}>
                    <option value="">Select…</option>
                    {e.employees.filter(emp => emp.is_active).map(emp => (
                      <option key={emp.id} value={emp.id}>{emp.emp_code} — {emp.name}</option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label>Title</label>
                  <input required value={form.title} onChange={ev => setForm(f => ({ ...f, title: ev.target.value }))} placeholder="QC visit — Vendor X" />
                </div>
                <div className="field">
                  <label>Category</label>
                  <select value={form.category} onChange={ev => setForm(f => ({ ...f, category: ev.target.value }))}>
                    <option value="qc">QC</option>
                    <option value="loading">Loading</option>
                    <option value="trip">Trip</option>
                    <option value="other">Other</option>
                  </select>
                </div>
                <div className="field">
                  <label>Location</label>
                  <input value={form.location} onChange={ev => setForm(f => ({ ...f, location: ev.target.value }))} />
                </div>
                <DateField label="Start" value={form.start_date} onChange={iso => setForm(f => ({ ...f, start_date: iso || todayISO() }))} required />
                <DateField label="End (optional)" value={form.end_date} onChange={iso => setForm(f => ({ ...f, end_date: iso }))} />
                <div className="field">
                  <label>Given method</label>
                  <select value={form.payment_method} onChange={ev => setForm(f => ({ ...f, payment_method: ev.target.value as typeof form.payment_method }))}>
                    <option value="cash">Cash</option>
                    <option value="upi">UPI</option>
                    <option value="online">Online</option>
                  </select>
                </div>
                <div className="field">
                  <label>Amount given now (₹)</label>
                  <input type="number" min={0} value={form.fund_amount} onChange={ev => setForm(f => ({ ...f, fund_amount: ev.target.value }))} />
                </div>
                <div className="field">
                  <label>Given by</label>
                  <input required value={form.given_by} onChange={ev => setForm(f => ({ ...f, given_by: ev.target.value }))} />
                </div>
                {(form.payment_method !== 'cash' || fundProofFile) && Number(form.fund_amount) > 0 && (
                  <div className="field">
                    <label>Payment screenshot{form.payment_method !== 'cash' ? ' *' : ' (optional)'}</label>
                    <input type="file" accept="image/*,application/pdf" onChange={ev => setFundProofFile(ev.target.files?.[0] ?? null)} />
                  </div>
                )}
                <div className="field">
                  <label>Notes</label>
                  <input value={form.notes} onChange={ev => setForm(f => ({ ...f, notes: ev.target.value }))} />
                </div>
              </div>
              <div className="modal-sheet__foot">
                <button type="button" className="btn btn--ghost" onClick={() => setCreating(false)}>Cancel</button>
                <button type="submit" className="btn btn--primary" disabled={createMut.isPending}>
                  {createMut.isPending && <Spinner size={14} />} {recoverable ? 'Resume trip' : 'Create trip'}
                </button>
              </div>
            </form>
          </div>
        </ModalPortal>
      )}
    </>
  )
}
