import { Building2, Pencil, Plus, Trash2, UserPlus, Users } from 'lucide-react'
import { Alert, LoadingState, PageHeader, PageStack, PageSticky } from '../../components/ui'
import { NativePageSwitch } from '../../mobile/integration/NativePageSwitch'
import { OrganizationMobileContent } from '../../mobile/app/admin/OrganizationMobileContent'
import { OrganizationAdminSheets } from './organization/OrganizationAdminSheets'
import { useAdminOrganization } from './organization/useAdminOrganization'

export function OrganizationPage() {
  return <NativePageSwitch mobile={OrganizationMobileContent} desktop={OrganizationPageDesktop} />
}

function OrganizationPageDesktop() {
  const o = useAdminOrganization()

  return (
    <PageStack className="org-page">
      <PageSticky>
        <PageHeader
          title="Organization"
          subtitle="Team access · warehouses · site assignments"
          actions={
            o.tab === 'team' ? (
              <button type="button" className="btn btn--primary" onClick={o.openCreateUser} disabled={o.setupRequired}>
                <UserPlus size={16} /> New user
              </button>
            ) : (
              <button type="button" className="btn btn--primary" onClick={o.openNewWarehouse} disabled={o.setupRequired}>
                <Plus size={16} /> New warehouse
              </button>
            )
          }
        />
      </PageSticky>

      {o.msg && (
        <Alert variant={/fail|error|already|Forbidden|cannot|required/i.test(o.msg) ? 'danger' : 'ok'}>{o.msg}</Alert>
      )}
      {o.setupRequired && (
        <div className="alert alert--warn">
          Run <code>docs/schema/compat-legacy-db.sql</code> in Supabase, then refresh.
        </div>
      )}
      {(o.whQ.error || o.teamQ.error) && (
        <div className="alert alert--danger">
          {(o.whQ.error as Error)?.message || (o.teamQ.error as Error)?.message}
        </div>
      )}

      <div className="org-kpis">
        <div className="kpi-card">
          <div className="kpi-card__value">{o.stats.users}</div>
          <div className="kpi-card__label">Team users</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-card__value">{o.stats.warehouses}</div>
          <div className="kpi-card__label">Active sites</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-card__value" style={{ color: o.stats.unassigned ? 'var(--tint-warn-fg)' : undefined }}>
            {o.stats.unassigned}
          </div>
          <div className="kpi-card__label">Unassigned</div>
        </div>
      </div>

      <div className="org-tabs" role="tablist">
        <button type="button" role="tab" aria-selected={o.tab === 'team'}
          className={`org-tabs__btn${o.tab === 'team' ? ' is-active' : ''}`}
          onClick={() => o.setTab('team')}>
          <Users size={16} /> Team
        </button>
        <button type="button" role="tab" aria-selected={o.tab === 'warehouses'}
          className={`org-tabs__btn${o.tab === 'warehouses' ? ' is-active' : ''}`}
          onClick={() => o.setTab('warehouses')}>
          <Building2 size={16} /> Warehouses
        </button>
      </div>

      {o.tab === 'team' && (
        <div className="panel org-panel">
          <div className="panel__head org-panel__head">
            <span>Admins & managers</span>
            <span className="org-panel__meta">{o.members.length} users</span>
          </div>
          <div className="panel__body" style={{ paddingTop: 0 }}>
            {o.teamQ.isLoading && <LoadingState label="Loading team…" rows={4} />}
            {!o.teamQ.isLoading && o.members.length === 0 && (
              <div className="empty org-empty">
                <Users size={28} style={{ opacity: 0.45, marginBottom: 8 }} />
                <div style={{ fontWeight: 800 }}>No team users yet</div>
                <div>Create an admin or manager to manage a warehouse.</div>
                <button type="button" className="btn btn--primary btn--sm" style={{ marginTop: 12 }}
                  onClick={o.openCreateUser} disabled={o.setupRequired}>
                  <UserPlus size={14} /> New user
                </button>
              </div>
            )}

            {(o.orphansQ.data?.count ?? 0) > 0 && (
              <div className="alert alert--warn" style={{ marginBottom: 12 }}>
                <div style={{ fontWeight: 700, marginBottom: 6 }}>
                  {o.orphansQ.data?.count} account hygiene issue{o.orphansQ.data!.count === 1 ? '' : 's'} (read-only)
                </div>
                <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13 }}>
                  {o.orphansQ.data!.orphans.slice(0, 8).map(row => (
                    <li key={`${row.kind}-${row.id}`}>
                      {row.email ?? row.id.slice(0, 8)} — {row.detail}
                    </li>
                  ))}
                </ul>
                {o.orphansQ.data!.count > 8 && (
                  <p style={{ margin: '8px 0 0', fontSize: 12 }}>Showing 8 of {o.orphansQ.data!.count}. Resolve in Supabase Auth / team — nothing is deleted automatically.</p>
                )}
              </div>
            )}

            <div className="org-user-list">
              {o.members.map(m => {
                const isSelf = m.id === o.admin?.id
                return (
                  <div key={m.id} className="org-user">
                    <div className="org-user__main">
                      <div className="org-user__avatar" aria-hidden>
                        {(m.display_name || m.email || '?').slice(0, 1).toUpperCase()}
                      </div>
                      <div className="org-user__info">
                        <div className="org-user__name">
                          {m.display_name || m.email || m.id.slice(0, 8)}
                          {m.is_super_admin && <span className="badge badge--muted" style={{ marginLeft: 8 }}>SUPER</span>}
                          {isSelf && <span className="badge badge--ok" style={{ marginLeft: 6 }}>You</span>}
                        </div>
                        <div className="org-user__email">{m.email || m.id}</div>
                        <div className="org-user__tags">
                          <span className="badge badge--muted">{m.role}</span>
                          {m.warehouses.length === 0 && (
                            <span className="badge badge--warn">No warehouse</span>
                          )}
                          {m.warehouses.map(w => (
                            <span key={w.warehouse_id} className="org-wh-chip">
                              {w.warehouse?.name ?? w.warehouse?.code ?? 'WH'} · {w.role}
                              <button
                                type="button"
                                className="org-wh-chip__x"
                                title="Remove assignment"
                                disabled={o.setupRequired}
                                onClick={() => o.removeAssignMut.mutate({ user_id: m.id, warehouse_id: w.warehouse_id })}
                              >
                                ×
                              </button>
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                    <div className="org-user__actions">
                      <button type="button" className="btn btn--ghost btn--sm" title="Assign warehouse"
                        disabled={o.setupRequired}
                        onClick={() => o.startAssign(m)}>
                        <Building2 size={14} />
                      </button>
                      <button type="button" className="btn btn--ghost btn--sm" title="Edit"
                        disabled={o.setupRequired}
                        onClick={() => o.openEditUser(m)}>
                        <Pencil size={14} />
                      </button>
                      <button type="button" className="btn btn--danger btn--sm" title="Delete"
                        disabled={o.setupRequired || isSelf || o.deleteUserMut.isPending}
                        onClick={() => o.deleteUser(m)}>
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      )}

      {o.tab === 'warehouses' && (
        <div className="panel org-panel">
          <div className="panel__head org-panel__head">
            <span>Warehouses / sites</span>
            <span className="org-panel__meta">{o.warehouses.length} total</span>
          </div>
          <div className="panel__body" style={{ paddingTop: 0 }}>
            {o.whQ.isLoading && <LoadingState label="Loading warehouses…" rows={3} />}
            {!o.whQ.isLoading && o.warehouses.length === 0 && (
              <div className="empty org-empty">
                <Building2 size={28} style={{ opacity: 0.45, marginBottom: 8 }} />
                <div style={{ fontWeight: 800 }}>No warehouses</div>
                <button type="button" className="btn btn--primary btn--sm" style={{ marginTop: 12 }}
                  onClick={o.openNewWarehouse}>
                  <Plus size={14} /> Add warehouse
                </button>
              </div>
            )}
            <div className="org-wh-list">
              {o.warehouses.map(w => (
                <div key={w.id} className="org-wh">
                  <div>
                    <div style={{ fontWeight: 800 }}>{w.name}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
                      {w.code}{w.address ? ` · ${w.address}` : ''}
                    </div>
                  </div>
                  <div className="org-user__actions">
                    <button type="button" className={`badge ${w.is_active ? 'badge--ok' : 'badge--danger'}`}
                      style={{ border: 'none', cursor: 'pointer' }}
                      disabled={o.setupRequired}
                      onClick={() => o.toggleWh.mutate(w)}>
                      {w.is_active ? 'Active' : 'Off'}
                    </button>
                    <button type="button" className="btn btn--ghost btn--sm"
                      onClick={() => o.openEditWarehouse(w)}>
                      <Pencil size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <OrganizationAdminSheets o={o} />
    </PageStack>
  )
}
