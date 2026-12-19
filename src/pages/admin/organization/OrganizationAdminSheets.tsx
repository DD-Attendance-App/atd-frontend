import type { FormEvent } from 'react'
import { Eye, EyeOff, X } from 'lucide-react'
import { ModalPortal } from '../../../components/ModalPortal'
import { Spinner } from '../../../components/ui'
import { requestModalClose } from '../../../lib/guarded-close'
import {
  PROFILE_ROLES,
  WH_ROLES,
  type useAdminOrganization,
} from './useAdminOrganization'

type Org = ReturnType<typeof useAdminOrganization>

export function OrganizationAdminSheets({ o }: { o: Org }) {
  return (
    <>
      {o.userModal && (
        <ModalPortal>
          <div className="modal-sheet" role="dialog" aria-modal="true" aria-label={o.userModal === 'create' ? 'New user' : 'Edit user'}>
            <button type="button" className="modal-sheet__backdrop" aria-label="Close" onClick={() => requestModalClose(o.closeUserModal, o.userFormDirty)} />
            <form className="modal-sheet__panel" onSubmit={(e: FormEvent) => { e.preventDefault(); o.submitUser() }}>
              <UserSheetHead o={o} />
              <div className="modal-sheet__body">
                {o.userModalError && (
                  <p className="m3-field-hint m3-field-hint--error" role="alert" data-testid="team-user-modal-error" style={{ marginBottom: 12 }}>
                    {o.userModalError}
                  </p>
                )}
                <div className="field">
                  <label>Display name</label>
                  <input value={o.userForm.display_name} onChange={e => o.setUserForm(f => ({ ...f, display_name: e.target.value }))} placeholder="Optional" />
                </div>
                {o.userModal === 'create' && (
                  <div className="field">
                    <label>Email</label>
                    <input required type="email" value={o.userForm.email} onChange={e => o.setUserForm(f => ({ ...f, email: e.target.value }))} placeholder="manager@company.com" />
                  </div>
                )}
                {o.userModal === 'edit' && (
                  <div className="field"><label>Email</label><input disabled value={o.userForm.email} /></div>
                )}
                <div className="field">
                  <label>{o.userModal === 'create' ? 'Password' : 'New password (optional)'}</label>
                  <div className="login-secret">
                    <input
                      required={o.userModal === 'create'}
                      type={o.showPw ? 'text' : 'password'}
                      minLength={o.userModal === 'create' ? 6 : undefined}
                      value={o.userForm.password}
                      onChange={e => o.setUserForm(f => ({ ...f, password: e.target.value }))}
                      placeholder={o.userModal === 'create' ? 'Min 6 characters' : 'Leave blank to keep'}
                    />
                    <button type="button" className="login-secret__toggle" onClick={() => o.setShowPw(v => !v)} aria-label={o.showPw ? 'Hide' : 'Show'}>
                      {o.showPw ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                </div>
                <div className="field">
                  <label>App role</label>
                  <select
                    value={o.userForm.role}
                    onChange={e => o.setUserForm(f => ({
                      ...f,
                      role: e.target.value,
                      warehouse_role: e.target.value === 'viewer' ? 'viewer' : e.target.value === 'manager' ? 'manager' : 'admin',
                    }))}
                  >
                    {(o.userModal === 'edit' ? PROFILE_ROLES : ['admin', 'manager', 'viewer']).map(r => (
                      <option key={r} value={r}>{r}</option>
                    ))}
                  </select>
                </div>
                {o.userModal === 'create' && (
                  <>
                    <div className="field">
                      <label>Warehouse</label>
                      <select value={o.userForm.warehouse_id} onChange={e => o.setUserForm(f => ({ ...f, warehouse_id: e.target.value }))}>
                        <option value="">Assign later</option>
                        {o.warehouses.map(w => (
                          <option key={w.id} value={w.id}>{w.code} — {w.name}</option>
                        ))}
                      </select>
                    </div>
                    <div className="field">
                      <label>Warehouse role</label>
                      <select value={o.userForm.warehouse_role} disabled={!o.userForm.warehouse_id} onChange={e => o.setUserForm(f => ({ ...f, warehouse_role: e.target.value }))}>
                        {WH_ROLES.map(r => <option key={r} value={r}>{r}</option>)}
                      </select>
                    </div>
                  </>
                )}
              </div>
              <div className="modal-sheet__foot">
                <button type="button" className="btn btn--ghost" onClick={o.closeUserModal}>Cancel</button>
                <button type="submit" className={`btn btn--primary${o.busy ? ' is-loading' : ''}`} disabled={o.busy}>
                  {o.busy && <Spinner size={14} />}
                  {o.userModal === 'create' ? 'Create user' : 'Save changes'}
                </button>
              </div>
            </form>
          </div>
        </ModalPortal>
      )}

      {o.assignFor && (
        <ModalPortal>
          <div className="modal-sheet" role="dialog" aria-modal="true">
            <button type="button" className="modal-sheet__backdrop" onClick={() => o.setAssignFor(null)} aria-label="Close" />
            <form className="modal-sheet__panel" onSubmit={(e: FormEvent) => { e.preventDefault(); o.assignMut.mutate() }}>
              <div className="modal-sheet__head">
                <div>
                  <div className="modal-sheet__title">Assign warehouse</div>
                  <div className="modal-sheet__sub">{o.assignFor.display_name || o.assignFor.email}</div>
                </div>
                <button type="button" className="btn btn--ghost btn--sm" onClick={() => o.setAssignFor(null)}><X size={16} /></button>
              </div>
              <div className="modal-sheet__body">
                <div className="field">
                  <label>Warehouse</label>
                  <select required value={o.assignWh} onChange={e => o.setAssignWh(e.target.value)}>
                    {o.warehouses.map(w => (
                      <option key={w.id} value={w.id}>{w.code} — {w.name}</option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label>Role at site</label>
                  <select value={o.assignRole} onChange={e => o.setAssignRole(e.target.value)}>
                    {WH_ROLES.map(r => <option key={r} value={r}>{r}</option>)}
                  </select>
                </div>
              </div>
              <div className="modal-sheet__foot">
                <button type="button" className="btn btn--ghost" onClick={() => o.setAssignFor(null)}>Cancel</button>
                <button type="submit" className="btn btn--primary" disabled={o.assignMut.isPending || !o.assignWh}>
                  {o.assignMut.isPending ? 'Saving…' : 'Assign'}
                </button>
              </div>
            </form>
          </div>
        </ModalPortal>
      )}

      {o.whModal && (
        <ModalPortal>
          <div className="modal-sheet" role="dialog" aria-modal="true">
            <button type="button" className="modal-sheet__backdrop" onClick={() => o.setWhModal(false)} aria-label="Close" />
            <form className="modal-sheet__panel" onSubmit={(e: FormEvent) => { e.preventDefault(); o.createWh.mutate() }}>
              <div className="modal-sheet__head">
                <div className="modal-sheet__title">New warehouse</div>
                <button type="button" className="btn btn--ghost btn--sm" onClick={() => o.setWhModal(false)}><X size={16} /></button>
              </div>
              <div className="modal-sheet__body">
                <div className="field"><label>Code</label>
                  <input required placeholder="WH01" value={o.whForm.code} onChange={e => o.setWhForm(f => ({ ...f, code: e.target.value.toUpperCase() }))} /></div>
                <div className="field"><label>Name</label>
                  <input required placeholder="Pune Hub" value={o.whForm.name} onChange={e => o.setWhForm(f => ({ ...f, name: e.target.value }))} /></div>
                <div className="field"><label>Address</label>
                  <input placeholder="Optional" value={o.whForm.address} onChange={e => o.setWhForm(f => ({ ...f, address: e.target.value }))} /></div>
              </div>
              <div className="modal-sheet__foot">
                <button type="button" className="btn btn--ghost" onClick={() => o.setWhModal(false)}>Cancel</button>
                <button type="submit" className="btn btn--primary" disabled={o.createWh.isPending}>
                  {o.createWh.isPending ? 'Creating…' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </ModalPortal>
      )}

      {o.editWh && (
        <ModalPortal>
          <div className="modal-sheet" role="dialog" aria-modal="true">
            <button type="button" className="modal-sheet__backdrop" onClick={() => o.setEditWh(null)} aria-label="Close" />
            <form className="modal-sheet__panel" onSubmit={(e: FormEvent) => { e.preventDefault(); o.saveWh.mutate() }}>
              <div className="modal-sheet__head">
                <div>
                  <div className="modal-sheet__title">Edit warehouse</div>
                  <div className="modal-sheet__sub">Code: {o.editWh.code}</div>
                </div>
                <button type="button" className="btn btn--ghost btn--sm" onClick={() => o.setEditWh(null)}><X size={16} /></button>
              </div>
              <div className="modal-sheet__body">
                <div className="field"><label>Name</label>
                  <input required value={o.whForm.name} onChange={e => o.setWhForm(f => ({ ...f, name: e.target.value }))} /></div>
                <div className="field"><label>Address</label>
                  <input value={o.whForm.address} onChange={e => o.setWhForm(f => ({ ...f, address: e.target.value }))} /></div>
              </div>
              <div className="modal-sheet__foot">
                <button type="button" className="btn btn--ghost" onClick={() => o.setEditWh(null)}>Cancel</button>
                <button type="submit" className="btn btn--primary" disabled={o.saveWh.isPending}>
                  {o.saveWh.isPending ? 'Saving…' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </ModalPortal>
      )}
    </>
  )
}

function UserSheetHead({ o }: { o: Org }) {
  return (
    <div className="modal-sheet__head">
      <div>
        <div className="modal-sheet__title">{o.userModal === 'create' ? 'New team user' : 'Edit user'}</div>
        <div className="modal-sheet__sub">
          {o.userModal === 'create'
            ? 'Creates login + profile. Assign a warehouse for site access.'
            : 'Update name, role, or set a new password.'}
        </div>
      </div>
      <button type="button" className="btn btn--ghost btn--sm" onClick={o.closeUserModal} aria-label="Close">
        <X size={16} />
      </button>
    </div>
  )
}