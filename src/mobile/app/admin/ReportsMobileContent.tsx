import { ArrowDownToLine, Share2, Trash2 } from 'lucide-react'
import { Spinner } from '../../../components/ui'
import { useAdminReports, viaLabel } from '../../../pages/admin/reports/useAdminReports'
import { useMobileChrome } from '../../integration/MobileChromeContext'
import { M3Div, M3List, M3Muted, M3Span } from '../../components/ui-helpers'
import { isNativeApp } from '../../../lib/platform'

export function ReportsMobileContent() {
  const r = useAdminReports()
  useMobileChrome({ title: 'Reports', subtitle: `Excel exports · ${r.warehouseLabel}` })

  const ok = r.msg && (r.msg.startsWith('Saved') || r.msg.includes('Export') || r.msg.includes('share') || r.msg.includes('Download'))

  return (
    <>
      <div className="m3-field">
        <label htmlFor="m-reports-wh">Workspace</label>
        <select id="m-reports-wh" className="m3-select" value={r.activeWarehouseId ?? ''} onChange={e => r.setActiveWarehouseId(e.target.value || null)}>
          {r.warehouses.map(w => <option key={w.id} value={w.id}>{w.name} ({w.code})</option>)}
        </select>
      </div>
      <M3Div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 12 }}>
        <div className="m3-field" style={{ marginBottom: 0 }}>
          <label htmlFor="m-reports-month">Month</label>
          <select id="m-reports-month" className="m3-select" value={r.month} onChange={e => r.setMonth(Number(e.target.value))}>
            {r.months.map(m => (
              <option key={m} value={m}>{new Date(2024, m - 1).toLocaleString('en', { month: 'long' })}</option>
            ))}
          </select>
        </div>
        <div className="m3-field" style={{ marginBottom: 0 }}>
          <label htmlFor="m-reports-year">Year</label>
          <select id="m-reports-year" className="m3-select" value={r.year} onChange={e => r.setYear(Number(e.target.value))}>
            {r.years.map(y => <option key={y} value={y}>{y}</option>)}
          </select>
        </div>
      </M3Div>

      {r.msg && (
        <p className={`m3-field-hint${ok ? ' m3-field-hint--ok' : ' m3-field-hint--error'}`} style={{ marginBottom: 12 }}>{r.msg}</p>
      )}

      <p className="m3-section-label">Available reports</p>
      <M3List>
        {r.reports.map(item => {
          const busySave = r.loading === `${item.type}:save`
          const busyShare = r.loading === `${item.type}:share`
          const busy = busySave || busyShare
          return (
            <M3Div key={item.type} className="m3-doc-row">
              <M3Span className="m3-doc-icon" style={{ background: `${item.color}22`, color: item.color }}>
                {busy ? <Spinner size={18} /> : <item.icon size={20} />}
              </M3Span>
              <span style={{ flex: 1, minWidth: 0 }}>
                <M3Div style={{ fontWeight: 700 }}>{item.label}</M3Div>
                <M3Muted>{busy ? 'Generating…' : item.desc}</M3Muted>
              </span>
              <button
                type="button"
                className="m3-icon-btn m3-icon-btn--primary"
                aria-label={`Save ${item.label}`}
                disabled={r.loading !== null}
                onClick={() => void r.exportReport(item.type, 'save')}
              >
                <ArrowDownToLine size={22} />
              </button>
              <button
                type="button"
                className="m3-icon-btn"
                aria-label={`Share ${item.label}`}
                disabled={r.loading !== null}
                onClick={() => void r.exportReport(item.type, 'share')}
              >
                <Share2 size={22} />
              </button>
            </M3Div>
          )
        })}
      </M3List>

      <M3Div style={{ marginTop: 16 }}>
        <M3Div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
          <span className="m3-section-label" style={{ margin: 0 }}>Recent downloads</span>
          {r.history.length > 0 && (
            <button type="button" className="m3-btn m3-btn--ghost" style={{ width: 'auto' }} onClick={r.clearHistory}>
              <Trash2 size={16} /> Clear
            </button>
          )}
        </M3Div>
        <M3List>
          {r.history.length === 0 && <M3Div className="m3-empty">No exports yet</M3Div>}
          {r.history.map(row => (
            <M3Div key={row.id} className="m3-list-row" style={{ flexDirection: 'column', alignItems: 'stretch' }}>
              <strong>{row.typeLabel}</strong>
              <M3Muted>{row.warehouseLabel} · {new Date(row.year, row.month - 1).toLocaleString('en-IN', { month: 'long', year: 'numeric' })}</M3Muted>
              <M3Muted>{row.filename}</M3Muted>
              <M3Muted>{viaLabel(row.via)}{isNativeApp() && row.savedTo && row.via === 'saf' ? ' · on device' : ''}</M3Muted>
            </M3Div>
          ))}
        </M3List>
      </M3Div>
    </>
  )
}