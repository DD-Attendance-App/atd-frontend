import { Link } from 'react-router-dom'
import { Pencil, Plus, Search, Trash2 } from 'lucide-react'
import { formatCurrency } from '../../../lib/format'
import { EmployeesAdminSheets } from '../../../pages/admin/employees/EmployeesAdminSheets'
import { useAdminEmployeesPage } from '../../../pages/admin/employees/useAdminEmployeesPage'
import { useEmployeeBulkImport } from '../../../pages/admin/employees/useEmployeeBulkImport'
import { useMobileChrome } from '../../integration/MobileChromeContext'
import { M3Block, M3Div, M3List, M3Muted, M3Row } from '../../components/ui-helpers'
import { MobileErrorBlock, MobileListSkeleton } from '../shared/mobile-states'

export function EmployeesMobileContent() {
  const e = useAdminEmployeesPage()
  const imp = useEmployeeBulkImport(() => void e.refetch())
  useMobileChrome({
    title: e.showArchive ? 'Past employees' : 'Employees',
    subtitle: `${e.employees.length} active · ${e.warehouseLabel}`,
  })

  if (e.isLoading && !e.employees?.length) return <MobileListSkeleton />
  if (e.error) return <MobileErrorBlock message={(e.error as Error).message} onRetry={() => void e.refetch()} />

  if (e.showArchive) {
    return (
      <>
        <M3Row gap={8} style={{ marginBottom: 12 }}>
          <button type="button" className="m3-btn m3-btn--tonal" style={{ flex: 1 }} onClick={() => e.setShowArchive(false)}>Active list</button>
        </M3Row>
        {e.msg && <p className={`m3-field-hint${/fail|error/i.test(e.msg) ? ' m3-field-hint--error' : ' m3-field-hint--ok'}`}>{e.msg}</p>}
        <EmployeesAdminSheets e={e} />
      </>
    )
  }

  return (
    <>
      <M3Row gap={8} style={{ marginBottom: 12 }}>
        <button type="button" className="m3-btn m3-btn--tonal" style={{ flex: 1 }} onClick={() => e.setShowArchive(true)}>Past / leave</button>
        <button type="button" className="m3-btn m3-btn--tonal" style={{ flex: 1 }} onClick={imp.downloadTemplate}>Template</button>
        <label className="m3-btn m3-btn--tonal" style={{ flex: 1, cursor: 'pointer', justifyContent: 'center' }}>
          Import
          <input type="file" accept=".xlsx,.csv" hidden onChange={ev => { const f = ev.target.files?.[0]; if (f) void imp.onImportPreview(f) }} />
        </label>
        <button type="button" className="m3-btn m3-btn--primary" style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }} onClick={e.openCreate}>
          <Plus size={18} /> Add
        </button>
      </M3Row>
      {imp.importMsg && <p className="m3-field-hint m3-field-hint--ok" style={{ marginBottom: 8 }}>{imp.importMsg}</p>}
      {e.msg && <p className={`m3-field-hint${/fail|error/i.test(e.msg) ? ' m3-field-hint--error' : ' m3-field-hint--ok'}`} style={{ marginBottom: 8 }}>{e.msg}</p>}
      <div className="m3-input-row" style={{ marginBottom: 12 }}>
        <Search size={18} color="var(--m3-text-muted)" />
        <input type="search" placeholder="Search name or code" value={e.search} onChange={ev => e.setSearch(ev.target.value)} aria-label="Search employees" />
      </div>
      <M3List>
        {e.filteredEmployees.map(emp => (
          <M3Div key={emp.id} className="m3-list-row" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 8 }}>
            <Link to={`/admin/employees/${emp.id}`} className="m3-row-link" style={{ display: 'flex', alignItems: 'center', gap: 10, textDecoration: 'none', color: 'inherit' }}>
              <M3Div className="m3-avatar" style={{ width: 40, height: 40, fontSize: '0.6875rem' }}>
                {emp.name.slice(0, 2).toUpperCase()}
              </M3Div>
              <M3Block style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{emp.name}</div>
                <M3Muted>{emp.emp_code}{emp.has_pin ? ' · PIN set' : ''}</M3Muted>
              </M3Block>
              <span style={{ fontWeight: 700, fontSize: 'var(--m3-caption)', fontVariantNumeric: 'tabular-nums' }}>
                {formatCurrency(emp.monthly_salary)}
              </span>
              <span className="m3-chevron" aria-hidden>›</span>
            </Link>
            <M3Row gap={8}>
              <button type="button" className="m3-btn m3-btn--tonal" style={{ flex: 1, minHeight: 40 }} onClick={() => e.openEdit(emp)}><Pencil size={16} /> Edit</button>
              <Link to={`/admin/salary/${emp.id}?month=${e.month}&year=${e.year}`} className="m3-btn m3-btn--tonal" style={{ flex: 1, minHeight: 40, textDecoration: 'none' }}>Salary</Link>
              <button type="button" className="m3-btn m3-btn--tonal" style={{ width: 48, minHeight: 40, padding: 0 }} aria-label={`More for ${emp.name}`} onClick={() => e.startArchive(emp)}>
                <Trash2 size={16} />
              </button>
            </M3Row>
          </M3Div>
        ))}
        {e.filteredEmployees.length === 0 && e.search.trim() && (
          <M3Div className="m3-empty">No match for “{e.search.trim()}”</M3Div>
        )}
      </M3List>
      <EmployeesAdminSheets e={e} />
    </>
  )
}