import { useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Pencil, Plus, Power, Trash2, X } from 'lucide-react'
import { SettingsBackLink } from '../../components/settings/SettingsBackLink'
import { useAuth } from '../../auth/AuthContext'
import { ModalPortal } from '../../components/ModalPortal'
import { useModalNativeBack } from '../../hooks/useModalNativeBack'
import { requestModalClose } from '../../lib/guarded-close'
import { Alert, LoadingState, PageHeader, PageStack, PageSticky, Spinner } from '../../components/ui'
import { apiDelete, apiGet, apiPatch, apiPost } from '../../lib/api'
import { invalidateAfterAttendanceSettings } from '../../lib/invalidate'
import type { AttendanceSetting } from '../../types'
import { LeaveBonusRulesPanel } from './LeaveBonusRulesPanel'
import { tenantQueryKey } from '../../lib/tenant-query'
import { NativePageSwitch } from '../../mobile/integration/NativePageSwitch'
import { SettingsAttendanceMobileContent } from '../../mobile/app/admin/SettingsAttendanceMobileContent'
import { usePayrollSettings } from './settings/usePayrollSettings'

const CALC_TYPES = [
  { value: 'present', label: 'Present — no deduction' },
  { value: 'absent', label: 'Absent — full day cut' },
  { value: 'half', label: 'Half day — half cut' },
  { value: 'ot_fixed', label: 'OT fixed ₹ per day' },
  { value: 'per_day_multiply', label: 'Extra day (× per day)' },
  { value: 'no_effect', label: 'No effect (WO / Holiday)' },
]

type FormState = {
  code: string
  label: string
  calc_type: string
  fixed_amount: string
  multiplier: string
  color: string
  text_color: string
}

const EMPTY_FORM: FormState = {
  code: '',
  label: '',
  calc_type: 'ot_fixed',
  fixed_amount: '300',
  multiplier: '2',
  color: '#F97316',
  text_color: '#FFFFFF',
}

function fromSetting(s: AttendanceSetting): FormState {
  return {
    code: s.code,
    label: s.label,
    calc_type: s.calc_type,
    fixed_amount: String(s.fixed_amount ?? 0),
    multiplier: String(s.multiplier ?? 1),
    color: s.color || '#F97316',
    text_color: s.text_color || '#FFFFFF',
  }
}

export function SettingsPage() {
  return <NativePageSwitch mobile={SettingsAttendanceMobileContent} desktop={SettingsPageDesktop} />
}

function SettingsPageDesktop() {
  const { admin, adminToken } = useAuth()
  const qc = useQueryClient()
  const [editingId, setEditingId] = useState<string | null>(null)
  const [creating, setCreating] = useState(false)
  const [form, setForm] = useState<FormState>(EMPTY_FORM)
  const [msg, setMsg] = useState('')
  const [busyId, setBusyId] = useState<string | null>(null)

  const { data, isLoading, error } = useQuery({
    queryKey: tenantQueryKey(admin?.company_id, 'attendance-settings'),
    queryFn: () => apiGet<{ settings: AttendanceSetting[] }>('/api/admin/attendance/settings', adminToken!),
    enabled: !!adminToken,
  })

  const payroll = usePayrollSettings()
  const settings = data?.settings ?? []
  const editing = editingId ? settings.find(s => s.id === editingId) : null
  const formOpen = creating || !!editingId
  const formBaseline = editing ? fromSetting(editing) : EMPTY_FORM
  const formDirty = formOpen && JSON.stringify(form) !== JSON.stringify(formBaseline)

  function refresh() {
    void invalidateAfterAttendanceSettings(qc)
  }

  function openCreate() {
    setEditingId(null)
    setCreating(true)
    setForm(EMPTY_FORM)
    setMsg('')
  }

  function openEdit(s: AttendanceSetting) {
    setCreating(false)
    setEditingId(s.id)
    setForm(fromSetting(s))
    setMsg('')
  }

  function closeForm() {
    setCreating(false)
    setEditingId(null)
    setForm(EMPTY_FORM)
  }

  useModalNativeBack(formOpen, closeForm, { dirty: formDirty })

  const saveMut = useMutation({
    mutationFn: async () => {
      const payload = {
        label: form.label.trim(),
        calc_type: form.calc_type,
        fixed_amount: Number(form.fixed_amount) || 0,
        multiplier: Number(form.multiplier) || 1,
        color: form.color,
        text_color: form.text_color,
      }
      if (editingId) {
        return apiPatch(`/api/admin/attendance/settings/${editingId}`, payload, adminToken!)
      }
      return apiPost('/api/admin/attendance/settings', {
        ...payload,
        code: form.code.trim().toUpperCase(),
      }, adminToken!)
    },
    onSuccess: () => {
      refresh()
      closeForm()
      setMsg(editingId ? 'Rule updated' : 'Type created')
    },
    onError: (e: Error) => setMsg(e.message),
  })

  async function toggleActive(s: AttendanceSetting) {
    setBusyId(s.id)
    setMsg('')
    try {
      await apiPatch(`/api/admin/attendance/settings/${s.id}`, { is_active: !s.is_active }, adminToken!)
      refresh()
      setMsg(s.is_active ? `${s.code} disabled` : `${s.code} enabled`)
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Update failed')
    } finally {
      setBusyId(null)
    }
  }

  async function removeSetting(s: AttendanceSetting) {
    if (s.is_system) {
      setMsg('System types cannot be deleted — disable them instead')
      return
    }
    if (!window.confirm(`Delete "${s.label}" (${s.code})? This cannot be undone.`)) return
    setBusyId(s.id)
    setMsg('')
    try {
      await apiDelete(`/api/admin/attendance/settings/${s.id}`, adminToken!)
      if (editingId === s.id) closeForm()
      refresh()
      setMsg(`${s.code} deleted`)
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Delete failed')
    } finally {
      setBusyId(null)
    }
  }

  return (
    <PageStack>
      <div className="panel glass-card" style={{ marginBottom: 12 }}>
        <div className="panel__head">Payroll divisor</div>
        <div className="panel__body" style={{ display: 'grid', gap: 10, maxWidth: 320 }}>
          <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>
            Monthly salary is divided by this many days for per-day rate (default 26).
          </p>
          <div className="field">
            <label>Working days per month</label>
            <input
              type="number"
              min={1}
              max={31}
              step={1}
              value={payroll.draftValue}
              onChange={e => payroll.setDraft(e.target.value)}
            />
          </div>
          {payroll.msg && <p style={{ margin: 0, fontSize: 12 }}>{payroll.msg}</p>}
          <button type="button" className="btn btn--primary btn--sm" style={{ width: 'fit-content' }}
            disabled={!payroll.dirty || payroll.saveMut.isPending}
            onClick={() => payroll.saveMut.mutate()}>
            {payroll.saveMut.isPending ? 'Saving…' : 'Save divisor'}
          </button>
        </div>
      </div>
      <PageSticky>
        <PageHeader
          title="Attendance settings"
          subtitle="Attendance types · leave bonus thresholds · salary rules"
          actions={
            <>
              <SettingsBackLink to="/admin/settings" />
              <button type="button" className="btn btn--primary" onClick={openCreate}>
                <Plus size={16} /> Add type
              </button>
            </>
          }
        />
      </PageSticky>

      {error && <Alert variant="danger">{(error as Error).message}</Alert>}
      {msg && <Alert variant={/fail|error|cannot|Cannot/i.test(msg) ? 'danger' : 'ok'}>{msg}</Alert>}

      <p className="text-muted" style={{ fontSize: '0.875rem', margin: '0 0 12px', maxWidth: 640 }}>
        Attendance types control how each mark affects salary (present, absent, half day, overtime, and weekly off).
        Changes apply to new marks and payroll calculations — they do not rewrite finalized months.
      </p>

      {isLoading && <LoadingState label="Loading settings…" rows={4} />}

      <h2 style={{ fontSize: '1.1rem', margin: '4px 0 0' }}>Attendance types</h2>

      <div className="stagger" style={{ display: 'grid', gap: 8 }}>
        {settings.map(s => {
          const rowBusy = busyId === s.id
          return (
            <div
              key={s.id}
              className="panel settings-row"
              style={{
                padding: 'var(--row-pad)',
                opacity: s.is_active ? 1 : 0.72,
                borderColor: editingId === s.id ? 'var(--green-primary)' : undefined,
              }}
            >
              <span style={{
                borderRadius: 'var(--radius-sm)',
                padding: '7px 9px',
                fontWeight: 800,
                fontSize: 12,
                background: s.color,
                color: s.text_color,
                minWidth: 48,
                textAlign: 'center',
              }}>
                {s.code}
              </span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 800, fontSize: '0.875rem' }}>{s.label}</div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                  {s.calc_type}
                  {s.calc_type === 'ot_fixed' ? ` · ₹${s.fixed_amount}` : ''}
                  {s.calc_type === 'per_day_multiply' ? ` · ×${s.multiplier}` : ''}
                  {s.is_system ? ' · system' : ''}
                </div>
              </div>

              <span className={`badge ${s.is_active ? 'badge--ok' : 'badge--muted'}`}>
                {s.is_active ? 'On' : 'Off'}
              </span>

              <div className="settings-actions">
                <button
                  type="button"
                  className="btn btn--ghost btn--sm"
                  title="Edit"
                  aria-label={`Edit ${s.code}`}
                  onClick={() => openEdit(s)}
                  disabled={rowBusy}
                >
                  <Pencil size={14} />
                </button>
                <button
                  type="button"
                  className={`btn btn--sm ${s.is_active ? 'btn--ghost' : 'btn--primary'}`}
                  title={s.is_active ? 'Disable' : 'Enable'}
                  aria-label={s.is_active ? `Disable ${s.code}` : `Enable ${s.code}`}
                  onClick={() => toggleActive(s)}
                  disabled={rowBusy}
                >
                  {rowBusy ? <Spinner size={14} /> : <Power size={14} />}
                </button>
                <button
                  type="button"
                  className="btn btn--danger btn--sm"
                  title={s.is_system ? 'System types cannot be deleted' : 'Delete'}
                  aria-label={`Delete ${s.code}`}
                  onClick={() => removeSetting(s)}
                  disabled={rowBusy || s.is_system}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          )
        })}
      </div>

      <hr style={{ border: 'none', borderTop: '1px solid var(--border)', margin: '8px 0' }} />
      <div id="leave-bonus">
        <LeaveBonusRulesPanel />
      </div>

      {formOpen && (
        <ModalPortal>
        <div className="modal-sheet" role="dialog" aria-modal="true" aria-label={editing ? `Edit ${editing.code}` : 'New attendance type'}>
          <button type="button" className="modal-sheet__backdrop" aria-label="Close" onClick={() => requestModalClose(closeForm, formDirty)} />
          <form
            className="modal-sheet__panel modal-sheet__panel--wide"
            onSubmit={(e: FormEvent) => {
              e.preventDefault()
              saveMut.mutate()
            }}
          >
            <div className="modal-sheet__head">
              <div>
                <div className="modal-sheet__title">{editing ? `Edit ${editing.code}` : 'New attendance type'}</div>
                <div className="modal-sheet__sub">Salary rule · badge colors</div>
              </div>
              <button type="button" className="btn btn--ghost btn--sm" onClick={closeForm} aria-label="Close">
                <X size={16} />
              </button>
            </div>
            <div className="modal-sheet__body">
              <div className="field">
                <label>Code</label>
                <input
                  required
                  placeholder="OT"
                  value={form.code}
                  disabled={!!editing}
                  onChange={e => setForm(f => ({ ...f, code: e.target.value }))}
                />
                {editing && (
                  <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>Code cannot be changed after create</span>
                )}
              </div>
              <div className="field">
                <label>Label</label>
                <input
                  required
                  placeholder="Overtime"
                  value={form.label}
                  onChange={e => setForm(f => ({ ...f, label: e.target.value }))}
                />
              </div>
              <div className="field">
                <label>Salary rule</label>
                <select
                  value={form.calc_type}
                  onChange={e => setForm(f => ({ ...f, calc_type: e.target.value }))}
                >
                  {CALC_TYPES.map(c => (
                    <option key={c.value} value={c.value}>{c.label}</option>
                  ))}
                </select>
              </div>
              {form.calc_type === 'ot_fixed' && (
                <div className="field">
                  <label>Fixed amount (₹)</label>
                  <input
                    type="number"
                    value={form.fixed_amount}
                    onChange={e => setForm(f => ({ ...f, fixed_amount: e.target.value }))}
                  />
                </div>
              )}
              {form.calc_type === 'per_day_multiply' && (
                <div className="field">
                  <label>Multiplier</label>
                  <input
                    type="number"
                    step="0.1"
                    value={form.multiplier}
                    onChange={e => setForm(f => ({ ...f, multiplier: e.target.value }))}
                  />
                </div>
              )}
              <div className="modal-sheet__grid">
                <div className="field">
                  <label>Badge color</label>
                  <input
                    type="color"
                    value={form.color}
                    onChange={e => setForm(f => ({ ...f, color: e.target.value }))}
                    style={{ height: 40, padding: 4 }}
                  />
                </div>
                <div className="field">
                  <label>Text color</label>
                  <input
                    type="color"
                    value={form.text_color}
                    onChange={e => setForm(f => ({ ...f, text_color: e.target.value }))}
                    style={{ height: 40, padding: 4 }}
                  />
                </div>
              </div>
              {saveMut.error && <div className="alert alert--danger">{(saveMut.error as Error).message}</div>}
            </div>
            <div className="modal-sheet__foot">
              <button type="button" className="btn btn--ghost" onClick={closeForm}>Cancel</button>
              <button type="submit" className={`btn btn--primary${saveMut.isPending ? ' is-loading' : ''}`} disabled={saveMut.isPending}>
                {saveMut.isPending && <Spinner size={14} />}
                {editing ? 'Save changes' : 'Create type'}
              </button>
            </div>
          </form>
        </div>
        </ModalPortal>
      )}
    </PageStack>
  )
}
