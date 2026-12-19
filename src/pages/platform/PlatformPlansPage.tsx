import { useQuery } from '@tanstack/react-query'
import { FileKey2 } from 'lucide-react'
import { useAuth } from '../../auth/AuthContext'
import { Alert, LoadingState, PageHeader, PageStack, PageSticky } from '../../components/ui'
import { apiGet } from '../../lib/api'

type Plan = {
  code: string
  name: string
  limits_enforced?: boolean
  provisional?: boolean
  max_employees?: number | null
  max_warehouses?: number | null
}

import { NativePageSwitch } from '../../mobile/integration/NativePageSwitch'
import { PlatformPlansMobileContent } from '../../mobile/app/platform/PlatformPlansMobileContent'

export function PlatformPlansPage() {
  return <NativePageSwitch mobile={PlatformPlansMobileContent} desktop={PlatformPlansPageDesktop} />
}

function PlatformPlansPageDesktop() {
  const { adminToken } = useAuth()
  const { data, isLoading, error } = useQuery({
    queryKey: ['platform', 'plans'],
    queryFn: () => apiGet<{ plans: Plan[]; setupRequired?: boolean }>('/api/platform/plans', adminToken!),
    enabled: !!adminToken,
  })

  return (
    <PageStack variant="platform">
      <PageSticky>
        <PageHeader
          title={<> <FileKey2 size={22} style={{ verticalAlign: -4, marginRight: 8 }} />Plans</>}
          subtitle="Subscription tiers and enforcement flags (billing integration pending)"
        />
      </PageSticky>

      {data?.setupRequired && (
        <Alert variant="info">Using provisional plan list until `plans` table exists on migrated tenant DB.</Alert>
      )}

      {isLoading && <LoadingState />}
      {error && <Alert variant="danger">{error instanceof Error ? error.message : 'Failed to load'}</Alert>}

      {data && (
        <div className="kpi-grid">
          {data.plans.map(p => (
            <div key={p.code} className="panel glass-card">
              <div className="panel__body">
                <div className="kpi-card" style={{ border: 'none', boxShadow: 'none', padding: 0 }}>
                  <FileKey2 size={20} />
                  <div>
                    <div className="kpi-card__val">{p.name}</div>
                    <div className="kpi-card__lbl"><code>{p.code}</code></div>
                  </div>
                </div>
                <ul className="plan-meta">
                  <li>Limits enforced: {p.limits_enforced ? 'Yes' : 'No'}</li>
                  {p.max_employees != null && <li>Max employees: {p.max_employees}</li>}
                  {p.max_warehouses != null && <li>Max warehouses: {p.max_warehouses}</li>}
                  {p.provisional && <li className="text-warn">Provisional (schema placeholder)</li>}
                </ul>
              </div>
            </div>
          ))}
        </div>
      )}
    </PageStack>
  )
}