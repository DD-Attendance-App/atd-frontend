import { useState } from 'react'
import { Search, UserPlus } from 'lucide-react'
import { usePlatformUsers } from '../../../pages/platform/usePlatformUsers'
import { useMobileChrome } from '../../integration/MobileChromeContext'
import { M3Block, M3List, M3Muted, M3Row } from '../../components/ui-helpers'
import { MobileErrorBlock, MobileLoadingBlock } from '../shared/mobile-states'

export function PlatformUsersMobileContent() {
  const u = usePlatformUsers()
  const [showInvite, setShowInvite] = useState(false)
  useMobileChrome({ title: 'Users', subtitle: `${u.total} platform admins` })

  if (u.isLoading) return <MobileLoadingBlock />
  if (u.error) return <MobileErrorBlock message={u.error instanceof Error ? u.error.message : 'Failed'} onRetry={() => void u.refetch()} />

  return (
    <>
      <div className="m3-input-row" style={{ marginBottom: 12 }}>
        <Search size={18} color="var(--m3-text-muted)" />
        <input value={u.q} onChange={e => { u.setQ(e.target.value); u.setPage(0) }} placeholder="Search email or name" aria-label="Search users" />
      </div>
      <M3Row gap={8} style={{ marginBottom: 12 }}>
        <button type="button" className="m3-btn m3-btn--primary" style={{ flex: 1 }} onClick={() => setShowInvite(v => !v)}>
          <UserPlus size={18} /> Invite user
        </button>
      </M3Row>
      {showInvite && (
        <form className="m3-surface-card" style={{ marginBottom: 12, padding: 12, display: 'grid', gap: 8 }}
          onSubmit={e => { e.preventDefault(); u.invite.mutate() }}>
          <InviteField label="Email" type="email" required value={u.inviteEmail} onChange={u.setInviteEmail} />
          <InviteField label="Display name" value={u.inviteName} onChange={u.setInviteName} />
          {u.inviteError && <p className="m3-field-hint m3-field-hint--error">{u.inviteError}</p>}
          <button type="submit" className="m3-btn m3-btn--primary" disabled={u.invite.isPending}>{u.invite.isPending ? 'Sending…' : 'Send invite'}</button>
        </form>
      )}
      <M3List>
        {u.users.map(row => (
          <M3DivRow key={row.id} row={row} u={u} />
        ))}
      </M3List>
    </>
  )
}

function InviteField({ label, value, onChange, type = 'text', required }: { label: string; value: string; onChange: (v: string) => void; type?: string; required?: boolean }) {
  return (
    <div className="m3-field">
      <label>{label}</label>
      <div className="m3-input-row"><input type={type} required={required} value={value} onChange={e => onChange(e.target.value)} /></div>
    </div>
  )
}

function M3DivRow({ row, u }: { row: ReturnType<typeof usePlatformUsers>['users'][number]; u: ReturnType<typeof usePlatformUsers> }) {
  return (
    <M3Row key={row.id} style={{ flexDirection: 'column', alignItems: 'stretch', gap: 8, marginBottom: 10 }}>
      <M3Row gap={8}>
        <M3Block style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontWeight: 700 }}>{row.display_name || row.email}</div>
          <M3Muted>{row.role}{row.is_super_admin ? ' · super' : ''}</M3Muted>
        </M3Block>
        <span className={`m3-chip ${row.is_active ? 'm3-chip--success' : 'm3-chip--muted'}`}>{row.is_active ? 'Active' : 'Inactive'}</span>
      </M3Row>
      <M3Row gap={8}>
        <button type="button" className="m3-btn m3-btn--tonal" style={{ flex: 1, minHeight: 40 }} disabled={u.mutate.isPending || row.is_super_admin}
          onClick={() => u.mutate.mutate({ id: row.id, is_active: !row.is_active })}>
          {row.is_active ? 'Disable' : 'Enable'}
        </button>
        {row.role !== 'admin' && !row.is_super_admin && (
          <button type="button" className="m3-btn m3-btn--tonal" style={{ flex: 1, minHeight: 40 }} disabled={u.mutate.isPending}
            onClick={() => u.mutate.mutate({ id: row.id, role: 'admin' })}>Make admin</button>
        )}
      </M3Row>
    </M3Row>
  )
}