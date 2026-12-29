import { useState } from 'react'
import { useAdminNotifications, useEmployeeNotifications } from '../../../hooks/useNotifications'

export function AttendanceNotifications({ employee = false }: { employee?: boolean }) {
  const [open, setOpen] = useState(false)
  return (
    <details className="m3-surface-card" onToggle={event => setOpen(event.currentTarget.open)}>
      <summary>Notifications</summary>
      {open && (employee ? <EmployeeInbox /> : <AdminInbox />)}
    </details>
  )
}

function EmployeeInbox() {
  return <Inbox data={useEmployeeNotifications(true)} />
}

function AdminInbox() {
  return <Inbox data={useAdminNotifications(true)} />
}

function Inbox({ data }: { data: ReturnType<typeof useAdminNotifications> }) {
  return (
    <div>
      {data.isLoading && <p role="status">Loading notifications...</p>}
      {data.error && <button type="button" onClick={() => void data.refetch()}>Retry notifications</button>}
      {data.isSuccess && !data.notifications.length && <p>No notifications</p>}
      {data.notifications.map(item => (
        <p key={item.id}>
          <strong>{item.title}</strong><br />{item.body}<br />
          <small>{new Date(item.created_at).toLocaleString()}</small>
        </p>
      ))}
      {data.unread > 0 && <button type="button" className="m3-btn m3-btn--tonal"
        disabled={data.markRead.isPending} onClick={() => data.markRead.mutate(undefined)}>Mark all read</button>}
      {data.markRead.isError && <p role="alert">Could not update read status.</p>}
    </div>
  )
}
