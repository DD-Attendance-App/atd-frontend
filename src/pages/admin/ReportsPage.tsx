import { useMemo, useState } from 'react'
import {
  Calendar, Download, FileSpreadsheet, History, IndianRupee, Settings2, Trash2, Wallet,
} from 'lucide-react'
import { useAuth } from '../../auth/AuthContext'
import { Alert, PageHeader, PageStack, PageSticky, ProcessOverlay, Spinner } from '../../components/ui'
import { ApiError, apiDownload, type NativeExportMode } from '../../lib/api'
import {
  clearReportDownloads,
  listReportDownloads,
  pushReportDownload,
  type ReportDownloadRecord,
} from '../../lib/report-downloads'
import { isNativeApp } from '../../lib/platform'
import { useWarehouse } from '../../lib/warehouse'

const REPORTS = [
  { type: 'salary', label: 'Salary sheet', desc: 'Payable, advances, bank details', icon: Wallet, color: '#00A651' },
  { type: 'attendance', label: 'Attendance report', desc: 'Day grid + salary + advances + bank (Excel)', icon: Calendar, color: '#2563EB' },
  { type: 'amounts', label: 'Day amounts', desc: 'Per-day value from custom types', icon: IndianRupee, color: '#0891B2' },
  { type: 'advances', label: 'Advances register', desc: 'Advance payments & status', icon: FileSpreadsheet, color: '#7C3AED' },
  { type: 'settings', label: 'Attendance types', desc: 'Custom codes & calc rules', icon: Settings2, color: '#D97706' },
  { type: 'full', label: 'Full pack', desc: 'Attendance + Salary + Advances + Bank', icon: Download, color: '#94A3B8' },
] as const

function labelForType(type: string) {
  return REPORTS.find(r => r.type === type)?.label ?? type
}

function viaLabel(via: ReportDownloadRecord['via']) {
  if (via === 'saf') return 'Saved to device'
  if (via === 'filesystem') return 'Saved in app cache'
  if (via === 'share') return 'Share sheet'
  return 'Browser download'
}

export function ReportsPage() {
  const { adminToken } = useAuth()
  const { warehouses, activeWarehouseId, warehouseLabel, setActiveWarehouseId } = useWarehouse()
  const [month, setMonth] = useState(() => new Date().getMonth() + 1)
  const [year, setYear] = useState(() => new Date().getFullYear())
  const [loading, setLoading] = useState<string | null>(null)
  const [msg, setMsg] = useState('')
  const [history, setHistory] = useState(() => listReportDownloads())

  const years = useMemo(() => [year - 1, year, year + 1], [year])
  const months = useMemo(() => Array.from({ length: 12 }, (_, i) => i + 1), [])

  async function exportReport(type: string, nativeMode: NativeExportMode = 'save') {
    if (!adminToken) {
      setMsg('Not signed in')
      return
    }
    setLoading(`${type}:${nativeMode}`)
    setMsg('')
    try {
      const qs = new URLSearchParams({ type, month: String(month), year: String(year) })
      if (activeWarehouseId) qs.set('warehouse_id', activeWarehouseId)
      const fallback = `Attivro_${type}_${year}_${month}.xlsx`
      const result = await apiDownload(`/api/admin/reports?${qs}`, adminToken, fallback, { nativeMode })
      pushReportDownload({
        type,
        typeLabel: labelForType(type),
        month,
        year,
        warehouseLabel,
        filename: result.filename,
        savedTo: result.savedTo,
        via: result.via,
      })
      setHistory(listReportDownloads())
      if (result.via === 'saf') {
        setMsg('Spreadsheet saved to the folder you chose.')
      } else if (result.via === 'share') {
        setMsg('Choose Downloads, Drive, or another app in the share sheet.')
      } else if (isNativeApp()) {
        setMsg('Export ready.')
      } else {
        setMsg('Download started — check your Downloads folder.')
      }
    } catch (e) {
      setMsg(e instanceof ApiError ? e.message : e instanceof Error ? e.message : 'Export failed')
    } finally {
      setLoading(null)
      setTimeout(() => setMsg(''), 8000)
    }
  }

  return (
    <PageStack>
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
          {REPORTS.map(({ type, label, desc, icon: Icon, color }) => {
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
          {REPORTS.map(({ type, label, desc, icon: Icon, color }) => {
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
              onClick={() => { clearReportDownloads(); setHistory([]) }}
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