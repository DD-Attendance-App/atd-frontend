import { Link } from 'react-router-dom'
import { useRef, useState } from 'react'
import { Archive, Download, Ellipsis, IndianRupee, Upload, Users } from 'lucide-react'
import { Action, androidUi, Card, IconAction, Identity, Notice, RowLink, Rows, SearchField, Section } from '../../ui/Android'
import { M3BottomSheet } from '../../ui/M3BottomSheet'
import { Pencil, Plus, Search, Trash2, UserPlus } from 'lucide-react'
import { formatCurrency } from '../../../lib/format'
import { EmployeesAdminSheets } from '../../../pages/admin/employees/EmployeesAdminSheets'
import { useAdminEmployeesPage } from '../../../pages/admin/employees/useAdminEmployeesPage'
import { useEmployeeBulkImport } from '../../../pages/admin/employees/useEmployeeBulkImport'
import { useMobileChrome } from '../../integration/MobileChromeContext'
import { M3Block, M3Div, M3List, M3Muted, M3Row } from '../../components/ui-helpers'
import { MobileEmptyBlock, MobileErrorBlock, MobileListSkeleton } from '../shared/mobile-states'

export function EmployeesMobileContent() {
  const e = useAdminEmployeesPage()
  const [menu, setMenu] = useState<string | null>(null)
  const fileInput = useRef<HTMLInputElement>(null)
  const selected = e.employees.find(emp => emp.id === menu)
  const imp = useEmployeeBulkImport(() => void (androidUi() ? e.refreshAfterImport() : e.refetch()))
  useMobileChrome({
    title: e.showArchive ? 'Past employees' : 'Employees',
    subtitle: `${e.employees.length} active · ${e.warehouseLabel}`,
  })

  if (e.isLoading && !e.employees?.length) return <MobileListSkeleton />
  if (e.error && (!androidUi() || !e.employees.length)) return <MobileErrorBlock message={(e.error as Error).message} onRetry={() => void e.refetch()} />

  if (androidUi()) {
    return (
      <div className="at-page">
        <div className="at-toolbar">
          {e.showArchive ? <Action icon={Users} onClick={() => e.setShowArchive(false)}>Active employees</Action> :
            <Action icon={Plus} tone="primary" onClick={e.openCreate}>Add employee</Action>}
          {!e.showArchive && <IconAction label="Employee tools" icon={Ellipsis} tone="soft" onClick={() => setMenu('tools')} />}
        </div>
        {e.error && <Notice message="Could not refresh employees" retry={() => void e.refetch()} />}
        {imp.importMsg && <p role="status">{imp.importMsg}</p>}
        {e.msg && <p role="status">{e.msg}</p>}
        {!e.showArchive && <>
          <SearchField value={e.search} onChange={e.setSearch} placeholder="Search name, code or phone" />
          <Section title="Active employees" aside={<span className="at-caption">{e.filteredEmployees.length} people</span>}>
            <Card className="at-list">
              <Rows key={e.search} items={e.filteredEmployees} render={emp => (
                <div className="at-person" key={emp.id}>
                  <Link className="at-row" to={`/admin/employees/${emp.id}`}>
                    <Identity name={emp.name} detail={`${emp.emp_code} · ${emp.has_pin ? 'PIN set' : 'No PIN'}`} />
                    <span className="at-amount">{formatCurrency(emp.monthly_salary)}</span>
                  </Link>
                  <IconAction label={`Actions for ${emp.name}`} icon={Ellipsis} onClick={() => setMenu(emp.id)} />
                </div>
              )} />
              {!e.filteredEmployees.length && <MobileEmptyBlock
                title={e.search.trim() ? 'No matches' : 'No active employees'}
                body={e.search.trim() ? 'Try another name, code or phone number.' : 'Add an employee or import a spreadsheet.'} />}
            </Card>
          </Section>
        </>}
        <input ref={fileInput} type="file" accept=".xlsx,.csv" hidden onChange={ev => {
          const file = ev.target.files?.[0]
          ev.target.value = ''
          if (file) void imp.onImportPreview(file).catch(err => e.setMsg(err.message))
        }} />
        {menu === 'tools' && <M3BottomSheet title="Employee tools" onClose={() => setMenu(null)}>
          <div className="at-menu">
            <Action icon={Upload} tone="plain" onClick={() => { setMenu(null); fileInput.current?.click() }}>Import employees</Action>
            <Action icon={Download} tone="plain" onClick={() => { setMenu(null); imp.downloadTemplate() }}>Download template</Action>
            <Action icon={Archive} tone="plain" onClick={() => { setMenu(null); e.setShowArchive(true) }}>Past employees and leave</Action>
          </div>
        </M3BottomSheet>}
        {selected && <M3BottomSheet title={selected.name} subtitle={selected.emp_code} onClose={() => setMenu(null)}>
          <div className="at-menu">
            <Action icon={Pencil} tone="plain" onClick={() => { setMenu(null); e.openEdit(selected) }}>Edit employee</Action>
            <RowLink icon={IndianRupee} to={`/admin/salary/${selected.id}?month=${e.month}&year=${e.year}`}>Salary</RowLink>
            <Action icon={Archive} tone="danger" onClick={() => { setMenu(null); e.startArchive(selected) }}>Move off active list</Action>
          </div>
        </M3BottomSheet>}
        <EmployeesAdminSheets e={e} />
      </div>
    )
  }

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
      <M3Div className="m3-emp-toolbar">
        <button type="button" className="m3-btn m3-btn--tonal" onClick={() => e.setShowArchive(true)}>Past / leave</button>
        <button type="button" className="m3-btn m3-btn--tonal" onClick={imp.downloadTemplate}>Template</button>
        <label className="m3-btn m3-btn--tonal" style={{ cursor: 'pointer', justifyContent: 'center' }}>
          Import
          <input type="file" accept=".xlsx,.csv" hidden onChange={ev => { const f = ev.target.files?.[0]; if (f) void imp.onImportPreview(f) }} />
        </label>
        <button type="button" className="m3-btn m3-btn--primary m3-emp-toolbar__add" onClick={e.openCreate}>
          <Plus size={18} /> Add employee
        </button>
      </M3Div>
      {imp.importMsg && <p className="m3-field-hint m3-field-hint--ok" style={{ marginBottom: 8 }}>{imp.importMsg}</p>}
      {e.msg && <p className={`m3-field-hint${/fail|error/i.test(e.msg) ? ' m3-field-hint--error' : ' m3-field-hint--ok'}`} style={{ marginBottom: 8 }}>{e.msg}</p>}
      <div className="m3-input-row" style={{ marginBottom: 12 }}>
        <Search size={18} color="var(--m3-text-muted)" />
        <input type="search" placeholder="Search name or code" value={e.search} onChange={ev => e.setSearch(ev.target.value)} aria-label="Search employees" />
      </div>
      <M3List>
        {e.filteredEmployees.map(emp => (
          <M3Div key={emp.id} className="m3-list-row m3-emp-card" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 10 }}>
            <Link to={`/admin/employees/${emp.id}`} className="m3-row-link" style={{ display: 'flex', alignItems: 'center', gap: 10, textDecoration: 'none', color: 'inherit' }}>
              <M3Div className="m3-avatar" style={{ width: 44, height: 44, fontSize: '0.6875rem' }}>
                {emp.name.slice(0, 2).toUpperCase()}
              </M3Div>
              <M3Block style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{emp.name}</div>
                <M3Muted>{emp.emp_code}{emp.has_pin ? ' · PIN set' : ' · No PIN'}</M3Muted>
              </M3Block>
              <span style={{ fontWeight: 700, fontSize: 'var(--m3-caption)', fontVariantNumeric: 'tabular-nums' }}>
                {formatCurrency(emp.monthly_salary)}
              </span>
              <span className="m3-chevron" aria-hidden>›</span>
            </Link>
            <M3Div className="m3-emp-card__actions" style={{ display: 'flex', gap: 8 }}>
              <button type="button" className="m3-btn m3-btn--tonal" style={{ flex: 1 }} onClick={() => e.openEdit(emp)}><Pencil size={16} /> Edit</button>
              <Link to={`/admin/salary/${emp.id}?month=${e.month}&year=${e.year}`} className="m3-btn m3-btn--tonal" style={{ flex: 1, textDecoration: 'none' }}>Salary</Link>
              <button type="button" className="m3-btn m3-btn--tonal" style={{ width: 48, padding: 0 }} aria-label={`Archive ${emp.name}`} onClick={() => e.startArchive(emp)}>
                <Trash2 size={16} />
              </button>
            </M3Div>
          </M3Div>
        ))}
        {e.filteredEmployees.length === 0 && !e.search.trim() && (
          <MobileEmptyBlock
            title="No active employees"
            body="Add your first team member or import a spreadsheet."
            action={(
              <button type="button" className="m3-btn m3-btn--primary" style={{ marginTop: 12, width: 'auto' }} onClick={e.openCreate}>
                <UserPlus size={18} /> Add employee
              </button>
            )}
          />
        )}
        {e.filteredEmployees.length === 0 && e.search.trim() && (
          <MobileEmptyBlock title={`No match for “${e.search.trim()}”`} body="Try another name or employee code." />
        )}
      </M3List>
      <EmployeesAdminSheets e={e} />
    </>
  )
}
