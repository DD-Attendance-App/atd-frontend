import { Link, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { useAuth } from '../../../auth/AuthContext'
import { apiGet } from '../../../lib/api'
import { formatCurrency, formatDateLong } from '../../../lib/format'
import { tenantQueryKey } from '../../../lib/tenant-query'
import { useMobileChrome } from '../../integration/MobileChromeContext'
import { M3Block, M3Div, M3List, M3Muted, M3Row, M3Small } from '../../components/ui-helpers'
import { MobileErrorBlock, MobileLoadingBlock } from '../shared/mobile-states'

type Detail = {
  trip: {
    id: string
    title: string
    category: string
    location?: string | null
    start_date: string
    status: string
    employees?: { name: string; emp_code: string } | { name: string; emp_code: string }[]
  }
  funds: Array<{ id: string; amount: number; given_date: string; given_by: string }>
  lines: Array<{ id: string; amount: number; spend_date: string; description: string; category: string }>
  totals: { given: number; spent: number; balance: number }
}

function tripEmployee(trip: Detail['trip']) {
  const e = trip.employees
  if (!e) return '—'
  const one = Array.isArray(e) ? e[0] : e
  return `${one?.name ?? '—'} (${one?.emp_code ?? ''})`
}

export function ExpenseDetailMobileContent() {
  const { id } = useParams<{ id: string }>()
  const { admin, adminToken } = useAuth()

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: tenantQueryKey(admin?.company_id, 'expense', id),
    queryFn: () => apiGet<Detail>(`/api/admin/expenses/${id}`, adminToken!),
    enabled: !!adminToken && !!id,
  })

  const trip = data?.trip
  useMobileChrome({
    title: trip?.title ?? 'Expense trip',
    subtitle: trip ? `${trip.status} · ${tripEmployee(trip)}` : undefined,
    hideNav: true,
  })

  if (isLoading) return <MobileLoadingBlock />
  if (error) return <MobileErrorBlock message={(error as Error).message} onRetry={() => void refetch()} />
  if (!data) return null

  return (
    <>
      <Link to="/admin/expenses" className="m3-btn m3-btn--ghost" style={{ width: 'auto', marginBottom: 12, minHeight: 36 }}>‹ Expenses</Link>
      <M3Div className="m3-surface-card" style={{ marginBottom: 12 }}>
        <M3Muted>{formatDateLong(data.trip.start_date)}{data.trip.location ? ` · ${data.trip.location}` : ''}</M3Muted>
        <M3Row justify="space-between" style={{ marginTop: 10 }}>
          <M3Block><M3Small>Given</M3Small><strong>{formatCurrency(data.totals.given)}</strong></M3Block>
          <M3Block><M3Small>Spent</M3Small><strong>{formatCurrency(data.totals.spent)}</strong></M3Block>
          <M3Block><M3Small>Balance</M3Small><strong>{formatCurrency(data.totals.balance)}</strong></M3Block>
        </M3Row>
      </M3Div>
      <M3Small>Spend lines ({data.lines.length})</M3Small>
      <M3List style={{ marginBottom: 14 }}>
        {data.lines.map(l => (
          <M3Row key={l.id} style={{ flexDirection: 'column', alignItems: 'stretch' }}>
            <M3Row justify="space-between">
              <span style={{ fontWeight: 700 }}>{l.description}</span>
              <strong>{formatCurrency(l.amount)}</strong>
            </M3Row>
            <M3Muted>{formatDateLong(l.spend_date)} · {l.category}</M3Muted>
          </M3Row>
        ))}
        {data.lines.length === 0 && <div className="m3-empty">No spend entries yet.</div>}
      </M3List>
      <M3Small>Funds given ({data.funds.length})</M3Small>
      <M3List>
        {data.funds.map(f => (
          <M3Row key={f.id} justify="space-between">
            <M3Block>
              <div style={{ fontWeight: 600 }}>{formatCurrency(f.amount)}</div>
              <M3Muted>{formatDateLong(f.given_date)} · {f.given_by}</M3Muted>
            </M3Block>
          </M3Row>
        ))}
      </M3List>
      <M3Muted style={{ marginTop: 16 }}>Add funds and lines on desktop for full trip management.</M3Muted>
    </>
  )
}