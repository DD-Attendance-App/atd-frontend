import { Users } from 'lucide-react'
import { Alert, LoadingState, PageHeader, PageStack, PageSticky } from '../../components/ui'
import { NativePageSwitch } from '../../mobile/integration/NativePageSwitch'
import { PlatformUsersMobileContent } from '../../mobile/app/platform/PlatformUsersMobileContent'
import { usePlatformUsers } from './usePlatformUsers'

export function PlatformUsersPage() {
  return <NativePageSwitch mobile={PlatformUsersMobileContent} desktop={PlatformUsersPageDesktop} />
}

function PlatformUsersPageDesktop() {
  const u = usePlatformUsers()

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
            value={u.q}
            onChange={e => { u.setQ(e.target.value); u.setPage(0) }}
            onKeyDown={e => e.key === 'Enter' && u.refetch()}
            aria-label="Search users"
          />
          <button type="button" className="btn btn--ghost btn--sm" onClick={() => u.refetch()}>Search</button>
          <button type="button" className="btn btn--primary btn--sm" onClick={() => u.setInviteOpen(v => !v)}>
            Invite user
          </button>
        </div>
        {u.inviteOpen && (
          <form
            className="filter-row filter-row--stack"
            onSubmit={e => { e.preventDefault(); u.invite.mutate() }}
            style={{ padding: '0 16px 12px', borderBottom: '1px solid var(--hairline)' }}
          >
            <input
              type="email"
              required
              placeholder="Email"
              value={u.inviteEmail}
              onChange={e => u.setInviteEmail(e.target.value)}
            />
            <input
              placeholder="Display name (optional)"
              value={u.inviteName}
              onChange={e => u.setInviteName(e.target.value)}
            />
            <button type="submit" className="btn btn--primary btn--sm" disabled={u.invite.isPending}>
              Send invite
            </button>
            {u.inviteError && <Alert variant="danger">{u.inviteError}</Alert>}
          </form>
        )}
        <div className="panel__body table-scroll">
          {u.isLoading && <LoadingState />}
          {u.error && <Alert variant="danger">{u.error instanceof Error ? u.error.message : 'Failed to load'}</Alert>}
          {!u.isLoading && !u.error && (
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
                {u.users.length === 0 && <tr><td colSpan={4} className="empty">No users</td></tr>}
                {u.users.map(row => (
                  <tr key={row.id}>
                    <td>
                      <strong>{row.display_name || row.email}</strong>
                      <div className="text-muted" style={{ fontSize: 11 }}>{row.email}</div>
                      {row.is_super_admin && <span className="pill pill--info" style={{ marginTop: 4 }}>super admin</span>}
                    </td>
                    <td className="hide-mobile">
                      {!row.is_super_admin ? (
                        <select
                          className="field-select field-select--sm"
                          value={row.role}
                          disabled={u.mutate.isPending}
                          onChange={e => u.mutate.mutate({ id: row.id, role: e.target.value })}
                        >
                          <option value="admin">admin</option>
                          <option value="manager">manager</option>
                          <option value="viewer">viewer</option>
                        </select>
                      ) : (
                        row.role
                      )}
                    </td>
                    <td>
                      <span className={`pill pill--${row.is_active ? 'success' : 'danger'}`}>
                        {row.is_active ? 'active' : 'disabled'}
                      </span>
                    </td>
                    <td className="table-actions">
                      {!row.is_super_admin && (
                        <button
                          type="button"
                          className={`btn btn--sm ${row.is_active ? 'btn--ghost' : 'btn--primary'}`}
                          disabled={u.mutate.isPending}
                          onClick={() => u.mutate.mutate({ id: row.id, is_active: !row.is_active })}
                        >
                          {row.is_active ? 'Disable' : 'Enable'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        {u.total > u.pageSize && (
          <div className="panel__foot filter-row" style={{ justifyContent: 'space-between' }}>
            <span className="text-muted" style={{ fontSize: 12 }}>
              {u.page * u.pageSize + 1}–{Math.min((u.page + 1) * u.pageSize, u.total)} of {u.total}
            </span>
            <div style={{ display: 'flex', gap: 8 }}>
              <button type="button" className="btn btn--ghost btn--sm" disabled={u.page === 0} onClick={() => u.setPage(p => p - 1)}>Prev</button>
              <button
                type="button"
                className="btn btn--ghost btn--sm"
                disabled={(u.page + 1) * u.pageSize >= u.total}
                onClick={() => u.setPage(p => p + 1)}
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