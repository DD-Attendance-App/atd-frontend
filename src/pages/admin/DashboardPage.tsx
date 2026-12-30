import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  AlertCircle, CalendarCheck, ClipboardList, IndianRupee, Settings, Users,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../auth/AuthContext'
import { Alert, LoadingState, PageHeader, PageStack, PageSticky } from '../../components/ui'
import { apiGet } from '../../lib/api'
import { formatCurrency, formatDateRange, monthLabel } from '../../lib/format'
import { useWarehouse } from '../../lib/warehouse'
import { tenantQueryKey } from '../../lib/tenant-query'
import { NativePageSwitch } from '../../mobile/integration/NativePageSwitch'
import { DashboardMobileContent } from '../../mobile/app/admin/DashboardMobileContent'

type Dash = {
  today: string
  month: number
  year: number
  kpis: {
    totalEmp: number
    presentToday: number
    notMarked: number
    pendingReq: number
    balanceDue: number
  }
  recentRequests: Array<{
    id: string
    request_type: string
    date_from: string
    date_to?: string | null
    employees?: { name: string; emp_code: string } | { name: string; emp_code: string }[]
  }>
}

function empName(r: Dash['recentRequests'][0]) {
  const e = r.employees
  if (!e) return 'Employee'
  return Array.isArray(e) ? e[0]?.name : e.name
}

export function DashboardPage() {
  return <NativePageSwitch mobile={DashboardMobileContent} desktop={DashboardPageDesktop} />
}

function DashboardPageDesktop() {
  const { admin, adminToken } = useAuth()
  const { activeWarehouseId, warehouseLabel } = useWarehouse()
  const { data, isLoading, isFetching, isSuccess, error } = useQuery({
    queryKey: tenantQueryKey(admin?.company_id, 'dashboard', activeWarehouseId),
    queryFn: () => {
      const qs = activeWarehouseId ? `?warehouse_id=${activeWarehouseId}` : ''
      return apiGet<Dash>(`/api/admin/dashboard${qs}`, adminToken!)
    },
    enabled: !!adminToken,
  })
  const showInitialLoad = isLoading && !isSuccess

  const [now] = useState(() => new Date())
  const hour = now.getHours()
  const greeting = hour < 12 ? 'Morning' : hour < 17 ? 'Afternoon' : 'Evening'
  const k = data?.kpis

  const attendanceDone = k != null && k.notMarked === 0 && k.totalEmp > 0
  const attendanceSub = !k
    ? "Today's attendance"
    : attendanceDone
      ? 'All marked today'
      : k.notMarked === 1
        ? '1 left to mark'
        : `${k.notMarked} left to mark`

  const actions = [
    { to: '/admin/attendance', icon: CalendarCheck, label: attendanceDone ? 'Attendance' : 'Mark Attendance', sub: attendanceSub, tint: 'var(--tint-success)', fg: 'var(--tint-success-fg)' },
    { to: '/admin/salary', icon: IndianRupee, label: 'Salary Sheet', sub: data ? monthLabel(data.month, data.year) : 'This month', tint: 'var(--tint-info)', fg: 'var(--tint-info-fg)' },
    { to: '/admin/employees', icon: Users, label: 'Employees', sub: k ? `${k.totalEmp} active` : '…', tint: 'var(--tint-purple)', fg: 'var(--tint-purple-fg)' },
    { to: '/admin/requests', icon: ClipboardList, label: 'Requests', sub: k ? `${k.pendingReq} pending` : '…', tint: 'var(--tint-warn)', fg: 'var(--tint-warn-fg)' },
  ]

  const dateEyebrow = now.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })

  return (
    <PageStack>
      <PageSticky>
        <PageHeader
          eyebrow={dateEyebrow}
          title={`Good ${greeting}`}
          subtitle={
            <>
              {warehouseLabel}
              {admin?.display_name ? ` · ${admin.display_name}` : admin?.email ? ` · ${admin.email}` : null}
            </>
          }
          actions={
            attendanceDone ? (
              <Link to="/admin/attendance" className="btn btn--ghost desktop-only">
                <CalendarCheck size={16} /> View Attendance
              </Link>
            ) : (
              <Link to="/admin/attendance" className="btn btn--primary desktop-only">
                <CalendarCheck size={16} /> Mark Today
              </Link>
            )
          }
        />
      </PageSticky>

      {error && <Alert variant="danger">{(error as Error).message}</Alert>}
      {showInitialLoad && <LoadingState label="Loading dashboard…" rows={3} />}
      {isFetching && data && (
        <p className="text-muted" style={{ fontSize: '0.8125rem', margin: 0 }} role="status">Refreshing overview…</p>
      )}

      {k && (
        <div className="dash-kpi-grid">
          {[
            { label: 'Present today', value: k.presentToday, color: 'var(--tint-success-fg)' },
            { label: 'Not marked', value: k.notMarked, color: k.notMarked > 0 ? 'var(--tint-danger-fg)' : 'var(--tint-success-fg)' },
            { label: 'Pending requests', value: k.pendingReq, color: k.pendingReq > 0 ? 'var(--tint-warn-fg)' : 'var(--tint-success-fg)' },
            { label: 'Salary outstanding', value: formatCurrency(k.balanceDue), color: k.balanceDue > 0 ? 'var(--tint-danger-fg)' : 'var(--tint-success-fg)' },
          ].map(item => (
            <div key={item.label} className="dash-kpi">
              <div className="dash-kpi__label">{item.label}</div>
              <div className="dash-kpi__value" style={{ color: item.color }}>{item.value}</div>
            </div>
          ))}
        </div>
      )}

      {data && k && (
        <p className="dash-period-hint" role="note">
          Salary outstanding uses live payroll totals for {monthLabel(data.month, data.year)} — the same calculation and month as the Salary sheet when you view this month.
        </p>
      )}

      {(k?.pendingReq ?? 0) > 0 && (
        <Link to="/admin/requests" className="alert alert--warn" style={{ display: 'flex', alignItems: 'center', gap: 10, textDecoration: 'none' }}>
          <AlertCircle size={18} />
          <div style={{ flex: 1 }}>
            <div>{k!.pendingReq} pending request{k!.pendingReq > 1 ? 's' : ''} to review</div>
            <div style={{ fontSize: 11, opacity: .85, marginTop: 2 }}>Open requests →</div>
          </div>
        </Link>
      )}

      <div className="dash-grid">
        <div>
          <div style={{ fontWeight: 800, fontSize: 12, color: 'var(--text-muted)', marginBottom: 10, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            Quick Actions
          </div>
          <div className="dash-actions stagger-children">
            {actions.map(a => (
              <Link key={a.to} to={a.to} className="dash-action">
                <div className="dash-action__icon" style={{ background: a.tint, color: a.fg }}>
                  <a.icon size={20} color={a.fg} />
                </div>
                <div className="dash-action__title">{a.label}</div>
                <div className="dash-action__sub">{a.sub}</div>
              </Link>
            ))}
          </div>
          <Link to="/admin/settings" className="panel glass-card dash-settings-tile" style={{ display: 'flex', alignItems: 'center', gap: 10, padding: 14, marginTop: 12, textDecoration: 'none' }}>
            <Settings size={18} color="var(--text-muted)" />
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 800, fontSize: 14 }}>Attendance Settings</div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Custom types, OT rules, salary rules</div>
            </div>
            <span style={{ color: 'var(--gray-400)' }}>›</span>
          </Link>
        </div>

        <div className="panel glass-card">
          <div className="panel__head" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span>Pending requests</span>
            <Link to="/admin/requests" style={{ color: 'var(--green-primary)', fontSize: 12, fontWeight: 700, textDecoration: 'none', textTransform: 'none', letterSpacing: 0 }}>
              View all
            </Link>
          </div>
          <div className="panel__body" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {(data?.recentRequests?.length ?? 0) === 0 && (
              <div className="empty-state">
                <p className="empty-state__title">All caught up</p>
                <p className="empty-state__body">No pending requests right now.</p>
              </div>
            )}
            {data?.recentRequests?.map(req => (
              <div key={req.id} style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                <div>
                  <div style={{ fontWeight: 800, fontSize: 13 }}>{empName(req)}</div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                    {req.request_type.replace(/_/g, ' ')} · {formatDateRange(req.date_from, req.date_to)}
                  </div>
                </div>
                <span className="badge badge--warn">pending</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </PageStack>
  )
}
