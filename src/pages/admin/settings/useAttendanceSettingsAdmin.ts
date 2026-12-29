import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '../../../auth/AuthContext'
import { useModalNativeBack } from '../../../hooks/useModalNativeBack'
import { apiDelete, apiGet, apiPatch, apiPost } from '../../../lib/api'
import { invalidateAfterAttendanceSettings } from '../../../lib/invalidate'
import type { AttendanceSetting } from '../../../types'
import { adminQueryKey } from '../../../lib/android-ui'

export const CALC_TYPES = [
  { value: 'present', label: 'Present — no deduction' },
  { value: 'absent', label: 'Absent — full day cut' },
  { value: 'half', label: 'Half day — half cut' },
  { value: 'ot_fixed', label: 'OT fixed ₹ per day' },
  { value: 'per_day_multiply', label: 'Extra day (× per day)' },
  { value: 'no_effect', label: 'No effect (WO / Holiday)' },
]

export type AttendanceFormState = {
  code: string
  label: string
  calc_type: string
  fixed_amount: string
  multiplier: string
  color: string
  text_color: string
}

const EMPTY_FORM: AttendanceFormState = {
  code: '',
  label: '',
  calc_type: 'ot_fixed',
  fixed_amount: '300',
  multiplier: '2',
  color: '#F97316',
  text_color: '#FFFFFF',
}

export function fromAttendanceSetting(s: AttendanceSetting): AttendanceFormState {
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

export function useAttendanceSettingsAdmin() {
  const { admin, adminToken } = useAuth()
  const qc = useQueryClient()
  const [editingId, setEditingId] = useState<string | null>(null)
  const [creating, setCreating] = useState(false)
  const [form, setForm] = useState<AttendanceFormState>(EMPTY_FORM)
  const [msg, setMsg] = useState('')
  const [busyId, setBusyId] = useState<string | null>(null)

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: adminQueryKey(admin, 'attendance-settings'),
    queryFn: () => apiGet<{ settings: AttendanceSetting[] }>('/api/admin/attendance/settings', adminToken!),
    enabled: !!adminToken,
  })

  const settings = [...(data?.settings ?? [])].sort((a, b) => (a.sort_order ?? 99) - (b.sort_order ?? 99))
  const editing = editingId ? settings.find(s => s.id === editingId) : null
  const formOpen = creating || !!editingId
  const formBaseline = editing ? fromAttendanceSetting(editing) : EMPTY_FORM
  const formDirty = formOpen && JSON.stringify(form) !== JSON.stringify(formBaseline)

  function refresh() {
    void invalidateAfterAttendanceSettings(qc, admin?.company_id)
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
    setForm(fromAttendanceSetting(s))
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

  return {
    settings,
    isLoading,
    error,
    refetch,
    msg,
    busyId,
    formOpen,
    form,
    setForm,
    editingId,
    editing,
    formDirty,
    openCreate,
    openEdit,
    closeForm,
    saveMut,
    toggleActive,
    removeSetting,
  }
}
