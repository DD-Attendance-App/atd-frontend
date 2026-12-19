import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '../../auth/AuthContext'
import { apiGet, apiPatch, apiPost } from '../../lib/api'

export type PlatformUserRow = {
  id: string
  email: string
  display_name: string | null
  role: string
  is_active: boolean
  is_super_admin: boolean
  created_at: string
}

const PAGE_SIZE = 25

export function usePlatformUsers() {
  const { adminToken } = useAuth()
  const qc = useQueryClient()
  const [q, setQ] = useState('')
  const [page, setPage] = useState(0)
  const [inviteEmail, setInviteEmail] = useState('')
  const [inviteName, setInviteName] = useState('')
  const [inviteOpen, setInviteOpen] = useState(false)
  const [inviteError, setInviteError] = useState('')

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['platform', 'users', q, page],
    queryFn: () => {
      const params = new URLSearchParams({ offset: String(page * PAGE_SIZE), limit: String(PAGE_SIZE) })
      if (q.trim()) params.set('q', q.trim())
      return apiGet<{ users: PlatformUserRow[]; total: number }>(`/api/platform/users?${params}`, adminToken!)
    },
    enabled: !!adminToken,
  })

  const invite = useMutation({
    mutationFn: () =>
      apiPost<{ user: PlatformUserRow }>(
        '/api/platform/users',
        { email: inviteEmail.trim(), display_name: inviteName.trim() || undefined, role: 'admin' },
        adminToken!,
      ),
    onSuccess: () => {
      setInviteOpen(false)
      setInviteEmail('')
      setInviteName('')
      setInviteError('')
      void qc.invalidateQueries({ queryKey: ['platform', 'users'] })
    },
    onError: (err: unknown) => {
      setInviteError(err instanceof Error ? err.message : 'Invite failed')
    },
  })

  const mutate = useMutation({
    mutationFn: (p: { id: string; is_active?: boolean; role?: string }) =>
      apiPatch(`/api/platform/users/${p.id}`, { is_active: p.is_active, role: p.role }, adminToken!),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['platform', 'users'] }),
  })

  return {
    q,
    setQ,
    page,
    setPage,
    pageSize: PAGE_SIZE,
    inviteEmail,
    setInviteEmail,
    inviteName,
    setInviteName,
    inviteOpen,
    setInviteOpen,
    inviteError,
    invite,
    mutate,
    users: data?.users ?? [],
    total: data?.total ?? 0,
    isLoading,
    error,
    refetch,
  }
}