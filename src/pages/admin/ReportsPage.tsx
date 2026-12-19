import { History, Trash2 } from 'lucide-react'
import { Alert, PageHeader, PageStack, PageSticky, ProcessOverlay, Spinner } from '../../components/ui'
import { isNativeApp } from '../../lib/platform'
import { NativePageSwitch } from '../../mobile/integration/NativePageSwitch'
import { ReportsMobileContent } from '../../mobile/app/admin/ReportsMobileContent'
import { ADMIN_REPORTS, useAdminReports, viaLabel } from './reports/useAdminReports'

export function ReportsPage() {
  return <NativePageSwitch mobile={ReportsMobileContent} desktop={ReportsPageDesktop} />
}

function ReportsPageDesktop() {
  const {
    warehouses, activeWarehouseId, warehouseLabel, setActiveWarehouseId,
    month, setMonth, year, setYear, years, months,
    loading, msg, history, exportReport, clearHistory,
  } = useAdminReports()

  return (
    <PageStack className="reports-page">
      <PageSticky>
        <PageHeader
          title="Reports"
          subtitle={
            isNativeApp()
              ? <>Excel exports · {warehouseLabel}</>
              : <>Excel for <strong>{warehouseLabel}</strong> — attendance, salary, advances & bank</>
          }
        />
      </PageSticky>

      {msg && (
        <Alert variant={msg.startsWith('Saved') || msg.includes('Download') || msg.includes('share') ? 'ok' : 'danger'}>
          {msg}
        </Alert>
      )}

      {isNativeApp() ? (
        <div className="m-filter-strip">
          <div className="field">
            <label htmlFor="reports-wh">Warehouse</label>
            <select
              id="reports-wh"
              value={activeWarehouseId ?? ''}
              onChange={e => setActiveWarehouseId(e.target.value || null)}
            >
              {warehouses.map(w => (
                <option key={w.id} value={w.id}>{w.name} ({w.code})</option>
              ))}
            </select>
          </div>
          <div className="m-filter-row">
            <div className="field">
              <label htmlFor="reports-month">Month</label>
              <select id="reports-month" value={month} onChange={e => setMonth(Number(e.target.value))}>
                {months.map(m => (
                  <option key={m} value={m}>
                    {new Date(2024, m - 1).toLocaleString('en', { month: 'long' })}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="reports-year">Year</label>
              <select id="reports-year" value={year} onChange={e => setYear(Number(e.target.value))}>
                {years.map(y => <option key={y} value={y}>{y}</option>)}
              </select>
            </div>
          </div>
        </div>
      ) : (
        <div className="panel glass-card">
          <div className="panel__head">Filters</div>
          <div className="panel__body filter-grid">
            <div className="field">
              <label htmlFor="reports-wh">Warehouse</label>
              <select
                id="reports-wh"
                value={activeWarehouseId ?? ''}
                onChange={e => setActiveWarehouseId(e.target.value || null)}
              >
                {warehouses.map(w => (
                  <option key={w.id} value={w.id}>{w.name} ({w.code})</option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="reports-month">Month</label>
              <select id="reports-month" value={month} onChange={e => setMonth(Number(e.target.value))}>
                {months.map(m => (
                  <option key={m} value={m}>
                    {new Date(2024, m - 1).toLocaleString('en', { month: 'long' })}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="reports-year">Year</label>
              <select id="reports-year" value={year} onChange={e => setYear(Number(e.target.value))}>
                {years.map(y => <option key={y} value={y}>{y}</option>)}
              </select>
            </div>
          </div>
        </div>
      )}

      {isNativeApp() ? (
        <div className="m-report-list">
          {ADMIN_REPORTS.map(({ type, label, desc, icon: Icon, color }) => {
            const busySave = loading === `${type}:save`
            const busyShare = loading === `${type}:share`
            const busy = busySave || busyShare
            return (
              <div key={type} className="m-report-row">
                <div className="m-report-row__icon" style={{ background: `${color}18`, color }}>
                  {busy ? <Spinner size={18} /> : <Icon size={20} />}
                </div>
                <div className="m-report-row__title">{label}</div>
                <div className="m-report-row__desc">{desc}</div>
                <div className="m-report-row__actions">
                  <button
                    type="button"
                    className="btn btn--primary btn--sm"
                    disabled={loading !== null}
                    onClick={() => exportReport(type, 'save')}
                  >
                    {busySave ? 'Saving…' : 'Save to device'}
                  </button>
                  <button
                    type="button"
                    className="btn btn--ghost btn--sm"
                    disabled={loading !== null}
                    onClick={() => exportReport(type, 'share')}
                  >
                    {busyShare ? 'Sharing…' : 'Share'}
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      ) : (
        <div className="report-grid stagger">
          {ADMIN_REPORTS.map(({ type, label, desc, icon: Icon, color }) => {
            const busySave = loading === `${type}:save`
            const busyShare = loading === `${type}:share`
            const busy = busySave || busyShare
            return (
              <div key={type} className="report-tile report-tile--card">
                <div className="report-tile__icon" style={{ background: `${color}18`, color }}>
                  {busy ? <Spinner size={18} /> : <Icon size={20} />}
                </div>
                <div className="report-tile__title">{label}</div>
                <div className="report-tile__desc">{desc}</div>
                <button
                  type="button"
                  className="report-tile__action report-tile__action--btn"
                  disabled={loading !== null}
                  onClick={() => exportReport(type, 'save')}
                >
                  {busySave ? 'Exporting…' : 'Download Excel'}
                </button>
              </div>
            )
          })}
        </div>
      )}

      <div className="panel glass-card report-history">
        <div className="panel__head report-history__head">
          <span className="report-history__title">
            <History size={16} /> Recent downloads
          </span>
          {history.length > 0 && (
            <button
              type="button"
              className="btn btn--ghost btn--sm"
              onClick={clearHistory}
            >
              <Trash2 size={14} /> Clear
            </button>
          )}
        </div>
        <div className="panel__body report-history__body">
          {history.length === 0 && (
            <p className="empty report-history__empty">No exports yet — download a report above.</p>
          )}
          {history.map(row => (
            <div key={row.id} className="report-history__row">
              <div>
                <div className="report-history__name">{row.typeLabel}</div>
                <div className="report-history__meta">
                  {row.warehouseLabel} ·{' '}
                  {new Date(row.year, row.month - 1).toLocaleString('en-IN', { month: 'long', year: 'numeric' })}
                </div>
                <div className="report-history__file">{row.filename}</div>
                {row.savedTo && isNativeApp() && row.via === 'saf' && (
                  <div className="report-history__path">Saved on device</div>
                )}
              </div>
              <div className="report-history__side">
                <span className="badge badge--muted">{viaLabel(row.via)}</span>
                <span className="report-history__time">
                  {new Date(row.at).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      <ProcessOverlay show={loading !== null} label="Preparing export…" />
    </PageStack>
  )
}