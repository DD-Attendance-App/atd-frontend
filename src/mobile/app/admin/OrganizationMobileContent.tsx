import { Building2, Pencil, Plus, Trash2, UserPlus, Users } from 'lucide-react'
import { OrganizationAdminSheets } from '../../../pages/admin/organization/OrganizationAdminSheets'
import { useAdminOrganization } from '../../../pages/admin/organization/useAdminOrganization'
import { Spinner } from '../../../components/ui'
import { useMobileChrome } from '../../integration/MobileChromeContext'
import { M3Block, M3Card, M3Div, M3List, M3Muted, M3Row } from '../../components/ui-helpers'
import { MobileErrorBlock, MobileListSkeleton } from '../shared/mobile-states'

export function OrganizationMobileContent() {
  const o = useAdminOrganization()
  useMobileChrome({
    title: 'Company & sites',
    subtitle: `${o.stats.users} users · ${o.stats.warehouses} active sites`,
  })

  if (o.whQ.isLoading && o.teamQ.isLoading && !o.members.length && !o.warehouses.length) {
    return <MobileListSkeleton rows={4} />
  }
  if (o.whQ.error) return <MobileErrorBlock message={(o.whQ.error as Error).message} onRetry={() => void o.whQ.refetch()} />
  if (o.teamQ.error) return <MobileErrorBlock message={(o.teamQ.error as Error).message} onRetry={() => void o.teamQ.refetch()} />

  const msgOk = o.msg && !/fail|error|already|Forbidden|cannot|required|denied|lacks|P1-C07|could not/i.test(o.msg)

  return (
    <>
      {o.setupRequired && (
        <p className="m3-field-hint m3-field-hint--error" style={{ marginBottom: 12 }}>
          Workspace schema not fully migrated — run compat SQL in Supabase, then refresh.
        </p>
      )}
      {o.msg && (
        <p className={`m3-field-hint${msgOk ? ' m3-field-hint--ok' : ' m3-field-hint--error'}`} style={{ marginBottom: 8 }}>{o.msg}</p>
      )}

      <M3Row gap={8} style={{ marginBottom: 12 }}>
        <M3Card flex={1}><M3Muted>Team</M3Muted><strong style={{ fontSize: '1.25rem' }}>{o.stats.users}</strong></M3Card>
        <M3Card flex={1}><M3Muted>Sites</M3Muted><strong style={{ fontSize: '1.25rem' }}>{o.stats.warehouses}</strong></M3Card>
        <M3Card flex={1}>
          <M3Muted>Unassigned</M3Muted>
          <strong style={{ fontSize: '1.25rem', color: o.stats.unassigned ? 'var(--m3-warn)' : undefined }}>{o.stats.unassigned}</strong>
        </M3Card>
      </M3Row>

      <div className="m3-row" style={{ display: 'flex', gap: 8, marginBottom: 12 }} role="tablist">
        <button type="button" role="tab" aria-selected={o.tab === 'team'} className={`m3-btn ${o.tab === 'team' ? 'm3-btn--primary' : 'm3-btn--tonal'}`} style={{ flex: 1 }} onClick={() => o.setTab('team')}>
          <Users size={16} /> Team
        </button>
        <button type="button" role="tab" aria-selected={o.tab === 'warehouses'} className={`m3-btn ${o.tab === 'warehouses' ? 'm3-btn--primary' : 'm3-btn--tonal'}`} style={{ flex: 1 }} onClick={() => o.setTab('warehouses')}>
          <Building2 size={16} /> Sites
        </button>
      </div>

      {o.tab === 'team' && (
        <>
          <M3Row gap={8} style={{ marginBottom: 12 }}>
            <button type="button" className="m3-btn m3-btn--primary" style={{ flex: 1 }} disabled={o.setupRequired} onClick={o.openCreateUser}>
              <UserPlus size={18} /> Invite / create user
            </button>
          </M3Row>
          {o.teamQ.isLoading && !o.members.length && <MobileListSkeleton rows={3} />}
          {!o.teamQ.isLoading && o.members.length === 0 && (
            <M3Div className="m3-empty">No team users yet — add an admin or manager.</M3Div>
          )}
          <M3List>
            {o.members.map(m => {
              const isSelf = m.id === o.admin?.id
              return (
                <M3Div key={m.id} className="m3-surface-card" style={{ marginBottom: 10, padding: 12 }}>
                  <M3Row gap={10} style={{ alignItems: 'flex-start' }}>
                    <M3Div className="m3-avatar" style={{ width: 40, height: 40 }}>
                      {(m.display_name || m.email || '?').slice(0, 1).toUpperCase()}
                    </M3Div>
                    <M3Block style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 700 }}>
                        {m.display_name || m.email || m.id.slice(0, 8)}
                        {isSelf && <span className="m3-chip m3-chip--success" style={{ marginLeft: 6 }}>You</span>}
                      </div>
                      <M3Muted>{m.email}</M3Muted>
                      <M3Row gap={6} wrap style={{ marginTop: 6 }}>
                        <span className="m3-chip m3-chip--muted">{m.role}</span>
                        {m.warehouses.length === 0 && <span className="m3-chip m3-chip--warn">No site</span>}
                        {m.warehouses.map(w => (
                          <span key={w.warehouse_id} className="m3-chip m3-chip--muted" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                            {w.warehouse?.name ?? w.warehouse?.code ?? 'WH'} · {w.role}
                            <button type="button" className="m3-icon-btn" style={{ width: 22, height: 22, minHeight: 22 }} aria-label="Remove assignment" disabled={o.setupRequired} onClick={() => o.removeAssignMut.mutate({ user_id: m.id, warehouse_id: w.warehouse_id })}>×</button>
                          </span>
                        ))}
                      </M3Row>
                    </M3Block>
                  </M3Row>
                  <M3Row gap={8} style={{ marginTop: 10 }}>
                    <button type="button" className="m3-btn m3-btn--tonal" style={{ flex: 1, minHeight: 40 }} disabled={o.setupRequired} onClick={() => o.startAssign(m)}>Assign site</button>
                    <button type="button" className="m3-btn m3-btn--tonal" style={{ flex: 1, minHeight: 40 }} disabled={o.setupRequired} onClick={() => o.openEditUser(m)}><Pencil size={16} /> Edit</button>
                    <button type="button" className="m3-btn m3-btn--tonal" style={{ width: 48, minHeight: 40 }} disabled={o.setupRequired || isSelf || o.deleteUserMut.isPending} aria-label="Delete user" onClick={() => o.deleteUser(m)}>
                      {o.deleteUserMut.isPending ? <Spinner size={16} /> : <Trash2 size={16} />}
                    </button>
                  </M3Row>
                </M3Div>
              )
            })}
          </M3List>
        </>
      )}

      {o.tab === 'warehouses' && (
        <>
          <M3Row gap={8} style={{ marginBottom: 12 }}>
            <button type="button" className="m3-btn m3-btn--primary" style={{ flex: 1 }} disabled={o.setupRequired} onClick={o.openNewWarehouse}>
              <Plus size={18} /> New site
            </button>
          </M3Row>
          {o.whQ.isLoading && !o.warehouses.length && <MobileListSkeleton rows={3} />}
          {!o.whQ.isLoading && o.warehouses.length === 0 && (
            <M3Div className="m3-empty">No warehouses — add your first site.</M3Div>
          )}
          <M3List>
            {o.warehouses.map(w => (
              <M3Div key={w.id} className="m3-list-row m3-list-row--tap" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 8 }}>
                <M3Row justify="space-between" gap={8}>
                  <M3Block style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 700 }}>{w.name}</div>
                    <M3Muted>{w.code}{w.address ? ` · ${w.address}` : ''}</M3Muted>
                  </M3Block>
                  <button type="button" className={`m3-chip ${w.is_active ? 'm3-chip--success' : 'm3-chip--error'}`} style={{ border: 'none', cursor: 'pointer' }} disabled={o.setupRequired || o.toggleWh.isPending} onClick={() => o.toggleWh.mutate(w)}>
                    {w.is_active ? 'Active' : 'Off'}
                  </button>
                </M3Row>
                <button type="button" className="m3-btn m3-btn--tonal" style={{ minHeight: 40 }} onClick={() => o.openEditWarehouse(w)}><Pencil size={16} /> Edit site</button>
              </M3Div>
            ))}
          </M3List>
        </>
      )}

      <OrganizationAdminSheets o={o} />
    </>
  )
}