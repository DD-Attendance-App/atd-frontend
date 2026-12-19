import { useQuery } from '@tanstack/react-query'
import { useAuth } from '../../../auth/AuthContext'
import { apiGet } from '../../../lib/api'
import { formatCurrency, formatDateLong } from '../../../lib/format'
import { useMobileChrome } from '../../integration/MobileChromeContext'
import { M3Block, M3List, M3Muted, M3Row } from '../../components/ui-helpers'
import { MobileErrorBlock, MobileLoadingBlock } from '../shared/mobile-states'

type Trip = {
  id: string
  title: string
  status: string
  start_date: string
  totals?: { balance: number; spent: number }
}

export function EmployeeExpensesMobileContent() {
  const { empToken } = useAuth()

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['emp-expenses'],
    queryFn: () => apiGet<{ trips: Trip[] }>('/api/employee/expenses', empToken!),
    enabled: !!empToken,
  })

  useMobileChrome({ title: 'My expenses', subtitle: 'Trips and reimbursements' })

  if (isLoading) return <MobileLoadingBlock />
  if (error) return <MobileErrorBlock message={(error as Error).message} onRetry={() => void refetch()} />

  const trips = data?.trips ?? []

  return (
    <M3List>
      {trips.length === 0 && <div className="m3-empty">No expense trips assigned to you.</div>}
      {trips.map(t => (
        <div key={t.id} className="m3-list-row m3-list-row--tap" style={{ flexDirection: 'column', alignItems: 'stretch', display: 'flex' }}>
          <M3Row justify="space-between">
            <M3Block style={{ minWidth: 0, flex: 1 }}>
              <div style={{ fontWeight: 700 }}>{t.title}</div>
              <M3Muted>{formatDateLong(t.start_date)}</M3Muted>
            </M3Block>
            <span className="m3-chip m3-chip--muted">{t.status}</span>
          </M3Row>
          {t.totals && (
            <M3Muted style={{ marginTop: 6 }}>Spent {formatCurrency(t.totals.spent)} · Balance {formatCurrency(t.totals.balance)}</M3Muted>
          )}
        </div>
      ))}
      <M3Muted style={{ marginTop: 12 }}>Contact your admin to open new trips or add spends.</M3Muted>
    </M3List>
  )
}