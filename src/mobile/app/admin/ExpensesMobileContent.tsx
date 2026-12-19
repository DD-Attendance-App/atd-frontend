import { Link } from 'react-router-dom'
import { Plus, Search } from 'lucide-react'
import { formatCurrency, formatDateLong } from '../../../lib/format'
import { tripEmployee, useAdminExpensesList } from '../../../pages/admin/expenses/useAdminExpensesList'
import { useMobileChrome } from '../../integration/MobileChromeContext'
import { M3Block, M3List, M3Muted, M3Row } from '../../components/ui-helpers'
import { MobileErrorBlock, MobileLoadingBlock } from '../shared/mobile-states'

function statusChip(status: string) {
  if (status === 'open') return 'm3-chip--warn'
  if (status === 'settled') return 'm3-chip--success'
  return 'm3-chip--muted'
}

export function ExpensesMobileContent() {
  const e = useAdminExpensesList()
  useMobileChrome({ title: 'Expenses', subtitle: e.warehouseLabel })

  if (e.isLoading) return <MobileLoadingBlock />
  if (e.error) return <MobileErrorBlock message={(e.error as Error).message} onRetry={() => void e.refetch()} />

  return (
    <>
      <M3Row gap={8} style={{ marginBottom: 12 }}>
        <Link to="/admin/expenses?create=1" className="m3-btn m3-btn--primary" style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, textDecoration: 'none' }}>
          <Plus size={18} /> New trip
        </Link>
      </M3Row>
      <div className="m3-input-row" style={{ marginBottom: 12 }}>
        <Search size={18} color="var(--m3-text-muted)" />
        <input type="search" placeholder="Search trips" value={e.search} onChange={ev => e.setSearch(ev.target.value)} aria-label="Search expenses" />
      </div>
      <M3List>
        {e.trips.map(t => {
          const emp = tripEmployee(t)
          return (
            <Link key={t.id} to={`/admin/expenses/${t.id}`} className="m3-list-row m3-list-row--tap" style={{ flexDirection: 'column', alignItems: 'stretch', textDecoration: 'none', color: 'inherit' }}>
              <M3Row justify="space-between" gap={8}>
                <M3Block style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{t.title}</div>
                  <M3Muted>{emp.name} · {formatDateLong(t.start_date)}</M3Muted>
                </M3Block>
                <span className={`m3-chip ${statusChip(t.status)}`}>{t.status}</span>
              </M3Row>
              <M3Row justify="space-between" style={{ marginTop: 8, fontSize: 'var(--m3-caption)' }}>
                <span>Balance <strong>{formatCurrency(t.totals.balance)}</strong></span>
                <span>Spent {formatCurrency(t.totals.spent)}</span>
              </M3Row>
            </Link>
          )
        })}
      </M3List>
    </>
  )
}