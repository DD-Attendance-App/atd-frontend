import { useState } from 'react'
import { Card, Notice, Section } from '../../ui/Android'
import { useQuery } from '@tanstack/react-query'
import { CalendarCheck, FileSpreadsheet, IndianRupee, Settings2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../../auth/AuthContext'
import { apiFetch, apiGet } from '../../../lib/api'
import { formatCurrency, monthLabel } from '../../../lib/format'
import { useWarehouse } from '../../../lib/warehouse'
import { adminQueryKey, androidUi } from '../../../lib/android-ui'
import {
  M3Big, M3Block, M3Caption, M3Card, M3Div, M3List, M3Money, M3Muted, M3Row, M3Small, ProgressRing,
} from '../../components/ui-helpers'
import { MobileDashboardSkeleton, MobileErrorBlock } from '../shared/mobile-states'

type Dash = {
  month: number
  year: number
  kpis: {
    totalEmp: number
    presentToday: number
    absentToday?: number
    notMarked: number
    pendingReq: number
    balanceDue: number
    payable?: number
    paid?: number
    paidPct?: number
  }
}

export function DashboardMobileContent() {
  const { admin, adminToken } = useAuth()
  const { activeWarehouseId, warehouseLabel } = useWarehouse()
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: adminQueryKey(admin, 'dashboard', activeWarehouseId),
    queryFn: ({ signal }) => {
      const qs = activeWarehouseId ? `?warehouse_id=${activeWarehouseId}` : ''
      if (androidUi() && admin?.company_id) {
        return apiFetch<Dash>(`/api/admin/dashboard${qs}`, {
          signal, token: adminToken!, headers: { 'X-Company-Id': admin.company_id },
        })
      }
      return apiGet<Dash>(`/api/admin/dashboard${qs}`, adminToken!)
    },
    enabled: !!adminToken,
    ...(androidUi() ? { staleTime: 45_000 } : {}),
  })

  const [now] = useState(() => new Date())
  const hour = now.getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'
  const k = data?.kpis
  const total = k?.totalEmp ?? 0
  const marked = total > 0 ? total - (k?.notMarked ?? total) : 0
  const pct = total ? Math.round((marked / total) * 100) : 0
  const present = k?.presentToday ?? 0
  const absent = k?.absentToday ?? Math.max(0, marked - present)
  const notMarked = k?.notMarked ?? 0
  const paidPct = k?.paidPct ?? (k?.payable ? Math.round(((k.paid ?? 0) / k.payable) * 100) : 0)

  if (isLoading && !data) return <MobileDashboardSkeleton />
  if (error && !data) {
    return <MobileErrorBlock message={(error as Error).message} />
  }

  const dateLabel = now.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })
  const displayName = admin?.display_name || admin?.email?.split('@')[0] || 'there'

  if (androidUi() && data && k) {
    return (
      <div className="at-page at-home">
        <div className="at-welcome">
          <span className="at-caption">{dateLabel}</span>
          <h1>{greeting}, {displayName}</h1>
        </div>
        {error && <Notice message="Could not refresh the overview" retry={() => void refetch()} />}
        <Card className="at-today">
          <div className="at-line">
            <h2>Today’s attendance</h2>
            <span className="at-badge">{marked} of {total} marked</span>
          </div>
          <div className="at-progress" role="progressbar" aria-label="Attendance marked" aria-valuenow={pct}>
            <span style={{ width: `${pct}%` }} />
          </div>
          <div className="at-counts">
            <span><strong>{present}</strong>Present</span>
            <span><strong>{absent}</strong>Absent</span>
            <span><strong>{notMarked}</strong>Pending</span>
          </div>
          <Link to="/admin/attendance" className="at-action at-primary">
            <CalendarCheck size={19} /> Mark attendance
          </Link>
        </Card>
        <Link className="at-card at-pay" to="/admin/salary">
          <div className="at-line">
            <h2>Payroll</h2>
            <span className="at-caption">{monthLabel(data.month, data.year)}</span>
          </div>
          <div className="at-line">
            <span className="at-money">{formatCurrency(k.balanceDue)}</span>
            <span className="at-badge">{paidPct}% paid</span>
          </div>
          <div className="at-caption">Outstanding balance</div>
          {k.payable != null && <div className="at-line at-caption">
            <span>Payable {formatCurrency(k.payable)}</span>
            {k.paid != null && <span>Paid {formatCurrency(k.paid)}</span>}
          </div>}
        </Link>
        <div className="at-grid">
          <Link to="/admin/employees" className="at-card at-tally">
            <strong>{total}</strong><span>Active employees</span>
          </Link>
          <Link to="/admin/requests" className="at-card at-tally">
            <strong>{k.pendingReq}</strong><span>Pending requests</span>
          </Link>
        </div>
        <Section title="Quick actions">
          <div className="at-shortcuts">
            <QuickLink to="/admin/attendance" icon={CalendarCheck} label="Attendance" />
            <QuickLink to="/admin/salary" icon={IndianRupee} label="Salary" />
            <QuickLink to="/admin/reports" icon={FileSpreadsheet} label="Reports" />
            <QuickLink to="/admin/settings" icon={Settings2} label="Settings" />
          </div>
        </Section>
      </div>
    )
  }

  return (
    <>
      <M3Muted>{dateLabel}</M3Muted>
      <h2 className="m3-screen-h1" style={{ marginBottom: 4 }}>{greeting}, {displayName}</h2>
      <M3Muted style={{ marginBottom: 14 }}>{warehouseLabel}</M3Muted>

      <M3Div className="m3-surface-card" style={{ display: 'flex', gap: 16, alignItems: 'center', marginBottom: 12 }}>
        <ProgressRing
          pct={pct}
          center={(
            <>
              <M3Div style={{ fontSize: '1.2rem', fontWeight: 900 }}>{marked}/{total}</M3Div>
              <M3Muted style={{ fontSize: '0.6875rem' }}>marked</M3Muted>
            </>
          )}
        />
        <M3Block style={{ flex: 1, minWidth: 0 }}>
          <M3Small style={{ marginBottom: 6 }}>Today&apos;s attendance</M3Small>
          <M3Row gap={6} wrap style={{ marginBottom: 10 }}>
            <span className="m3-chip m3-chip--success">Present {present}</span>
            {absent > 0 && <span className="m3-chip m3-chip--error">Absent {absent}</span>}
            <span className="m3-chip m3-chip--muted">Not marked {notMarked}</span>
          </M3Row>
          <Link to="/admin/attendance" className="m3-btn m3-btn--primary" style={{ textDecoration: 'none' }}>
            Mark attendance
          </Link>
        </M3Block>
      </M3Div>

      <M3Div className="m3-surface-card" style={{ marginBottom: 12 }}>
        <M3Row justify="space-between" style={{ alignItems: 'flex-start' }}>
          <M3Block>
            <M3Caption>Monthly payroll</M3Caption>
            <M3Muted>Outstanding</M3Muted>
            <M3Money>{formatCurrency(k?.balanceDue ?? 0)}</M3Money>
          </M3Block>
          <span className="m3-chip m3-chip--muted">{paidPct}% paid</span>
        </M3Row>
        <M3Div className="m3-progress" style={{ margin: '10px 0' }}>
          <span style={{ width: `${Math.min(100, paidPct)}%` }} />
        </M3Div>
        {data && (
          <M3Muted style={{ fontSize: 'var(--m3-caption)' }}>
            {monthLabel(data.month, data.year)}
            {k?.payable != null && (
              <>
                {' · '}Payable <strong>{formatCurrency(k.payable)}</strong>
                {k.paid != null && <> · Paid <strong style={{ color: 'var(--m3-success)' }}>{formatCurrency(k.paid)}</strong></>}
              </>
            )}
          </M3Muted>
        )}
      </M3Div>

      <M3Row gap={8} style={{ marginBottom: 12 }}>
        <M3Card flex={1}>
          <M3Caption>Active employees</M3Caption>
          <M3Big>{k?.totalEmp ?? '—'}</M3Big>
        </M3Card>
        <M3Card flex={1}>
          <M3Caption>Pending requests</M3Caption>
          <M3Big>{k?.pendingReq ?? 0}</M3Big>
        </M3Card>
      </M3Row>

      <M3Small>Quick actions</M3Small>
      <M3Div className="m3-quick-grid" style={{ marginTop: 8 }}>
        <QuickLink to="/admin/attendance" icon={CalendarCheck} label="Attendance" />
        <QuickLink to="/admin/salary" icon={IndianRupee} label="Salary" />
        <QuickLink to="/admin/reports" icon={FileSpreadsheet} label="Reports" />
        <QuickLink to="/admin/settings" icon={Settings2} label="Settings" />
      </M3Div>

      {k && k.pendingReq > 0 && (
        <>
          <M3Small style={{ marginTop: 14 }}>Recent requests</M3Small>
          <M3List style={{ marginTop: 8 }}>
            <M3Div className="m3-list-row">
              <M3Muted>Open requests</M3Muted>
              <Link to="/admin/requests" className="m3-link">{k.pendingReq} pending</Link>
            </M3Div>
          </M3List>
        </>
      )}
    </>
  )
}

function QuickLink({ to, icon: Icon, label }: { to: string; icon: typeof CalendarCheck; label: string }) {
  return (
    <Link to={to} className={androidUi() ? "at-shortcut" : "m3-quick-btn"} style={{ textDecoration: 'none' }}>
      <span className={androidUi() ? "at-tile" : "m3-quick-btn__icon"}><Icon size={20} /></span>
      {label}
    </Link>
  )
}
