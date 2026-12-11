import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { FileText, IndianRupee, Pencil, Plus, Users, X } from 'lucide-react'
import { useAuth } from '../../auth/AuthContext'
import { LoadingState, Spinner } from '../../components/ui'
import { apiGet, apiPatch, apiPost } from '../../lib/api'
import { DateField } from '../../components/DateField'
import { formatCurrency, todayISO } from '../../lib/format'
import { invalidateAfterEmployee } from '../../lib/invalidate'
import { useWarehouse } from '../../lib/warehouse'
import type { Employee } from '../../types'

type FormState = {
  name: string
  emp_code: string
  phone: string
  monthly_salary: string
  joining_date: string
  pin: string
  warehouse_id: string
}

export function EmployeesPage() {
  const { adminToken } = useAuth()
  const { warehouses, activeWarehouseId, warehouseLabel } = useWarehouse()
  const qc = useQueryClient()
  const [creating, setCreating] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const EMPTY: FormState = {
    name: '', emp_code: '', phone: '', monthly_salary: '', joining_date: todayISO(), pin: '',
    warehouse_id: activeWarehouseId ?? '',
  }
  const [form, setForm] = useState<FormState>(EMPTY)
  const [msg, setMsg] = useState('')

  const now = new Date()
  const month = now.getMonth() + 1
  const year = now.getFullYear()

  const { data, isLoading, error } = useQuery({
    queryKey: ['employees', activeWarehouseId],
    queryFn: () => apiGet<{ employees: Employee[] }>(
      `/api/admin/employees${activeWarehouseId ? `?warehouse_id=${activeWarehouseId}` : ''}`,
      adminToken!,
    ),
    enabled: !!adminToken,
  })

  const formOpen = creating || !!editingId

  function openCreate() {
    setEditingId(null)
    setCreating(true)
    setForm({ ...EMPTY, warehouse_id: activeWarehouseId ?? warehouses[0]?.id ?? '' })
    setMsg('')
  }

  function openEdit(emp: Employee) {
    setCreating(false)
    setEditingId(emp.id)
    setForm({
      name: emp.name,
      emp_code: emp.emp_code,
      phone: emp.phone ?? '',
      monthly_salary: String(emp.monthly_salary ?? 0),
      joining_date: emp.joining_date?.slice(0, 10) || todayISO(),
      pin: '',
      warehouse_id: emp.warehouse_id ?? emp.warehouse?.id ?? '',
    })
    setMsg('')
  }

  function closeForm() {
    setCreating(false)
    setEditingId(null)
    setForm(EMPTY)
  }

  const saveMut = useMutation({
    mutationFn: async () => {
      const payload = {
        name: form.name.trim(),
        emp_code: form.emp_code.trim(),
        phone: form.phone || null,
        monthly_salary: Number(form.monthly_salary),
        joining_date: form.joining_date,
        warehouse_id: form.warehouse_id || null,
        ...(form.pin ? { pin: form.pin } : {}),
      }
      if (editingId) {
        return apiPatch(`/api/admin/employees/${editingId}`, payload, adminToken!)
      }
      return apiPost('/api/admin/employees', {
        ...payload,
        pin: form.pin || null,
      }, adminToken!)
    },
    onSuccess: () => {
      const wasEdit = !!editingId
      void invalidateAfterEmployee(qc)
      closeForm()
      setMsg(wasEdit ? 'Employee updated' : 'Employee added')
    },
    onError: (e: Error) => setMsg(e.message),
  })

  const toggleMut = useMutation({
    mutationFn: (emp: Employee) =>
      apiPatch(`/api/admin/employees/${emp.id}`, { is_active: !emp.is_active }, adminToken!),
    onSuccess: () => {
      void invalidateAfterEmployee(qc)
    },
    onError: (e: Error) => setMsg(e.message),
  })

  const active = (data?.employees ?? []).filter(e => e.is_active).length

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--gap)' }}>
      <div className="page-head">
        <div>
          <h1>Employees</h1>
          <p>{warehouseLabel} · {data?.employees.length ?? 0} total · {active} active</p>
        </div>
        <button type="button" className="btn btn--primary" onClick={openCreate}>
          <Plus size={16} /> Add
        </button>
      </div>

      {msg && (
        <div className={`alert ${/fail|error/i.test(msg) ? 'alert--danger' : 'alert--ok'}`}>{msg}</div>
      )}
      {error && <div className="alert alert--danger">{(error as Error).message}</div>}

      {isLoading && <LoadingState label="Loading employees…" rows={5} />}

      {!isLoading && (data?.employees.length ?? 0) === 0 && (
        <div className="panel empty">
          <Users size={28} style={{ marginBottom: 8, opacity: .5 }} />
          <div style={{ fontWeight: 800, color: 'var(--text)' }}>No employees yet</div>
          <div>Add your first employee to get started</div>
        </div>
      )}

      <div className="panel desktop-only" style={{ overflow: 'auto' }}>
        <table className="data-table">
          <thead>
            <tr>
              <th>Code</th>
              <th>Name</th>
              <th>Warehouse</th>
              <th>Monthly salary</th>
              <th>PIN</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {(data?.employees ?? []).map(emp => (
              <tr key={emp.id}>
                <td style={{ fontWeight: 700 }}>{emp.emp_code}</td>
                <td style={{ fontWeight: 800 }}>{emp.name}</td>
                <td style={{ fontSize: 12, fontWeight: 700 }}>{emp.warehouse?.name ?? '—'}</td>
                <td style={{ fontWeight: 800, color: 'var(--green-primary)' }}>{formatCurrency(emp.monthly_salary)}</td>
                <td>{emp.has_pin ? 'Set' : '—'}</td>
                <td>
                  <button type="button" className={`badge ${emp.is_active ? 'badge--ok' : 'badge--danger'}`}
                    style={{ border: 'none', cursor: 'pointer' }}
                    onClick={() => toggleMut.mutate(emp)}>
                    {emp.is_active ? 'Active' : 'Inactive'}
                  </button>
                </td>
                <td>
                  <div className="settings-actions" style={{ marginLeft: 0 }}>
                    <Link
                      to={`/admin/employees/${emp.id}`}
                      className="btn btn--ghost btn--sm"
                      title="Track record · bank · leave bonus"
                      style={{ width: 32, height: 32, padding: 0 }}
                    >
                      <FileText size={14} />
                    </Link>
                    <button type="button" className="btn btn--ghost btn--sm" title="Edit salary / profile"
                      onClick={() => openEdit(emp)}>
                      <Pencil size={14} />
                    </button>
                    <Link
                      to={`/admin/salary/${emp.id}?month=${month}&year=${year}`}
                      className="btn btn--ghost btn--sm"
                      title="Salary · additional work · advances"
                      style={{ width: 32, height: 32, padding: 0 }}
                    >
                      <IndianRupee size={14} />
                    </Link>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mobile-only" style={{ display: 'grid', gap: 10 }}>
        {(data?.employees ?? []).map(emp => (
          <div key={emp.id} className="panel" style={{ padding: 14, display: 'grid', gap: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}>
              <div>
                <div style={{ fontWeight: 800 }}>{emp.name}</div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                  {emp.emp_code} · {emp.warehouse?.name ?? 'No warehouse'} · {emp.has_pin ? 'PIN set' : 'No PIN'}
                </div>
                <div style={{ fontWeight: 800, color: 'var(--green-primary)', marginTop: 4 }}>
                  {formatCurrency(emp.monthly_salary)}
                </div>
              </div>
              <button type="button" className={`badge ${emp.is_active ? 'badge--ok' : 'badge--danger'}`}
                style={{ border: 'none', cursor: 'pointer', height: 'fit-content' }}
                onClick={() => toggleMut.mutate(emp)}>
                {emp.is_active ? 'Active' : 'Inactive'}
              </button>
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <Link to={`/admin/employees/${emp.id}`} className="btn btn--ghost btn--sm">
                <FileText size={14} /> Record
              </Link>
              <button type="button" className="btn btn--ghost btn--sm" onClick={() => openEdit(emp)}>
                <Pencil size={14} /> Edit
              </button>
              <Link to={`/admin/salary/${emp.id}?month=${month}&year=${year}`} className="btn btn--primary btn--sm">
                <IndianRupee size={14} /> Pay sheet
              </Link>
            </div>
          </div>
        ))}
      </div>

      {formOpen && (
        <div className="modal-sheet" role="dialog" aria-modal="true" aria-label={editingId ? 'Edit employee' : 'New employee'}>
          <button type="button" className="modal-sheet__backdrop" aria-label="Close" onClick={closeForm} />
          <form
            className="modal-sheet__panel modal-sheet__panel--wide"
            onSubmit={(e: FormEvent) => { e.preventDefault(); saveMut.mutate() }}
          >
            <div className="modal-sheet__head">
              <div>
                <div className="modal-sheet__title">{editingId ? 'Edit employee' : 'New employee'}</div>
                <div className="modal-sheet__sub">Profile · salary · warehouse · PIN</div>
              </div>
              <button type="button" className="btn btn--ghost btn--sm" onClick={closeForm} aria-label="Close">
                <X size={16} />
              </button>
            </div>
            <div className="modal-sheet__body">
              <div className="field"><label>Name</label>
                <input required value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} /></div>
              <div className="modal-sheet__grid">
                <div className="field"><label>Emp code</label>
                  <input required value={form.emp_code} onChange={e => setForm(f => ({ ...f, emp_code: e.target.value }))} /></div>
                <div className="field"><label>Phone</label>
                  <input value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} /></div>
              </div>
              <div className="modal-sheet__grid">
                <div className="field"><label>Monthly salary (₹)</label>
                  <input required type="number" min={0} value={form.monthly_salary}
                    onChange={e => setForm(f => ({ ...f, monthly_salary: e.target.value }))} /></div>
                <DateField
                  label="Joining date"
                  value={form.joining_date}
                  onChange={iso => setForm(f => ({ ...f, joining_date: iso }))}
                  required
                />
              </div>
              <div className="field"><label>Warehouse</label>
                <select required value={form.warehouse_id}
                  onChange={e => setForm(f => ({ ...f, warehouse_id: e.target.value }))}>
                  <option value="">Select warehouse…</option>
                  {warehouses.map(w => (
                    <option key={w.id} value={w.id}>{w.name} ({w.code})</option>
                  ))}
                </select>
              </div>
              <div className="field"><label>PIN (4–6 digits){editingId ? ' · leave blank to keep' : ''}</label>
                <input inputMode="numeric" maxLength={6} value={form.pin}
                  onChange={e => setForm(f => ({ ...f, pin: e.target.value.replace(/\D/g, '').slice(0, 6) }))} /></div>
            </div>
            <div className="modal-sheet__foot">
              <button type="button" className="btn btn--ghost" onClick={closeForm}>Cancel</button>
              <button type="submit" className={`btn btn--primary${saveMut.isPending ? ' is-loading' : ''}`} disabled={saveMut.isPending}>
                {saveMut.isPending && <Spinner size={14} />}
                {editingId ? 'Save changes' : 'Save employee'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
