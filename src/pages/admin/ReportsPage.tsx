import { useState } from 'react'
import {
  Calendar, Download, FileSpreadsheet, IndianRupee, Settings2, Wallet,
} from 'lucide-react'
import { useAuth } from '../../auth/AuthContext'
import { ProcessOverlay, Spinner } from '../../components/ui'
import { ApiError } from '../../lib/api'
import { useWarehouse } from '../../lib/warehouse'

const REPORTS = [
  { type: 'salary', label: 'Salary sheet', desc: 'Payable, advances, bank details', icon: Wallet, color: '#00A651' },
  { type: 'attendance', label: 'Attendance report', desc: 'Day grid + salary + advances + bank (Excel)', icon: Calendar, color: '#2563EB' },
  { type: 'amounts', label: 'Day amounts', desc: 'Per-day value from custom types', icon: IndianRupee, color: '#0891B2' },
  { type: 'advances', label: 'Advances register', desc: 'Advance payments & status', icon: FileSpreadsheet, color: '#7C3AED' },
  { type: 'settings', label: 'Attendance types', desc: 'Custom codes & calc rules', icon: Settings2, color: '#D97706' },
  { type: 'full', label: 'Full pack', desc: 'Attendance + Salary + Advances + Bank', icon: Download, color: '#94A3B8' },
]

export function ReportsPage() {
  const { adminToken } = useAuth()
  const { warehouses, activeWarehouseId, warehouseLabel, setActiveWarehouseId } = useWarehouse()
  const [month, setMonth] = useState(() => new Date().getMonth() + 1)
  const [year, setYear] = useState(() => new Date().getFullYear())
  const [loading, setLoading] = useState<string | null>(null)
  const [msg, setMsg] = useState('')

  async function exportReport(type: string) {
    setLoading(type)
    setMsg('')
    try {
      const qs = new URLSearchParams({ type, month: String(month), year: String(year) })
      if (activeWarehouseId) qs.set('warehouse_id', activeWarehouseId)
      const res = await fetch(`/api/admin/reports?${qs}`, {
        headers: adminToken ? { Authorization: `Bearer ${adminToken}` } : undefined,
      })
      if (!res.ok) {
        const d = await res.json().catch(() => ({}))
        throw new ApiError(d.error ?? 'Export failed', res.status)
      }
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      const cd = res.headers.get('Content-Disposition') ?? ''
      a.download = cd.match(/filename="(.+)"/)?.[1] ?? `DDW_${type}_${year}_${month}.xlsx`
      a.href = url
      document.body.appendChild(a)
      a.click()
      a.remove()
      URL.revokeObjectURL(url)
      setMsg('Downloaded')
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Export failed')
    } finally {
      setLoading(null)
      setTimeout(() => setMsg(''), 2500)
    }
  }

  const years = [year - 1, year, year + 1]
  const months = Array.from({ length: 12 }, (_, i) => i + 1)

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="page-head">
        <div>
          <h1>Reports</h1>
          <p>Excel for <strong>{warehouseLabel}</strong> — attendance, salary, advances & bank</p>
        </div>
      </div>

      <div className="panel">
        <div className="panel__head">Filters</div>
        <div className="panel__body" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 12 }}>
          <div className="field">
            <label>Warehouse</label>
            <select value={activeWarehouseId ?? ''} onChange={e => setActiveWarehouseId(e.target.value || null)}>
              {warehouses.map(w => (
                <option key={w.id} value={w.id}>{w.name} ({w.code})</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>Month</label>
            <select value={month} onChange={e => setMonth(Number(e.target.value))}>
              {months.map(m => (
                <option key={m} value={m}>
                  {new Date(2024, m - 1).toLocaleString('en', { month: 'long' })}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>Year</label>
            <select value={year} onChange={e => setYear(Number(e.target.value))}>
              {years.map(y => <option key={y} value={y}>{y}</option>)}
            </select>
          </div>
        </div>
      </div>

      {msg && (
        <div className={`alert ${msg === 'Downloaded' ? 'alert--ok' : 'alert--danger'}`}>{msg}</div>
      )}

      <div className="stagger" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 12 }}>
        {REPORTS.map(({ type, label, desc, icon: Icon, color }) => (
          <button
            key={type}
            type="button"
            className="panel"
            disabled={loading !== null}
            onClick={() => exportReport(type)}
            style={{
              padding: 16, textAlign: 'left', cursor: loading ? 'wait' : 'pointer',
              border: '1px solid var(--border)', width: '100%',
            }}
          >
            <div style={{
              width: 40, height: 40, borderRadius: 12, marginBottom: 12,
              background: `${color}22`, color, display: 'grid', placeItems: 'center',
            }}>
              {loading === type ? <Spinner size={18} /> : <Icon size={20} />}
            </div>
            <div style={{ fontWeight: 800, fontSize: 15, color: 'var(--text)' }}>{label}</div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4, marginBottom: 12 }}>{desc}</div>
            <div style={{ fontSize: 12, fontWeight: 800, color: 'var(--green-primary)' }}>
              {loading === type ? 'Exporting…' : 'Download Excel'}
            </div>
          </button>
        ))}
      </div>

      <ProcessOverlay show={loading !== null} label="Preparing export…" />
    </div>
  )
}
