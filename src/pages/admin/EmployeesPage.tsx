import { Link } from 'react-router-dom'
import {
  Archive, ChevronRight, FileText, IndianRupee, MoreVertical, Pencil, Plus, Search, Trash2, Users,
} from 'lucide-react'
import { Alert, LoadingState, PageHeader, PageStack, PageSticky } from '../../components/ui'
import { formatCurrency } from '../../lib/format'
import type { Employee } from '../../types'
import { NativePageSwitch } from '../../mobile/integration/NativePageSwitch'
import { EmployeesMobileContent } from '../../mobile/app/admin/EmployeesMobileContent'
import { EmployeesAdminSheets } from './employees/EmployeesAdminSheets'
import { useAdminEmployeesPage } from './employees/useAdminEmployeesPage'
import { useEmployeeBulkImport } from './employees/useEmployeeBulkImport'

export function EmployeesPage() {
  return <NativePageSwitch mobile={EmployeesMobileContent} desktop={EmployeesPageDesktop} />
}

function EmployeesPageDesktop() {
  const e = useAdminEmployeesPage()
  const imp = useEmployeeBulkImport(() => void e.refetch())

  function ActionButtons({ emp, labeled = false }: { emp: Employee; labeled?: boolean }) {
    const busy = e.archiveMut.isPending && e.archiving?.id === emp.id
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
          onClick={() => e.openEdit(emp)}
        >
          <Pencil size={14} />
          {labeled && <span>Edit</span>}
        </button>
        <Link
          to={`/admin/salary/${emp.id}?month=${e.month}&year=${e.year}`}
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
          onClick={() => e.startArchive(emp)}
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
          subtitle={
            <>
              {e.warehouseLabel}
              {' · '}
              {e.listReady ? `${e.employees.length} active` : 'Loading…'}
            </>
          }
          actions={
            <>
              <button
                type="button"
                className={`btn btn--sm ${e.showArchive ? 'btn--primary' : 'btn--ghost'}`}
                onClick={() => e.setShowArchive(v => !v)}
              >
                <Archive size={14} />
                Past / leave
              </button>
              <button type="button" className="btn btn--ghost btn--sm" onClick={imp.downloadTemplate}>
                Import template
              </button>
              <label className="btn btn--ghost btn--sm" style={{ cursor: 'pointer' }}>
                Import Excel
                <input type="file" accept=".xlsx,.csv" hidden onChange={ev => { const f = ev.target.files?.[0]; if (f) void imp.onImportPreview(f) }} />
              </label>
              <button type="button" className="btn btn--primary" onClick={e.openCreate}>
                <Plus size={16} /> Add
              </button>
            </>
          }
        />
      </PageSticky>

      {imp.importMsg && <Alert variant="ok">{imp.importMsg}</Alert>}
      {e.msg && (
        <Alert variant={/fail|error|Run migrations/i.test(e.msg) ? 'danger' : 'ok'}>{e.msg}</Alert>
      )}
      {e.error && <Alert variant="danger">{(e.error as Error).message}</Alert>}

      {e.isLoading && !e.listReady && <LoadingState label="Loading employees…" rows={5} />}

      {!e.isLoading && e.employees.length === 0 && (
        <div className="panel empty">
          <Users size={28} style={{ marginBottom: 8, opacity: .5 }} />
          <div style={{ fontWeight: 800, color: 'var(--text)' }}>No active employees</div>
          <div>Add someone, or check Past / leave for archived records</div>
        </div>
      )}

      {e.employees.length > 0 && (
        <div className="emp-search-bar web-emp-search">
          <Search size={16} aria-hidden style={{ alignSelf: 'center', opacity: 0.45 }} />
          <input
            type="search"
            value={e.search}
            onChange={ev => e.setSearch(ev.target.value)}
            placeholder="Search name, code or phone"
            aria-label="Search employees"
            autoComplete="off"
          />
        </div>
      )}

      {e.employees.length > 0 && (
        <div className="panel desktop-only web-emp-table" style={{ overflow: 'auto', padding: 0 }}>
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
              {e.filteredEmployees.map(emp => (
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
                      <ActionButtons emp={emp} labeled />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {e.filteredEmployees.length === 0 && e.search.trim() && (
            <div className="empty" style={{ padding: 16 }}>No match for “{e.search.trim()}”</div>
          )}
        </div>
      )}

      <div className="mobile-only emp-card-grid">
        {e.filteredEmployees.map(emp => {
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
                  <button type="button" className="btn btn--ghost btn--sm" onClick={() => e.openEdit(emp)}>
                    <Pencil size={14} /> Edit
                  </button>
                  <Link to={`/admin/employees/${emp.id}`} className="btn btn--ghost btn--sm">
                    <FileText size={14} /> Record
                  </Link>
                  <Link
                    to={`/admin/salary/${emp.id}?month=${e.month}&year=${e.year}`}
                    className="btn btn--primary btn--sm"
                  >
                    <IndianRupee size={14} /> Pay sheet
                  </Link>
                  <button
                    type="button"
                    className="btn btn--danger btn--sm"
                    disabled={e.archiveMut.isPending}
                    onClick={() => e.startArchive(emp)}
                  >
                    <Trash2 size={14} /> Archive
                  </button>
                </div>
              </details>
            </div>
          )
        })}
        {e.filteredEmployees.length === 0 && e.search.trim() && (
          <div className="empty" style={{ padding: 16 }}>No match for “{e.search.trim()}”</div>
        )}
      </div>

      <EmployeesAdminSheets e={e} />
    </PageStack>
  )
}
