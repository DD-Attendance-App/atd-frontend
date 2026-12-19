import { useState, type FormEvent } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, IndianRupee, Wallet } from 'lucide-react'
import { useAuth } from '../../auth/AuthContext'
import { LoadingState, PageStack, Spinner } from '../../components/ui'
import { apiGet, apiPut } from '../../lib/api'
import { formatCurrency, formatDateLong } from '../../lib/format'
import { tenantQueryKey } from '../../lib/tenant-query'
import { NativePageSwitch } from '../../mobile/integration/NativePageSwitch'
import { EmployeeDetailMobileContent } from '../../mobile/app/admin/EmployeeDetailMobileContent'

type History = {
  year: number
  employee: {
    id: string
    emp_code: string
    name: string
    phone?: string | null
    monthly_salary: number
    joining_date: string
    is_active: boolean
    warehouse?: { id: string; code: string; name: string } | null
  }
  bank: {
    account_name?: string | null
    bank_name?: string | null
    account_number?: string | null
    ifsc?: string | null
    upi_id?: string | null
    notes?: string | null
  } | null
  joining: { joining_date: string; tenureDays: number | null }
  leavePeriods: Array<{ key: string; label: string; from: string; to: string; leaveDays: number }>
  statusCounts: Record<string, number>
  advances: Array<{ id: string; amount: number; date: string; description?: string | null }>
  salaries: Array<{ month: number; year: number; payable_amount: number; paid_amount: number; present_days: number; absent_days: number }>
  requests: Array<{ id: string; request_type: string; date_from: string; status: string; reason?: string }>
  periodBonuses: Array<{
    id: string
    leave_days: number
    eligible: boolean
    bonus_amount: number
    notes?: string | null
    leave_bonus_rules?: { label: string; max_leave_days: number } | { label: string; max_leave_days: number }[]
  }>
}

type BankForm = {
  account_name: string
  bank_name: string
  account_number: string
  ifsc: string
  upi_id: string
  notes: string
}

function ruleLabel(b: History['periodBonuses'][0]) {
  const r = b.leave_bonus_rules
  if (!r) return 'Bonus rule'
  return Array.isArray(r) ? r[0]?.label : r.label
}

export function EmployeeDetailPage() {
  return <NativePageSwitch mobile={EmployeeDetailMobileContent} desktop={EmployeeDetailPageDesktop} />
}

function EmployeeDetailPageDesktop() {
  const { id } = useParams<{ id: string }>()
  const [sp, setSp] = useSearchParams()
  const year = Number(sp.get('year')) || new Date().getFullYear()
  const { admin, adminToken } = useAuth()
  const qc = useQueryClient()
  const [tab, setTab] = useState<'overview' | 'bank' | 'bonus'>('overview')
  const [msg, setMsg] = useState('')

  const { data, isLoading, error } = useQuery({
    queryKey: tenantQueryKey(admin?.company_id, 'emp-history', id, year),
    queryFn: () => apiGet<History>(`/api/admin/employees/${id}/history?year=${year}`, adminToken!),
    enabled: !!adminToken && !!id,
  })

  const [bankForm, setBankForm] = useState<BankForm | null>(null)
  const bank = bankForm ?? {
    account_name: data?.bank?.account_name ?? '',
    bank_name: data?.bank?.bank_name ?? '',
    account_number: data?.bank?.account_number ?? '',
    ifsc: data?.bank?.ifsc ?? '',
    upi_id: data?.bank?.upi_id ?? '',
    notes: data?.bank?.notes ?? '',
  }

  const saveBank = useMutation({
    mutationFn: () => apiPut(`/api/admin/employees/${id}/bank`, bank, adminToken!),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: tenantQueryKey(admin?.company_id, 'emp-history', id) })
      setBankForm(null)
      setMsg('Bank details saved')
    },
    onError: (e: Error) => setMsg(e.message),
  })

  if (isLoading) return <LoadingState label="Loading track record…" rows={6} />
  if (error) return <div className="alert alert--danger">{(error as Error).message}</div>
  if (!data) return null

  const emp = data.employee
  const yearLeave = data.leavePeriods.find(p => p.key === 'year')?.leaveDays ?? 0

  return (
    <PageStack>
      <div className="page-head">
        <div>
          <Link to="/admin/employees" style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-muted)', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            <ArrowLeft size={14} /> Employees
          </Link>
          <h1 style={{ marginTop: 4 }}>{emp.name}</h1>
          <p>
            {emp.warehouse?.name ? `${emp.warehouse.name} · ` : ''}
            {emp.emp_code}
            {emp.phone ? ` · ${emp.phone}` : ''}
            {' · '}Joined {formatDateLong(data.joining.joining_date)}
            {data.joining.tenureDays != null ? ` · ${Math.floor(data.joining.tenureDays / 30)} mo` : ''}
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <select
            value={year}
            onChange={e => {
              const next = new URLSearchParams(sp)
              next.set('year', e.target.value)
              setSp(next)
            }}
            style={{ height: 36 }}
          >
            {[year, year - 1, year - 2].map(y => (
              <option key={y} value={y}>{y}</option>
            ))}
          </select>
          <Link to={`/admin/salary/${emp.id}?month=${new Date().getMonth() + 1}&year=${year}`} className="btn btn--ghost btn--sm">
            <IndianRupee size={14} /> Salary
          </Link>
          <Link to={`/admin/expenses?employee_id=${emp.id}`} className="btn btn--ghost btn--sm">
            <Wallet size={14} /> Expenses
          </Link>
        </div>
      </div>

      {msg && <div className={`alert ${/fail|error/i.test(msg) ? 'alert--danger' : 'alert--ok'}`}>{msg}</div>}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 10 }}>
        <div className="panel" style={{ padding: 14 }}>
          <div style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 700 }}>YEAR LEAVES</div>
          <div style={{ fontSize: '1.4rem', fontWeight: 800 }}>{yearLeave}</div>
        </div>
        <div className="panel" style={{ padding: 14 }}>
          <div style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 700 }}>SALARY</div>
          <div style={{ fontSize: '1.1rem', fontWeight: 800, color: 'var(--green-primary)' }}>{formatCurrency(emp.monthly_salary)}</div>
        </div>
        <div className="panel" style={{ padding: 14 }}>
          <div style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 700 }}>STATUS</div>
          <div style={{ fontWeight: 800 }}>{emp.is_active ? 'Active' : 'Inactive'}</div>
        </div>
      </div>

      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        {([
          ['overview', 'Track record'],
          ['bank', 'Bank details'],
          ['bonus', 'Yearly leave bonus'],
        ] as const).map(([k, label]) => (
          <button key={k} type="button" className={`btn btn--sm ${tab === k ? 'btn--primary' : 'btn--ghost'}`}
            onClick={() => setTab(k)}>{label}</button>
        ))}
      </div>

      {tab === 'overview' && (
        <>
          <div className="panel">
            <div className="panel__head">Leave record · {year}</div>
            <div className="panel__body" style={{ overflow: 'auto' }}>
              <table className="data-table">
                <thead>
                  <tr><th>Period</th><th>From</th><th>To</th><th>Leaves</th></tr>
                </thead>
                <tbody>
                  {data.leavePeriods.map(p => (
                    <tr key={p.key}>
                      <td style={{ fontWeight: 700 }}>{p.label}</td>
                      <td>{formatDateLong(p.from)}</td>
                      <td>{formatDateLong(p.to)}</td>
                      <td style={{ fontWeight: 800 }}>{p.leaveDays}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="panel">
            <div className="panel__head">Attendance mix · {year}</div>
            <div className="panel__body" style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {Object.entries(data.statusCounts).length === 0 && (
                <div className="empty" style={{ padding: 8 }}>No marks this year</div>
              )}
              {Object.entries(data.statusCounts).map(([code, n]) => (
                <span key={code} className="badge badge--muted" style={{ fontWeight: 800 }}>{code}: {n}</span>
              ))}
            </div>
          </div>

          <div style={{ display: 'grid', gap: 12, gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))' }}>
            <div className="panel">
              <div className="panel__head">Salary snapshots · {year}</div>
              <div className="panel__body" style={{ display: 'grid', gap: 8 }}>
                {data.salaries.length === 0 && <div className="empty" style={{ padding: 8 }}>No saved months</div>}
                {data.salaries.map(s => (
                  <div key={`${s.year}-${s.month}`} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                    <span style={{ fontWeight: 700 }}>M{s.month}</span>
                    <span>P {s.present_days} · A {s.absent_days}</span>
                    <span style={{ fontWeight: 800 }}>{formatCurrency(Number(s.payable_amount))}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="panel">
              <div className="panel__head">Recent advances</div>
              <div className="panel__body" style={{ display: 'grid', gap: 8 }}>
                {data.advances.length === 0 && <div className="empty" style={{ padding: 8 }}>None</div>}
                {data.advances.map(a => (
                  <div key={a.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                    <div>
                      <div style={{ fontWeight: 700 }}>{a.description || 'Advance'}</div>
                      <div style={{ color: 'var(--text-muted)', fontSize: 11 }}>{formatDateLong(a.date)}</div>
                    </div>
                    <div style={{ fontWeight: 800 }}>{formatCurrency(Number(a.amount))}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="panel">
            <div className="panel__head">Requests</div>
            <div className="panel__body" style={{ display: 'grid', gap: 8 }}>
              {data.requests.length === 0 && <div className="empty" style={{ padding: 8 }}>No requests</div>}
              {data.requests.map(r => (
                <div key={r.id} style={{ display: 'flex', justifyContent: 'space-between', gap: 8, fontSize: 13 }}>
                  <div>
                    <div style={{ fontWeight: 700 }}>{r.request_type} · {formatDateLong(r.date_from)}</div>
                    {r.reason && <div style={{ color: 'var(--text-muted)', fontSize: 12 }}>{r.reason}</div>}
                  </div>
                  <span className={`badge ${r.status === 'approved' ? 'badge--ok' : r.status === 'rejected' ? 'badge--danger' : 'badge--warn'}`}>
                    {r.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      {tab === 'bank' && (
        <form className="panel" onSubmit={(e: FormEvent) => { e.preventDefault(); saveBank.mutate() }}>
          <div className="panel__head">Bank / payout details</div>
          <div className="panel__body" style={{ display: 'grid', gap: 10 }}>
            {([
              ['account_name', 'Account name'],
              ['bank_name', 'Bank name'],
              ['account_number', 'Account number'],
              ['ifsc', 'IFSC'],
              ['upi_id', 'UPI ID'],
              ['notes', 'Notes'],
            ] as const).map(([key, label]) => (
              <div className="field" key={key}>
                <label>{label}</label>
                <input
                  value={bank[key]}
                  onChange={e => setBankForm({ ...bank, [key]: e.target.value })}
                />
              </div>
            ))}
            <button type="submit" className={`btn btn--primary${saveBank.isPending ? ' is-loading' : ''}`} disabled={saveBank.isPending}>
              {saveBank.isPending && <Spinner size={14} />}
              Save bank details
            </button>
          </div>
        </form>
      )}

      {tab === 'bonus' && (
        <div className="panel">
          <div className="panel__head">Yearly leave bonus (not monthly salary)</div>
          <div className="panel__body" style={{ display: 'grid', gap: 10 }}>
            <p style={{ margin: 0, fontSize: 13, color: 'var(--text-muted)' }}>
              Paid once per year/period if leaves ≤ threshold. Rules & compute: <Link to="/admin/settings">Settings → Leave bonus</Link>
            </p>
            {data.periodBonuses.length === 0 && (
              <div className="empty" style={{ padding: 12 }}>No computed bonuses yet — run Compute on a rule in Settings.</div>
            )}
            {data.periodBonuses.map(b => (
              <div key={b.id} style={{ display: 'flex', justifyContent: 'space-between', gap: 10, padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
                <div>
                  <div style={{ fontWeight: 800 }}>{ruleLabel(b)}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                    Leaves: {b.leave_days} · {b.notes}
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <span className={`badge ${b.eligible ? 'badge--ok' : 'badge--danger'}`}>
                    {b.eligible ? 'Eligible' : 'Not eligible'}
                  </span>
                  <div style={{ fontWeight: 800, marginTop: 4 }}>{formatCurrency(Number(b.bonus_amount))}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </PageStack>
  )
}
