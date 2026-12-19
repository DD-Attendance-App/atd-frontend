import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Users } from 'lucide-react'
import { useState } from 'react'
import { useAuth } from '../../auth/AuthContext'
import { Alert, LoadingState, PageHeader, PageStack, PageSticky } from '../../components/ui'
import { apiGet, apiPatch, apiPost } from '../../lib/api'

type UserRow = {
  id: string
  email: string
  display_name: string | null
  role: string
  is_active: boolean
  is_super_admin: boolean
  created_at: string
}

import { NativePageSwitch } from '../../mobile/integration/NativePageSwitch'
import { PlatformUsersMobileContent } from '../../mobile/app/platform/PlatformUsersMobileContent'

export function PlatformUsersPage() {
  return <NativePageSwitch mobile={PlatformUsersMobileContent} desktop={PlatformUsersPageDesktop} />
}

function PlatformUsersPageDesktop() {
  const { adminToken } = useAuth()
  const qc = useQueryClient()
  const [q, setQ] = useState('')
  const [page, setPage] = useState(0)
  const pageSize = 25
  const [inviteEmail, setInviteEmail] = useState('')
  const [inviteName, setInviteName] = useState('')
  const [inviteOpen, setInviteOpen] = useState(false)
  const [inviteError, setInviteError] = useState('')

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['platform', 'users', q, page],
    queryFn: () => {
      const params = new URLSearchParams({ offset: String(page * pageSize), limit: String(pageSize) })
      if (q.trim()) params.set('q', q.trim())
      return apiGet<{ users: UserRow[]; total: number }>(`/api/platform/users?${params}`, adminToken!)
    },
    enabled: !!adminToken,
  })

  const invite = useMutation({
    mutationFn: () =>
      apiPost<{ user: UserRow }>(
        '/api/platform/users',
        { email: inviteEmail.trim(), display_name: inviteName.trim() || undefined, role: 'admin' },
        adminToken!,
      ),
    onSuccess: () => {
      setInviteOpen(false)
      setInviteEmail('')
      setInviteName('')
      setInviteError('')
      qc.invalidateQueries({ queryKey: ['platform', 'users'] })
    },
    onError: (err: unknown) => {
      setInviteError(err instanceof Error ? err.message : 'Invite failed')
    },
  })

  const mutate = useMutation({
    mutationFn: (p: { id: string; is_active?: boolean; role?: string }) =>
      apiPatch(`/api/platform/users/${p.id}`, { is_active: p.is_active, role: p.role }, adminToken!),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['platform', 'users'] }),
  })

  return (
    <PageStack variant="platform">
      <PageSticky>
        <PageHeader
          title={<> <Users size={22} style={{ verticalAlign: -4, marginRight: 8 }} />Users</>}
          subtitle="Administrator accounts across the platform"
        />
      </PageSticky>

      <div className="panel glass-card">
        <div className="panel__head filter-row">
          <input
            className="filter-row__search"
            placeholder="Search email or name…"
            value={q}
            onChange={e => { setQ(e.target.value); setPage(0) }}
            onKeyDown={e => e.key === 'Enter' && refetch()}
            aria-label="Search users"
          />
          <button type="button" className="btn btn--ghost btn--sm" onClick={() => refetch()}>Search</button>
          <button type="button" className="btn btn--primary btn--sm" onClick={() => setInviteOpen(v => !v)}>
            Invite user
          </button>
        </div>
        {inviteOpen && (
          <form
            className="filter-row filter-row--stack"
            onSubmit={e => { e.preventDefault(); invite.mutate() }}
            style={{ padding: '0 16px 12px', borderBottom: '1px solid var(--hairline)' }}
          >
            <input
              type="email"
              required
              placeholder="Email"
              value={inviteEmail}
              onChange={e => setInviteEmail(e.target.value)}
            />
            <input
              placeholder="Display name (optional)"
              value={inviteName}
              onChange={e => setInviteName(e.target.value)}
            />
            <button type="submit" className="btn btn--primary btn--sm" disabled={invite.isPending}>
              Send invite
            </button>
            {inviteError && <Alert variant="danger">{inviteError}</Alert>}
          </form>
        )}
        <div className="panel__body table-scroll">
          {isLoading && <LoadingState />}
          {error && <Alert variant="danger">{error instanceof Error ? error.message : 'Failed to load'}</Alert>}
          {data && (
            <table className="data-table">
              <thead>
                <tr>
                  <th>User</th>
                  <th className="hide-mobile">Role</th>
                  <th>Status</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {data.users.length === 0 && <tr><td colSpan={4} className="empty">No users</td></tr>}
                {data.users.map(u => (
                  <tr key={u.id}>
                    <td>
                      <strong>{u.display_name || u.email}</strong>
                      <div className="text-muted" style={{ fontSize: 11 }}>{u.email}</div>
                      {u.is_super_admin && <span className="pill pill--info" style={{ marginTop: 4 }}>super admin</span>}
                    </td>
                    <td className="hide-mobile">
                      {!u.is_super_admin ? (
                        <select
                          className="field-select field-select--sm"
                          value={u.role}
                          disabled={mutate.isPending}
                          onChange={e => mutate.mutate({ id: u.id, role: e.target.value })}
                        >
                          <option value="admin">admin</option>
                          <option value="manager">manager</option>
                          <option value="viewer">viewer</option>
                        </select>
                      ) : (
                        u.role
                      )}
                    </td>
                    <td>
                      <span className={`pill pill--${u.is_active ? 'success' : 'danger'}`}>
                        {u.is_active ? 'active' : 'disabled'}
                      </span>
                    </td>
                    <td className="table-actions">
                      {!u.is_super_admin && (
                        <button
                          type="button"
                          className={`btn btn--sm ${u.is_active ? 'btn--ghost' : 'btn--primary'}`}
                          disabled={mutate.isPending}
                          onClick={() => mutate.mutate({ id: u.id, is_active: !u.is_active })}
                        >
                          {u.is_active ? 'Disable' : 'Enable'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        {data && data.total > pageSize && (
          <div className="panel__foot filter-row" style={{ justifyContent: 'space-between' }}>
            <span className="text-muted" style={{ fontSize: 12 }}>
              {page * pageSize + 1}–{Math.min((page + 1) * pageSize, data.total)} of {data.total}
            </span>
            <div style={{ display: 'flex', gap: 8 }}>
              <button type="button" className="btn btn--ghost btn--sm" disabled={page === 0} onClick={() => setPage(p => p - 1)}>Prev</button>
              <button
                type="button"
                className="btn btn--ghost btn--sm"
                disabled={(page + 1) * pageSize >= data.total}
                onClick={() => setPage(p => p + 1)}
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </PageStack>
  )
}