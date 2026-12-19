import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  Building2, Eye, EyeOff, Pencil, Plus, Trash2, UserPlus, Users, X,
} from 'lucide-react'
import { useAuth } from '../../auth/AuthContext'
import { ModalPortal } from '../../components/ModalPortal'
import { useModalNativeBack } from '../../hooks/useModalNativeBack'
import { requestModalClose } from '../../lib/guarded-close'
import { Alert, LoadingState, PageHeader, PageStack, PageSticky, Spinner } from '../../components/ui'
import { apiDelete, apiFetch, apiGet, apiPatch, apiPost } from '../../lib/api'
import { invalidateAfterWarehouse } from '../../lib/invalidate'
import { tenantQueryKey } from '../../lib/tenant-query'
import { NativePageSwitch } from '../../mobile/integration/NativePageSwitch'
import { OrganizationMobileContent } from '../../mobile/app/admin/OrganizationMobileContent'

type Warehouse = {
  id: string
  code: string
  name: string
  address?: string | null
  is_active: boolean
}

type Member = {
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

const WH_ROLES = ['owner', 'admin', 'manager', 'viewer'] as const
/** Company roles only — platform super_admin is never assignable from Organization UI. */
const PROFILE_ROLES = ['admin', 'manager', 'viewer'] as const

type UserForm = {
  email: string
  password: string
  display_name: string
  role: string
  warehouse_id: string
  warehouse_role: string
}

const EMPTY_USER: UserForm = {
  email: '',
  password: '',
  display_name: '',
  role: 'manager',
  warehouse_id: '',
  warehouse_role: 'manager',
}

export function OrganizationPage() {
  return <NativePageSwitch mobile={OrganizationMobileContent} desktop={OrganizationPageDesktop} />
}

function OrganizationPageDesktop() {
  const { admin, adminToken } = useAuth()
  const qc = useQueryClient()
  const [tab, setTab] = useState<'team' | 'warehouses'>('team')
  const [msg, setMsg] = useState('')
  const [userModal, setUserModal] = useState<'create' | 'edit' | null>(null)
  const [editing, setEditing] = useState<Member | null>(null)
  const [userForm, setUserForm] = useState<UserForm>(EMPTY_USER)
  const [showPw, setShowPw] = useState(false)
  const [whForm, setWhForm] = useState({ code: '', name: '', address: '' })
  const [whModal, setWhModal] = useState(false)
  const [editWh, setEditWh] = useState<Warehouse | null>(null)
  const [assignFor, setAssignFor] = useState<Member | null>(null)
  const [assignRole, setAssignRole] = useState('manager')
  const [assignWh, setAssignWh] = useState('')

  const whQ = useQuery({
    queryKey: tenantQueryKey(admin?.company_id, 'warehouses'),
    queryFn: () => apiGet<{ warehouses: Warehouse[]; setupRequired?: boolean }>(
      '/api/admin/warehouses',
      adminToken!,
    ),
    enabled: !!adminToken,
  })

  const teamQ = useQuery({
    queryKey: tenantQueryKey(admin?.company_id, 'team'),
    queryFn: () => apiGet<{ members: Member[]; setupRequired?: boolean }>(
      '/api/admin/team',
      adminToken!,
    ),
    enabled: !!adminToken,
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
    setUserForm({
      ...EMPTY_USER,
      warehouse_id: warehouses[0]?.id ?? '',
    })
    setShowPw(false)
    setUserModal('create')
  }

  function openEditUser(m: Member) {
    setEditing(m)
    setUserForm({
      email: m.email ?? '',
      password: '',
      display_name: m.display_name ?? '',
      role: PROFILE_ROLES.includes(m.role as typeof PROFILE_ROLES[number])
        ? m.role
        : 'admin',
      warehouse_id: '',
      warehouse_role: 'manager',
    })
    setShowPw(false)
    setUserModal('edit')
  }

  function closeUserModal() {
    setUserModal(null)
    setEditing(null)
    setUserForm(EMPTY_USER)
  }

  const orgModalOpen = !!(userModal || assignFor || whModal || editWh)
  const userFormDirty = !!userModal && (
    userForm.email.trim() !== ''
    || userForm.password !== ''
    || userForm.display_name.trim() !== ''
    || userForm.role !== EMPTY_USER.role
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
      qc.invalidateQueries({ queryKey: tenantQueryKey(admin?.company_id, 'team') })
    },
    onError: (e: Error) => flash(e.message),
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
      qc.invalidateQueries({ queryKey: tenantQueryKey(admin?.company_id, 'team') })
    },
    onError: (e: Error) => flash(e.message),
  })

  const deleteUserMut = useMutation({
    mutationFn: (id: string) => apiDelete(`/api/admin/team/users/${id}`, adminToken!),
    onSuccess: () => {
      flash('User deleted')
      qc.invalidateQueries({ queryKey: tenantQueryKey(admin?.company_id, 'team') })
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
      qc.invalidateQueries({ queryKey: tenantQueryKey(admin?.company_id, 'team') })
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
      qc.invalidateQueries({ queryKey: tenantQueryKey(admin?.company_id, 'team') })
    },
    onError: (e: Error) => flash(e.message),
  })

  const createWh = useMutation({
    mutationFn: () => apiPost('/api/admin/warehouses', whForm, adminToken!),
    onSuccess: () => {
      setWhForm({ code: '', name: '', address: '' })
      setWhModal(false)
      flash('Warehouse created')
      void invalidateAfterWarehouse(qc)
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
      void invalidateAfterWarehouse(qc)
    },
    onError: (e: Error) => flash(e.message),
  })

  const toggleWh = useMutation({
    mutationFn: (w: Warehouse) =>
      apiPatch(`/api/admin/warehouses/${w.id}`, { is_active: !w.is_active }, adminToken!),
    onSuccess: () => { void invalidateAfterWarehouse(qc) },
    onError: (e: Error) => flash(e.message),
  })

  const busy = createUserMut.isPending || editUserMut.isPending || createWh.isPending || saveWh.isPending

  function onUserSubmit(e: FormEvent) {
    e.preventDefault()
    if (userModal === 'create') createUserMut.mutate()
    else editUserMut.mutate()
  }

  return (
    <PageStack className="org-page">
      <PageSticky>
        <PageHeader
          title="Organization"
          subtitle="Team access · warehouses · site assignments"
          actions={
            tab === 'team' ? (
              <button type="button" className="btn btn--primary" onClick={openCreateUser} disabled={setupRequired}>
                <UserPlus size={16} /> New user
              </button>
            ) : (
              <button type="button" className="btn btn--primary" onClick={() => {
                setWhForm({ code: '', name: '', address: '' })
                setWhModal(true)
              }} disabled={setupRequired}>
                <Plus size={16} /> New warehouse
              </button>
            )
          }
        />
      </PageSticky>

      {msg && (
        <Alert variant={/fail|error|already|Forbidden|cannot|required/i.test(msg) ? 'danger' : 'ok'}>{msg}</Alert>
      )}
      {setupRequired && (
        <div className="alert alert--warn">
          Run <code>docs/schema/compat-legacy-db.sql</code> in Supabase, then refresh.
        </div>
      )}
      {(whQ.error || teamQ.error) && (
        <div className="alert alert--danger">
          {(whQ.error as Error)?.message || (teamQ.error as Error)?.message}
        </div>
      )}

      <div className="org-kpis">
        <div className="kpi-card">
          <div className="kpi-card__value">{stats.users}</div>
          <div className="kpi-card__label">Team users</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-card__value">{stats.warehouses}</div>
          <div className="kpi-card__label">Active sites</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-card__value" style={{ color: stats.unassigned ? 'var(--tint-warn-fg)' : undefined }}>
            {stats.unassigned}
          </div>
          <div className="kpi-card__label">Unassigned</div>
        </div>
      </div>

      <div className="org-tabs" role="tablist">
        <button type="button" role="tab" aria-selected={tab === 'team'}
          className={`org-tabs__btn${tab === 'team' ? ' is-active' : ''}`}
          onClick={() => setTab('team')}>
          <Users size={16} /> Team
        </button>
        <button type="button" role="tab" aria-selected={tab === 'warehouses'}
          className={`org-tabs__btn${tab === 'warehouses' ? ' is-active' : ''}`}
          onClick={() => setTab('warehouses')}>
          <Building2 size={16} /> Warehouses
        </button>
      </div>

      {tab === 'team' && (
        <div className="panel org-panel">
          <div className="panel__head org-panel__head">
            <span>Admins & managers</span>
            <span className="org-panel__meta">{members.length} users</span>
          </div>
          <div className="panel__body" style={{ paddingTop: 0 }}>
            {teamQ.isLoading && <LoadingState label="Loading team…" rows={4} />}
            {!teamQ.isLoading && members.length === 0 && (
              <div className="empty org-empty">
                <Users size={28} style={{ opacity: 0.45, marginBottom: 8 }} />
                <div style={{ fontWeight: 800 }}>No team users yet</div>
                <div>Create an admin or manager to manage a warehouse.</div>
                <button type="button" className="btn btn--primary btn--sm" style={{ marginTop: 12 }}
                  onClick={openCreateUser} disabled={setupRequired}>
                  <UserPlus size={14} /> New user
                </button>
              </div>
            )}

            <div className="org-user-list">
              {members.map(m => {
                const isSelf = m.id === admin?.id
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
                                disabled={setupRequired}
                                onClick={() => removeAssignMut.mutate({ user_id: m.id, warehouse_id: w.warehouse_id })}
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
                        disabled={setupRequired}
                        onClick={() => { setAssignFor(m); setAssignRole('manager'); setAssignWh(warehouses[0]?.id ?? '') }}>
                        <Building2 size={14} />
                      </button>
                      <button type="button" className="btn btn--ghost btn--sm" title="Edit"
                        disabled={setupRequired}
                        onClick={() => openEditUser(m)}>
                        <Pencil size={14} />
                      </button>
                      <button type="button" className="btn btn--danger btn--sm" title="Delete"
                        disabled={setupRequired || isSelf || deleteUserMut.isPending}
                        onClick={() => {
                          if (!window.confirm(`Delete ${m.display_name || m.email}? They will lose login access.`)) return
                          deleteUserMut.mutate(m.id)
                        }}>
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

      {tab === 'warehouses' && (
        <div className="panel org-panel">
          <div className="panel__head org-panel__head">
            <span>Warehouses / sites</span>
            <span className="org-panel__meta">{warehouses.length} total</span>
          </div>
          <div className="panel__body" style={{ paddingTop: 0 }}>
            {whQ.isLoading && <LoadingState label="Loading warehouses…" rows={3} />}
            {!whQ.isLoading && warehouses.length === 0 && (
              <div className="empty org-empty">
                <Building2 size={28} style={{ opacity: 0.45, marginBottom: 8 }} />
                <div style={{ fontWeight: 800 }}>No warehouses</div>
                <button type="button" className="btn btn--primary btn--sm" style={{ marginTop: 12 }}
                  onClick={() => setWhModal(true)}>
                  <Plus size={14} /> Add warehouse
                </button>
              </div>
            )}
            <div className="org-wh-list">
              {warehouses.map(w => (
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
                      disabled={setupRequired}
                      onClick={() => toggleWh.mutate(w)}>
                      {w.is_active ? 'Active' : 'Off'}
                    </button>
                    <button type="button" className="btn btn--ghost btn--sm"
                      onClick={() => {
                        setEditWh(w)
                        setWhForm({ code: w.code, name: w.name, address: w.address ?? '' })
                      }}>
                      <Pencil size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Create / Edit user modal */}
      {userModal && (
        <ModalPortal>
        <div className="modal-sheet" role="dialog" aria-modal="true" aria-label={userModal === 'create' ? 'New user' : 'Edit user'}>
          <button type="button" className="modal-sheet__backdrop" aria-label="Close" onClick={() => requestModalClose(closeUserModal, userFormDirty)} />
          <form className="modal-sheet__panel" onSubmit={onUserSubmit}>
            <div className="modal-sheet__head">
              <div>
                <div className="modal-sheet__title">{userModal === 'create' ? 'New team user' : 'Edit user'}</div>
                <div className="modal-sheet__sub">
                  {userModal === 'create'
                    ? 'Creates login + profile. Assign a warehouse for site access.'
                    : 'Update name, role, or set a new password.'}
                </div>
              </div>
              <button type="button" className="btn btn--ghost btn--sm" onClick={closeUserModal} aria-label="Close">
                <X size={16} />
              </button>
            </div>
            <div className="modal-sheet__body">
              <div className="field">
                <label>Display name</label>
                <input value={userForm.display_name}
                  onChange={e => setUserForm(f => ({ ...f, display_name: e.target.value }))}
                  placeholder="Optional" />
              </div>
              {userModal === 'create' && (
                <div className="field">
                  <label>Email</label>
                  <input required type="email" value={userForm.email}
                    onChange={e => setUserForm(f => ({ ...f, email: e.target.value }))}
                    placeholder="manager@company.com" />
                </div>
              )}
              {userModal === 'edit' && (
                <div className="field">
                  <label>Email</label>
                  <input disabled value={userForm.email} />
                </div>
              )}
              <div className="field">
                <label>{userModal === 'create' ? 'Password' : 'New password (optional)'}</label>
                <div className="login-secret">
                  <input
                    required={userModal === 'create'}
                    type={showPw ? 'text' : 'password'}
                    minLength={userModal === 'create' ? 6 : undefined}
                    value={userForm.password}
                    onChange={e => setUserForm(f => ({ ...f, password: e.target.value }))}
                    placeholder={userModal === 'create' ? 'Min 6 characters' : 'Leave blank to keep'}
                  />
                  <button type="button" className="login-secret__toggle"
                    onClick={() => setShowPw(v => !v)}
                    aria-label={showPw ? 'Hide' : 'Show'}>
                    {showPw ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>
              <div className="field">
                <label>App role</label>
                <select value={userForm.role}
                  onChange={e => setUserForm(f => ({
                    ...f,
                    role: e.target.value,
                    warehouse_role: e.target.value === 'viewer' ? 'viewer'
                      : e.target.value === 'manager' ? 'manager' : 'admin',
                  }))}>
                  {(userModal === 'edit' ? PROFILE_ROLES : ['admin', 'manager', 'viewer']).map(r => (
                    <option key={r} value={r}>{r}</option>
                  ))}
                </select>
              </div>
              {userModal === 'create' && (
                <>
                  <div className="field">
                    <label>Warehouse</label>
                    <select value={userForm.warehouse_id}
                      onChange={e => setUserForm(f => ({ ...f, warehouse_id: e.target.value }))}>
                      <option value="">Assign later</option>
                      {warehouses.map(w => (
                        <option key={w.id} value={w.id}>{w.code} — {w.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="field">
                    <label>Warehouse role</label>
                    <select value={userForm.warehouse_role}
                      disabled={!userForm.warehouse_id}
                      onChange={e => setUserForm(f => ({ ...f, warehouse_role: e.target.value }))}>
                      {WH_ROLES.map(r => <option key={r} value={r}>{r}</option>)}
                    </select>
                  </div>
                </>
              )}
            </div>
            <div className="modal-sheet__foot">
              <button type="button" className="btn btn--ghost" onClick={closeUserModal}>Cancel</button>
              <button type="submit" className={`btn btn--primary${busy ? ' is-loading' : ''}`} disabled={busy}>
                {busy && <Spinner size={14} />}
                {userModal === 'create' ? 'Create user' : 'Save changes'}
              </button>
            </div>
          </form>
        </div>
        </ModalPortal>
      )}

      {/* Assign warehouse */}
      {assignFor && (
        <ModalPortal>
        <div className="modal-sheet" role="dialog" aria-modal="true">
          <button type="button" className="modal-sheet__backdrop" onClick={() => setAssignFor(null)} aria-label="Close" />
          <form className="modal-sheet__panel" onSubmit={(e: FormEvent) => { e.preventDefault(); assignMut.mutate() }}>
            <div className="modal-sheet__head">
              <div>
                <div className="modal-sheet__title">Assign warehouse</div>
                <div className="modal-sheet__sub">{assignFor.display_name || assignFor.email}</div>
              </div>
              <button type="button" className="btn btn--ghost btn--sm" onClick={() => setAssignFor(null)}><X size={16} /></button>
            </div>
            <div className="modal-sheet__body">
              <div className="field">
                <label>Warehouse</label>
                <select required value={assignWh} onChange={e => setAssignWh(e.target.value)}>
                  {warehouses.map(w => (
                    <option key={w.id} value={w.id}>{w.code} — {w.name}</option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label>Role at site</label>
                <select value={assignRole} onChange={e => setAssignRole(e.target.value)}>
                  {WH_ROLES.map(r => <option key={r} value={r}>{r}</option>)}
                </select>
              </div>
            </div>
            <div className="modal-sheet__foot">
              <button type="button" className="btn btn--ghost" onClick={() => setAssignFor(null)}>Cancel</button>
              <button type="submit" className="btn btn--primary" disabled={assignMut.isPending || !assignWh}>
                {assignMut.isPending ? 'Saving…' : 'Assign'}
              </button>
            </div>
          </form>
        </div>
        </ModalPortal>
      )}

      {/* Create warehouse */}
      {whModal && (
        <ModalPortal>
        <div className="modal-sheet" role="dialog" aria-modal="true">
          <button type="button" className="modal-sheet__backdrop" onClick={() => setWhModal(false)} aria-label="Close" />
          <form className="modal-sheet__panel" onSubmit={(e: FormEvent) => { e.preventDefault(); createWh.mutate() }}>
            <div className="modal-sheet__head">
              <div className="modal-sheet__title">New warehouse</div>
              <button type="button" className="btn btn--ghost btn--sm" onClick={() => setWhModal(false)}><X size={16} /></button>
            </div>
            <div className="modal-sheet__body">
              <div className="field"><label>Code</label>
                <input required placeholder="WH01" value={whForm.code}
                  onChange={e => setWhForm(f => ({ ...f, code: e.target.value.toUpperCase() }))} /></div>
              <div className="field"><label>Name</label>
                <input required placeholder="Pune Hub" value={whForm.name}
                  onChange={e => setWhForm(f => ({ ...f, name: e.target.value }))} /></div>
              <div className="field"><label>Address</label>
                <input placeholder="Optional" value={whForm.address}
                  onChange={e => setWhForm(f => ({ ...f, address: e.target.value }))} /></div>
            </div>
            <div className="modal-sheet__foot">
              <button type="button" className="btn btn--ghost" onClick={() => setWhModal(false)}>Cancel</button>
              <button type="submit" className="btn btn--primary" disabled={createWh.isPending}>
                {createWh.isPending ? 'Creating…' : 'Create'}
              </button>
            </div>
          </form>
        </div>
        </ModalPortal>
      )}

      {/* Edit warehouse */}
      {editWh && (
        <ModalPortal>
        <div className="modal-sheet" role="dialog" aria-modal="true">
          <button type="button" className="modal-sheet__backdrop" onClick={() => setEditWh(null)} aria-label="Close" />
          <form className="modal-sheet__panel" onSubmit={(e: FormEvent) => { e.preventDefault(); saveWh.mutate() }}>
            <div className="modal-sheet__head">
              <div>
                <div className="modal-sheet__title">Edit warehouse</div>
                <div className="modal-sheet__sub">Code: {editWh.code}</div>
              </div>
              <button type="button" className="btn btn--ghost btn--sm" onClick={() => setEditWh(null)}><X size={16} /></button>
            </div>
            <div className="modal-sheet__body">
              <div className="field"><label>Name</label>
                <input required value={whForm.name}
                  onChange={e => setWhForm(f => ({ ...f, name: e.target.value }))} /></div>
              <div className="field"><label>Address</label>
                <input value={whForm.address}
                  onChange={e => setWhForm(f => ({ ...f, address: e.target.value }))} /></div>
            </div>
            <div className="modal-sheet__foot">
              <button type="button" className="btn btn--ghost" onClick={() => setEditWh(null)}>Cancel</button>
              <button type="submit" className="btn btn--primary" disabled={saveWh.isPending}>
                {saveWh.isPending ? 'Saving…' : 'Save'}
              </button>
            </div>
          </form>
        </div>
        </ModalPortal>
      )}
    </PageStack>
  )
}
