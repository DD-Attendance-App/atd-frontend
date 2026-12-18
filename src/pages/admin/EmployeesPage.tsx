import { useMemo, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  Archive, ChevronRight, FileText, IndianRupee, MoreVertical, Pencil, Plus, RotateCcw, Search, Trash2, Users, X,
} from 'lucide-react'
import { useAuth } from '../../auth/AuthContext'
import { ModalPortal } from '../../components/ModalPortal'
import { useModalNativeBack } from '../../hooks/useModalNativeBack'
import { requestModalClose } from '../../lib/guarded-close'
import { Alert, LoadingState, PageHeader, PageStack, PageSticky, Spinner } from '../../components/ui'
import { apiGet, apiPatch, apiPost } from '../../lib/api'
import { DateField } from '../../components/DateField'
import { formatCurrency, todayISO } from '../../lib/format'
import { invalidateAfterEmployee } from '../../lib/invalidate'
import { useWarehouse } from '../../lib/warehouse'
import type { ArchiveReason, ArchivedEmployee, Employee } from '../../types'
import { tenantQueryKey } from '../../lib/tenant-query'

type FormState = {
  name: string
  emp_code: string
  phone: string
  monthly_salary: string
  joining_date: string
  pin: string
  warehouse_id: string
}

const ARCHIVE_OPTIONS: { value: ArchiveReason; label: string; hint: string }[] = [
  { value: 'long_leave', label: 'Long leave', hint: 'Away for a long period — keep on file' },
  { value: 'exited', label: 'Exited', hint: 'Left the company — history stays' },
  { value: 'archived', label: 'Remove from roster', hint: 'Hide from active list — records kept' },
]

function reasonLabel(reason: ArchiveReason) {
  return ARCHIVE_OPTIONS.find(o => o.value === reason)?.label ?? 'Archived'
}

function qs(warehouseId: string | null | undefined, extra?: Record<string, string>) {
  const p = new URLSearchParams()
  if (warehouseId) p.set('warehouse_id', warehouseId)
  if (extra) for (const [k, v] of Object.entries(extra)) p.set(k, v)
  const s = p.toString()
  return s ? `?${s}` : ''
}

export function EmployeesPage() {
  const { admin, adminToken } = useAuth()
  const { warehouses, activeWarehouseId, warehouseLabel } = useWarehouse()
  const qc = useQueryClient()
  const [creating, setCreating] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [archiving, setArchiving] = useState<Employee | null>(null)
  const [archiveReason, setArchiveReason] = useState<ArchiveReason>('exited')
  const [showArchive, setShowArchive] = useState(false)
  const EMPTY: FormState = {
    name: '', emp_code: '', phone: '', monthly_salary: '', joining_date: todayISO(), pin: '',
    warehouse_id: activeWarehouseId ?? '',
  }
  const [form, setForm] = useState<FormState>(EMPTY)
  const [msg, setMsg] = useState('')
  const [search, setSearch] = useState('')

  const now = new Date()
  const month = now.getMonth() + 1
  const year = now.getFullYear()

  const { data, isLoading, error } = useQuery({
    queryKey: tenantQueryKey(admin?.company_id, 'employees', activeWarehouseId, 'active'),
    queryFn: () => apiGet<{ employees: Employee[] }>(
      `/api/admin/employees${qs(activeWarehouseId)}`,
      adminToken!,
    ),
    enabled: !!adminToken,
  })

  const archivedQ = useQuery({
    queryKey: tenantQueryKey(admin?.company_id, 'employees', activeWarehouseId, 'inactive'),
    queryFn: () => apiGet<{ employees: ArchivedEmployee[] }>(
      `/api/admin/employees${qs(activeWarehouseId, { status: 'inactive' })}`,
      adminToken!,
    ),
    enabled: !!adminToken && showArchive,
  })

  const formOpen = creating || !!editingId
  const employees = data?.employees ?? []
  const filteredEmployees = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return employees
    return employees.filter(e => (
      e.name.toLowerCase().includes(q)
      || e.emp_code.toLowerCase().includes(q)
      || (e.phone?.toLowerCase().includes(q) ?? false)
    ))
  }, [employees, search])
  const editingEmp = editingId ? employees.find(e => e.id === editingId) : null
  const formBaseline: FormState = editingEmp
    ? {
      name: editingEmp.name,
      emp_code: editingEmp.emp_code,
      phone: editingEmp.phone ?? '',
      monthly_salary: String(editingEmp.monthly_salary ?? 0),
      joining_date: editingEmp.joining_date?.slice(0, 10) || todayISO(),
      pin: '',
      warehouse_id: editingEmp.warehouse_id ?? editingEmp.warehouse?.id ?? '',
    }
    : { ...EMPTY, warehouse_id: activeWarehouseId ?? warehouses[0]?.id ?? '' }
  const formDirty = formOpen && JSON.stringify(form) !== JSON.stringify(formBaseline)
  const archived = archivedQ.data?.employees ?? []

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

  useModalNativeBack(formOpen, closeForm, { dirty: formDirty })
  useModalNativeBack(!!archiving, () => setArchiving(null))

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

  const archiveMut = useMutation({
    mutationFn: ({ emp, reason }: { emp: Employee; reason: ArchiveReason }) =>
      apiPost(`/api/admin/employees/${emp.id}/archive`, { reason }, adminToken!),
    onSuccess: (_data, { emp, reason }) => {
      void invalidateAfterEmployee(qc)
      void qc.invalidateQueries({ queryKey: tenantQueryKey(admin?.company_id, 'employees', activeWarehouseId, 'inactive') })
      setArchiving(null)
      setMsg(`${emp.name} moved to ${reasonLabel(reason).toLowerCase()} — records kept`)
      setShowArchive(true)
    },
    onError: (e: Error) => setMsg(e.message),
  })

  const restoreMut = useMutation({
    mutationFn: (emp: ArchivedEmployee) =>
      apiPost(`/api/admin/employees/${emp.id}/restore`, {}, adminToken!),
    onSuccess: (_data, emp) => {
      void invalidateAfterEmployee(qc)
      void qc.invalidateQueries({ queryKey: tenantQueryKey(admin?.company_id, 'employees', activeWarehouseId, 'inactive') })
      setMsg(`${emp.name} restored to active list`)
    },
    onError: (e: Error) => setMsg(e.message),
  })

  function ActionButtons({ emp, labeled = false }: { emp: Employee; labeled?: boolean }) {
    const busy = archiveMut.isPending && archiving?.id === emp.id
    return (
      <div className="emp-actions">
        <Link
          to={`/admin/employees/${emp.id}`}
          className="btn btn--ghost btn--sm"
          title="Track record · bank · leave bonus"
          aria-label={`Record ${emp.name}`}
        >
          <FileText size={14} />
          {labeled && <span>Record</span>}
        </Link>
        <button
          type="button"
          className="btn btn--ghost btn--sm"
          title="Edit profile / salary"
          aria-label={`Edit ${emp.name}`}
          onClick={() => openEdit(emp)}
        >
          <Pencil size={14} />
          {labeled && <span>Edit</span>}
        </button>
        <Link
          to={`/admin/salary/${emp.id}?month=${month}&year=${year}`}
          className={`btn btn--sm ${labeled ? 'btn--primary' : 'btn--ghost'}`}
          title="Salary · advances"
          aria-label={`Salary ${emp.name}`}
        >
          <IndianRupee size={14} />
          {labeled && <span>Pay sheet</span>}
        </Link>
        <button
          type="button"
          className="btn btn--danger btn--sm"
          title="Archive / exit / long leave"
          aria-label={`Archive ${emp.name}`}
          disabled={busy}
          onClick={() => {
            setMsg('')
            setArchiveReason('exited')
            setArchiving(emp)
          }}
        >
          <Trash2 size={14} />
          {labeled && <span>Archive</span>}
        </button>
      </div>
    )
  }

  return (
    <PageStack>
      <PageSticky>
        <PageHeader
          title="Employees"
          subtitle={<>{warehouseLabel} · {employees.length} active</>}
          actions={
            <>
              <button
                type="button"
                className={`btn btn--sm ${showArchive ? 'btn--primary' : 'btn--ghost'}`}
                onClick={() => setShowArchive(v => !v)}
              >
                <Archive size={14} />
                Past / leave
              </button>
              <button type="button" className="btn btn--primary" onClick={openCreate}>
                <Plus size={16} /> Add
              </button>
            </>
          }
        />
      </PageSticky>

      {msg && (
        <Alert variant={/fail|error|Run migrations/i.test(msg) ? 'danger' : 'ok'}>{msg}</Alert>
      )}
      {error && <Alert variant="danger">{(error as Error).message}</Alert>}

      {isLoading && <LoadingState label="Loading employees…" rows={5} />}

      {!isLoading && employees.length === 0 && (
        <div className="panel empty">
          <Users size={28} style={{ marginBottom: 8, opacity: .5 }} />
          <div style={{ fontWeight: 800, color: 'var(--text)' }}>No active employees</div>
          <div>Add someone, or check Past / leave for archived records</div>
        </div>
      )}

      {employees.length > 0 && (
        <div className="emp-search-bar mobile-only">
          <Search size={16} aria-hidden style={{ alignSelf: 'center', opacity: 0.45 }} />
          <input
            type="search"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search name or code"
            aria-label="Search employees"
            autoComplete="off"
          />
        </div>
      )}

      {employees.length > 0 && (
        <div className="panel desktop-only" style={{ overflow: 'auto', padding: 0 }}>
          <table className="data-table emp-table">
            <thead>
              <tr>
                <th>Code</th>
                <th>Name</th>
                <th>Warehouse</th>
                <th>Monthly salary</th>
                <th>PIN</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {employees.map(emp => (
                <tr key={emp.id}>
                  <td><span className="emp-code">{emp.emp_code}</span></td>
                  <td>
                    <div className="emp-name">{emp.name}</div>
                    {emp.phone ? <div className="emp-meta">{emp.phone}</div> : null}
                  </td>
                  <td><span className="emp-wh">{emp.warehouse?.name ?? '—'}</span></td>
                  <td className="emp-salary">{formatCurrency(emp.monthly_salary)}</td>
                  <td>
                    <span className={`emp-pin ${emp.has_pin ? 'emp-pin--set' : ''}`}>
                      {emp.has_pin ? 'Set' : '—'}
                    </span>
                  </td>
                  <td>
                    <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                      <ActionButtons emp={emp} />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="mobile-only emp-card-grid">
        {filteredEmployees.map(emp => {
          const ini = emp.name.trim().split(/\s+/).filter(Boolean)
          const av = ini.length >= 2
            ? (ini[0][0] + ini[1][0]).toUpperCase()
            : emp.name.slice(0, 2).toUpperCase()
          return (
            <div key={emp.id} className="emp-row-mobile">
              <Link to={`/admin/employees/${emp.id}`} className="emp-row-mobile__main">
                <span className="emp-row-mobile__avatar">{av}</span>
                <span className="emp-row-mobile__text">
                  <span className="emp-row-mobile__name">{emp.name}</span>
                  <span className="emp-row-mobile__meta">
                    {emp.emp_code} · {emp.has_pin ? 'PIN set' : 'No PIN'}
                  </span>
                  <span className="emp-row-mobile__salary">{formatCurrency(emp.monthly_salary)}</span>
                </span>
                <ChevronRight size={18} aria-hidden style={{ opacity: 0.35, flexShrink: 0 }} />
              </Link>
              <details className="emp-row-mobile__menu">
                <summary aria-label={`Actions for ${emp.name}`}>
                  <MoreVertical size={18} />
                </summary>
                <div className="emp-row-mobile__menu-panel">
                  <button type="button" className="btn btn--ghost btn--sm" onClick={() => openEdit(emp)}>
                    <Pencil size={14} /> Edit
                  </button>
                  <Link to={`/admin/employees/${emp.id}`} className="btn btn--ghost btn--sm">
                    <FileText size={14} /> Record
                  </Link>
                  <Link
                    to={`/admin/salary/${emp.id}?month=${month}&year=${year}`}
                    className="btn btn--primary btn--sm"
                  >
                    <IndianRupee size={14} /> Pay sheet
                  </Link>
                  <button
                    type="button"
                    className="btn btn--danger btn--sm"
                    disabled={archiveMut.isPending}
                    onClick={() => {
                      setMsg('')
                      setArchiveReason('exited')
                      setArchiving(emp)
                    }}
                  >
                    <Trash2 size={14} /> Archive
                  </button>
                </div>
              </details>
            </div>
          )
        })}
        {filteredEmployees.length === 0 && search.trim() && (
          <div className="empty" style={{ padding: 16 }}>No match for “{search.trim()}”</div>
        )}
      </div>

      {showArchive && (
        <div className="panel emp-archive">
          <div className="panel__head" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
            <span>Past · long leave · exited</span>
            <span className="emp-archive__meta">
              Records kept · joining, attendance, salary, payments
            </span>
          </div>
          <div className="panel__body" style={{ paddingTop: 0 }}>
            {archivedQ.isLoading && <LoadingState label="Loading archive…" rows={3} />}
            {archivedQ.error && (
              <div className="alert alert--danger">{(archivedQ.error as Error).message}</div>
            )}
            {!archivedQ.isLoading && archived.length === 0 && (
              <div className="empty" style={{ padding: '20px 0' }}>No archived employees</div>
            )}
            <div className="emp-archive-list">
              {archived.map(emp => (
                <div key={emp.id} className="emp-archive-row">
                  <div className="emp-archive-row__main">
                    <div className="emp-name">{emp.name}</div>
                    <div className="emp-meta">
                      {emp.emp_code}
                      {emp.warehouse?.name ? ` · ${emp.warehouse.name}` : ''}
                      {' · joined '}
                      {emp.joining_date?.slice(0, 10) || '—'}
                    </div>
                  </div>
                  <span className={`badge ${emp.archive_reason === 'long_leave' ? 'badge--warn' : emp.archive_reason === 'exited' ? 'badge--muted' : 'badge--danger'}`}>
                    {reasonLabel(emp.archive_reason)}
                  </span>
                  <div className="emp-actions">
                    <Link
                      to={`/admin/employees/${emp.id}`}
                      className="btn btn--ghost btn--sm"
                      title="View full history"
                    >
                      <FileText size={14} />
                      <span>Record</span>
                    </Link>
                    <Link
                      to={`/admin/salary/${emp.id}?month=${month}&year=${year}`}
                      className="btn btn--ghost btn--sm"
                      title="Salary history"
                    >
                      <IndianRupee size={14} />
                    </Link>
                    <button
                      type="button"
                      className="btn btn--primary btn--sm"
                      title="Restore to active"
                      disabled={restoreMut.isPending}
                      onClick={() => restoreMut.mutate(emp)}
                    >
                      {restoreMut.isPending ? <Spinner size={14} /> : <RotateCcw size={14} />}
                      <span>Restore</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {formOpen && (
        <ModalPortal>
        <div className="modal-sheet" role="dialog" aria-modal="true" aria-label={editingId ? 'Edit employee' : 'New employee'}>
          <button type="button" className="modal-sheet__backdrop" aria-label="Close" onClick={() => requestModalClose(closeForm, formDirty)} />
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
        </ModalPortal>
      )}

      {archiving && (
        <ModalPortal>
        <div className="modal-sheet" role="dialog" aria-modal="true" aria-label="Archive employee">
          <button
            type="button"
            className="modal-sheet__backdrop"
            aria-label="Close"
            disabled={archiveMut.isPending}
            onClick={() => setArchiving(null)}
          />
          <div className="modal-sheet__panel">
            <div className="modal-sheet__head">
              <div>
                <div className="modal-sheet__title">Move off active list</div>
                <div className="modal-sheet__sub">History is kept — joining, attendance, salary, payments</div>
              </div>
              <button
                type="button"
                className="btn btn--ghost btn--sm"
                aria-label="Close"
                disabled={archiveMut.isPending}
                onClick={() => setArchiving(null)}
              >
                <X size={16} />
              </button>
            </div>
            <div className="modal-sheet__body">
              <div className="emp-delete-preview">
                <div className="emp-name">{archiving.name}</div>
                <div className="emp-meta">
                  {archiving.emp_code}
                  {archiving.warehouse?.name ? ` · ${archiving.warehouse.name}` : ''}
                  {' · '}
                  {formatCurrency(archiving.monthly_salary)}
                </div>
              </div>
              <div className="emp-reason-grid" role="radiogroup" aria-label="Archive reason">
                {ARCHIVE_OPTIONS.map(opt => (
                  <button
                    key={opt.value}
                    type="button"
                    role="radio"
                    aria-checked={archiveReason === opt.value}
                    className={`emp-reason ${archiveReason === opt.value ? 'emp-reason--on' : ''}`}
                    onClick={() => setArchiveReason(opt.value)}
                  >
                    <div className="emp-reason__label">{opt.label}</div>
                    <div className="emp-reason__hint">{opt.hint}</div>
                  </button>
                ))}
              </div>
              <p className="emp-delete-warn">
                They leave the active roster and attendance marking. Login stays blocked while archived. Open Past / leave anytime to view or restore.
              </p>
            </div>
            <div className="modal-sheet__foot">
              <button
                type="button"
                className="btn btn--ghost"
                disabled={archiveMut.isPending}
                onClick={() => setArchiving(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className={`btn btn--danger${archiveMut.isPending ? ' is-loading' : ''}`}
                disabled={archiveMut.isPending}
                onClick={() => archiveMut.mutate({ emp: archiving, reason: archiveReason })}
              >
                {archiveMut.isPending && <Spinner size={14} />}
                <Archive size={14} />
                Confirm
              </button>
            </div>
          </div>
        </div>
        </ModalPortal>
      )}
    </PageStack>
  )
}
