import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Search } from 'lucide-react'
import { useAuth } from '../../../auth/AuthContext'
import { apiGet } from '../../../lib/api'
import { useMobileChrome } from '../../integration/MobileChromeContext'
import { M3Block, M3List, M3Muted, M3Row } from '../../components/ui-helpers'
import { MobileErrorBlock, MobileLoadingBlock } from '../shared/mobile-states'

type UserRow = {
  id: string
  email: string
  display_name: string | null
  role: string
  is_active: boolean
}

export function PlatformUsersMobileContent() {
  const { adminToken } = useAuth()
  const [q, setQ] = useState('')

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['platform', 'users', q, 0],
    queryFn: () => {
      const params = new URLSearchParams({ offset: '0', limit: '50' })
      if (q.trim()) params.set('q', q.trim())
      return apiGet<{ users: UserRow[]; total: number }>(`/api/platform/users?${params}`, adminToken!)
    },
    enabled: !!adminToken,
  })

  useMobileChrome({ title: 'Users', subtitle: `${data?.total ?? 0} platform admins` })

  if (isLoading) return <MobileLoadingBlock />
  if (error) return <MobileErrorBlock message={error instanceof Error ? error.message : 'Failed'} onRetry={() => void refetch()} />

  return (
    <>
      <div className="m3-input-row" style={{ marginBottom: 12 }}>
        <Search size={18} color="var(--m3-text-muted)" />
        <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search email or name" aria-label="Search users" />
      </div>
      <M3Muted style={{ marginBottom: 8 }}>Invite and role changes on desktop platform console.</M3Muted>
      <M3List>
        {(data?.users ?? []).map(u => (
          <M3Row key={u.id} gap={8}>
            <M3Block style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontWeight: 700 }}>{u.display_name || u.email}</div>
              <M3Muted>{u.role}{!u.is_active ? ' · inactive' : ''}</M3Muted>
            </M3Block>
          </M3Row>
        ))}
      </M3List>
    </>
  )
}