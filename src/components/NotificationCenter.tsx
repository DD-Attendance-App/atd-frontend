import { Bell } from 'lucide-react'
import { useState } from 'react'
import { useAdminNotifications, useEmployeeNotifications } from '../hooks/useNotifications'
import { useModalNativeBack } from '../hooks/useModalNativeBack'

function NotificationList({
  notifications,
  onMarkAll,
}: {
  notifications: Array<{ id: string; title: string; body: string; created_at: string; read_at: string | null }>
  onMarkAll: () => void
}) {
  return (
    <div className="panel glass-card" style={{ padding: 12, boxShadow: '0 8px 24px rgba(0,0,0,.12)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
        <strong>Notifications</strong>
        <button type="button" className="btn btn--ghost btn--sm" onClick={onMarkAll}>Mark all read</button>
      </div>
      <div style={{ display: 'grid', gap: 8, maxHeight: 320, overflow: 'auto' }}>
        {notifications.length === 0 && <p className="empty">No notifications</p>}
        {notifications.map(n => (
          <div key={n.id} style={{ opacity: n.read_at ? 0.65 : 1, fontSize: 13 }}>
            <div style={{ fontWeight: 800 }}>{n.title}</div>
            <div style={{ color: 'var(--text-muted)' }}>{n.body}</div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{new Date(n.created_at).toLocaleString()}</div>
          </div>
        ))}
      </div>
    </div>
  )
}

export function AdminNotificationBell() {
  const { notifications, unread, markRead } = useAdminNotifications()
  const [open, setOpen] = useState(false)
  useModalNativeBack(open, () => setOpen(false))

  return (
    <div style={{ position: 'relative' }}>
      <button type="button" className="btn btn--ghost btn--sm" aria-label="Notifications" onClick={() => setOpen(v => !v)}>
        <Bell size={16} />
        {unread > 0 && <span className="badge badge--warn" style={{ marginLeft: 4 }}>{unread}</span>}
      </button>
      {open && (
        <div style={{ position: 'absolute', right: 0, top: '110%', zIndex: 40, width: 320, maxWidth: '90vw' }}>
          <NotificationList
            notifications={notifications}
            onMarkAll={() => { markRead.mutate(undefined); setOpen(false) }}
          />
        </div>
      )}
    </div>
  )
}

export function EmployeeNotificationBell() {
  const { notifications, unread, markRead } = useEmployeeNotifications()
  const [open, setOpen] = useState(false)
  useModalNativeBack(open, () => setOpen(false))

  return (
    <div style={{ position: 'relative' }}>
      <button type="button" className="btn btn--ghost btn--sm" aria-label="Notifications" onClick={() => setOpen(v => !v)}>
        <Bell size={16} />
        {unread > 0 && <span className="badge badge--warn" style={{ marginLeft: 4 }}>{unread}</span>}
      </button>
      {open && (
        <div style={{ position: 'absolute', right: 0, top: '110%', zIndex: 40, width: 320, maxWidth: '90vw' }}>
          <NotificationList
            notifications={notifications}
            onMarkAll={() => { markRead.mutate(undefined); setOpen(false) }}
          />
        </div>
      )}
    </div>
  )
}
