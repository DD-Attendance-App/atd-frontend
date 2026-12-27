import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '../auth/AuthContext'
import { apiGet, apiPost } from '../lib/api'
import { employeeQueryKey, tenantQueryKey } from '../lib/tenant-query'

export type AppNotification = {
  id: string
  type: string
  title: string
  body: string
  read_at: string | null
  created_at: string
  payload?: Record<string, unknown>
}

export function useAdminNotifications() {
  const { adminToken, admin } = useAuth()
  const qc = useQueryClient()
  const q = useQuery({
    queryKey: tenantQueryKey(admin?.company_id, 'notifications'),
    queryFn: () => apiGet<{ notifications: AppNotification[]; unread: number }>(
      '/api/admin/notifications', adminToken!,
    ),
    enabled: !!adminToken && !!admin?.company_id,
    refetchInterval: 120_000,
  })
  const markRead = useMutation({
    mutationFn: (ids?: string[]) => apiPost('/api/admin/notifications/read', { ids }, adminToken!),
    onSuccess: () => qc.invalidateQueries({ queryKey: tenantQueryKey(admin?.company_id, 'notifications') }),
  })
  return { ...q, markRead, unread: q.data?.unread ?? 0, notifications: q.data?.notifications ?? [] }
}

export function useEmployeeNotifications() {
  const { empToken, employee } = useAuth()
  const qc = useQueryClient()
  const q = useQuery({
    queryKey: employeeQueryKey(employee?.id, 'notifications'),
    queryFn: () => apiGet<{ notifications: AppNotification[]; unread: number }>(
      '/api/employee/notifications', empToken!,
    ),
    enabled: !!empToken && !!employee?.id,
    refetchInterval: 120_000,
  })
  const markRead = useMutation({
    mutationFn: (ids?: string[]) => apiPost('/api/employee/notifications/read', { ids }, empToken!),
    onSuccess: () => qc.invalidateQueries({ queryKey: employeeQueryKey(employee?.id, 'notifications') }),
  })
  return { ...q, markRead, unread: q.data?.unread ?? 0, notifications: q.data?.notifications ?? [] }
}
