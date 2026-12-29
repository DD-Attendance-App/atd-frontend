import { useEffect, useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '../../../auth/AuthContext'
import { useModalNativeBack } from '../../../hooks/useModalNativeBack'
import { apiDelete, apiFetch, apiGet, apiPatch, apiPost } from '../../../lib/api'
import { humanizeApiError } from '../../../lib/humanize-api-error'
import { invalidateAfterWarehouse } from '../../../lib/invalidate'
import { tenantQueryKey } from '../../../lib/tenant-query'
import { adminQueryKey } from '../../../lib/android-ui'

export type OrgWarehouse = {
  id: string
  code: string
  name: string
  address?: string | null
  is_active: boolean
}

export type OrgMember = {
  id: string
  role: string
  display_name?: string | null
  email?: string | null
  is_super_admin?: boolean
  warehouses: {
    warehouse_id: string
    role: string
    warehouse: { id: string; name: string; code: string } | null
  }[]
}

export const WH_ROLES = ['owner', 'admin', 'manager', 'viewer'] as const
export const PROFILE_ROLES = ['admin', 'manager', 'viewer'] as const

export type OrgUserForm = {
  email: string
  password: string
  display_name: string
  role: string
  warehouse_id: string
  warehouse_role: string
}

export const EMPTY_ORG_USER: OrgUserForm = {
  email: '',
  password: '',
  display_name: '',
  role: 'manager',
  warehouse_id: '',
  warehouse_role: 'manager',
}

export function useAdminOrganization() {
  const { admin, adminToken } = useAuth()
  const qc = useQueryClient()
  const [tab, setTab] = useState<'team' | 'warehouses'>('team')
  const [msg, setMsg] = useState('')
  const [userModal, setUserModal] = useState<'create' | 'edit' | null>(null)
  const [userModalError, setUserModalError] = useState('')
  const [editing, setEditing] = useState<OrgMember | null>(null)
  const [userForm, setUserForm] = useState<OrgUserForm>(EMPTY_ORG_USER)
  const [showPw, setShowPw] = useState(false)
  const [whForm, setWhForm] = useState({ code: '', name: '', address: '' })
  const [whModal, setWhModal] = useState(false)
  const [editWh, setEditWh] = useState<OrgWarehouse | null>(null)
  const [assignFor, setAssignFor] = useState<OrgMember | null>(null)
  const [assignRole, setAssignRole] = useState('manager')
  const [assignWh, setAssignWh] = useState('')

  const whQ = useQuery({
    queryKey: adminQueryKey(admin, 'warehouses'),
    queryFn: () => apiGet<{ warehouses: OrgWarehouse[]; setupRequired?: boolean }>(
      '/api/admin/warehouses',
      adminToken!,
    ),
    enabled: !!adminToken,
  })

  const teamQ = useQuery({
    queryKey: adminQueryKey(admin, 'team'),
    queryFn: () => apiGet<{ members: OrgMember[]; setupRequired?: boolean }>(
      '/api/admin/team',
      adminToken!,
    ),
    enabled: !!adminToken,
  })

  const orphansQ = useQuery({
    queryKey: adminQueryKey(admin, 'team-auth-orphans'),
    queryFn: () => apiGet<{
      orphans: { id: string; email: string | null; display_name: string | null; kind: string; detail: string }[]
      count: number
      read_only: boolean
    }>('/api/admin/team/auth-orphans', adminToken!),
    enabled: !!adminToken && (admin?.permissions ?? []).includes('users:manage'),
  })

  const warehouses = whQ.data?.warehouses ?? []
  const members = teamQ.data?.members ?? []
  const setupRequired = Boolean(whQ.data?.setupRequired || teamQ.data?.setupRequired)

  const stats = useMemo(() => ({
    warehouses: warehouses.filter(w => w.is_active).length,
    users: members.length,
    unassigned: members.filter(m => m.warehouses.length === 0).length,
  }), [warehouses, members])

  useEffect(() => {
    if (!assignWh && warehouses[0]?.id) setAssignWh(warehouses[0].id)
  }, [warehouses, assignWh])

  function flash(text: string) {
    setMsg(text)
    setTimeout(() => setMsg(''), 4000)
  }

  function openCreateUser() {
    setEditing(null)
    setUserForm({ ...EMPTY_ORG_USER, warehouse_id: warehouses[0]?.id ?? '' })
    setShowPw(false)
    setUserModalError('')
    setUserModal('create')
  }

  function openEditUser(m: OrgMember) {
    setEditing(m)
    setUserForm({
      email: m.email ?? '',
      password: '',
      display_name: m.display_name ?? '',
      role: PROFILE_ROLES.includes(m.role as typeof PROFILE_ROLES[number]) ? m.role : 'admin',
      warehouse_id: '',
      warehouse_role: 'manager',
    })
    setShowPw(false)
    setUserModalError('')
    setUserModal('edit')
  }

  function closeUserModal() {
    setUserModal(null)
    setEditing(null)
    setUserForm(EMPTY_ORG_USER)
    setUserModalError('')
  }

  const orgModalOpen = !!(userModal || assignFor || whModal || editWh)
  const userFormDirty = !!userModal && (
    userForm.email.trim() !== ''
    || userForm.password !== ''
    || userForm.display_name.trim() !== ''
    || userForm.role !== EMPTY_ORG_USER.role
  )
  const whFormDirty = whModal && (whForm.code.trim() || whForm.name.trim() || whForm.address.trim())

  function closeTopOrgModal() {
    if (userModal) closeUserModal()
    else if (assignFor) setAssignFor(null)
    else if (whModal) {
      setWhModal(false)
      setWhForm({ code: '', name: '', address: '' })
    } else if (editWh) setEditWh(null)
  }

  useModalNativeBack(orgModalOpen, closeTopOrgModal, {
    dirty: Boolean(userFormDirty || (editWh && whFormDirty)),
  })

  const createUserMut = useMutation({
    mutationFn: () => apiPost('/api/admin/team/users', {
      email: userForm.email.trim(),
      password: userForm.password,
      display_name: userForm.display_name.trim() || null,
      role: userForm.role,
      warehouse_id: userForm.warehouse_id || null,
      warehouse_role: userForm.warehouse_role,
    }, adminToken!),
    onSuccess: () => {
      closeUserModal()
      flash('User created — they can sign in now')
      void qc.invalidateQueries({ queryKey: tenantQueryKey(admin?.company_id, 'team') })
    },
    onError: (e: Error) => {
      setUserModalError(humanizeApiError(e.message))
    },
  })

  const editUserMut = useMutation({
    mutationFn: () => {
      const body: Record<string, unknown> = {
        display_name: userForm.display_name.trim() || null,
        role: userForm.role,
      }
      if (userForm.password.trim().length >= 6) body.password = userForm.password
      return apiPatch(`/api/admin/team/users/${editing!.id}`, body, adminToken!)
    },
    onSuccess: () => {
      closeUserModal()
      flash('User updated')
      void qc.invalidateQueries({ queryKey: tenantQueryKey(admin?.company_id, 'team') })
    },
    onError: (e: Error) => {
      setUserModalError(humanizeApiError(e.message))
    },
  })

  const deleteUserMut = useMutation({
    mutationFn: (id: string) => apiDelete(`/api/admin/team/users/${id}`, adminToken!),
    onSuccess: () => {
      flash('User deleted')
      void qc.invalidateQueries({ queryKey: tenantQueryKey(admin?.company_id, 'team') })
    },
    onError: (e: Error) => flash(e.message),
  })

  const assignMut = useMutation({
    mutationFn: () => apiPost('/api/admin/team', {
      user_id: assignFor!.id,
      warehouse_id: assignWh,
      role: assignRole,
    }, adminToken!),
    onSuccess: () => {
      setAssignFor(null)
      flash('Warehouse assigned')
      void qc.invalidateQueries({ queryKey: tenantQueryKey(admin?.company_id, 'team') })
    },
    onError: (e: Error) => flash(e.message),
  })

  const removeAssignMut = useMutation({
    mutationFn: (p: { user_id: string; warehouse_id: string }) =>
      apiFetch('/api/admin/team', {
        method: 'DELETE',
        token: adminToken!,
        body: JSON.stringify(p),
      }),
    onSuccess: () => {
      flash('Assignment removed')
      void qc.invalidateQueries({ queryKey: tenantQueryKey(admin?.company_id, 'team') })
    },
    onError: (e: Error) => flash(e.message),
  })

  const createWh = useMutation({
    mutationFn: () => apiPost('/api/admin/warehouses', whForm, adminToken!),
    onSuccess: () => {
      setWhForm({ code: '', name: '', address: '' })
      setWhModal(false)
      flash('Warehouse created')
      void invalidateAfterWarehouse(qc, admin?.company_id)
    },
    onError: (e: Error) => flash(e.message),
  })

  const saveWh = useMutation({
    mutationFn: () => apiPatch(`/api/admin/warehouses/${editWh!.id}`, {
      name: whForm.name,
      address: whForm.address || null,
    }, adminToken!),
    onSuccess: () => {
      setEditWh(null)
      setWhForm({ code: '', name: '', address: '' })
      flash('Warehouse updated')
      void invalidateAfterWarehouse(qc, admin?.company_id)
    },
    onError: (e: Error) => flash(e.message),
  })

  const toggleWh = useMutation({
    mutationFn: (w: OrgWarehouse) =>
      apiPatch(`/api/admin/warehouses/${w.id}`, { is_active: !w.is_active }, adminToken!),
    onSuccess: () => { void invalidateAfterWarehouse(qc, admin?.company_id) },
    onError: (e: Error) => flash(e.message),
  })

  const busy = createUserMut.isPending || editUserMut.isPending || createWh.isPending || saveWh.isPending

  function openNewWarehouse() {
    setWhForm({ code: '', name: '', address: '' })
    setWhModal(true)
  }

  function openEditWarehouse(w: OrgWarehouse) {
    setEditWh(w)
    setWhForm({ code: w.code, name: w.name, address: w.address ?? '' })
  }

  function startAssign(m: OrgMember) {
    setAssignFor(m)
    setAssignRole('manager')
    setAssignWh(warehouses[0]?.id ?? '')
  }

  function submitUser() {
    if (createUserMut.isPending || editUserMut.isPending) return
    setUserModalError('')
    if (userModal === 'create') createUserMut.mutate()
    else editUserMut.mutate()
  }

  function deleteUser(m: OrgMember) {
    if (m.id === admin?.id) return
    if (!window.confirm(`Delete ${m.display_name || m.email}? They will lose login access.`)) return
    deleteUserMut.mutate(m.id)
  }

  return {
    admin,
    tab,
    setTab,
    msg,
    warehouses,
    members,
    stats,
    setupRequired,
    whQ,
    teamQ,
    orphansQ,
    userModal,
    userModalError,
    userForm,
    setUserForm,
    showPw,
    setShowPw,
    whForm,
    setWhForm,
    whModal,
    setWhModal,
    editWh,
    setEditWh,
    assignFor,
    setAssignFor,
    assignRole,
    setAssignRole,
    assignWh,
    setAssignWh,
    openCreateUser,
    openEditUser,
    closeUserModal,
    openNewWarehouse,
    openEditWarehouse,
    startAssign,
    submitUser,
    deleteUser,
    busy,
    createUserMut,
    editUserMut,
    deleteUserMut,
    assignMut,
    removeAssignMut,
    createWh,
    saveWh,
    toggleWh,
    userFormDirty,
  }
}
