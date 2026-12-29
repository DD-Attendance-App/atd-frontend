import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '../../../auth/AuthContext'
import { useModalNativeBack } from '../../../hooks/useModalNativeBack'
import { apiDelete, apiGet, apiPatch, apiPost } from '../../../lib/api'
import { formatCurrency } from '../../../lib/format'
import { invalidateAfterLeaveBonus } from '../../../lib/invalidate'
import { adminQueryKey } from '../../../lib/android-ui'

export type LeaveBonusRule = {
  id: string
  code: string
  label: string
  period_type: string
  period_start: string
  period_end: string
  max_leave_days: number
  bonus_amount: number
  count_statuses: string[]
  is_active: boolean
}

export type LeaveBonusFormState = {
  code: string
  label: string
  period_type: string
  period_start: string
  period_end: string
  max_leave_days: string
  bonus_amount: string
  count_statuses: string
  is_active: boolean
}

const EMPTY: LeaveBonusFormState = {
  code: '',
  label: '',
  period_type: 'yearly',
  period_start: `${new Date().getFullYear()}-01-01`,
  period_end: `${new Date().getFullYear()}-12-31`,
  max_leave_days: '25',
  bonus_amount: '5000',
  count_statuses: 'L',
  is_active: true,
}

export function useLeaveBonusRules() {
  const { admin, adminToken } = useAuth()
  const qc = useQueryClient()
  const [creating, setCreating] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState<LeaveBonusFormState>(EMPTY)
  const [msg, setMsg] = useState('')
  const [busyId, setBusyId] = useState<string | null>(null)

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: adminQueryKey(admin, 'leave-bonus-rules'),
    queryFn: () => apiGet<{ rules: LeaveBonusRule[] }>('/api/admin/leave-bonus-rules', adminToken!),
    enabled: !!adminToken,
  })

  const rules = data?.rules ?? []
  const formOpen = creating || !!editingId
  const editingRule = editingId ? rules.find(r => r.id === editingId) : null
  const formBaseline: LeaveBonusFormState = editingRule
    ? {
      code: editingRule.code,
      label: editingRule.label,
      period_type: editingRule.period_type,
      period_start: editingRule.period_start.slice(0, 10),
      period_end: editingRule.period_end.slice(0, 10),
      max_leave_days: String(editingRule.max_leave_days),
      bonus_amount: String(editingRule.bonus_amount),
      count_statuses: (editingRule.count_statuses ?? ['L']).join(','),
      is_active: editingRule.is_active,
    }
    : EMPTY
  const formDirty = formOpen && JSON.stringify(form) !== JSON.stringify(formBaseline)

  function openCreate() {
    setEditingId(null)
    setCreating(true)
    setForm(EMPTY)
    setMsg('')
  }

  function openEdit(r: LeaveBonusRule) {
    setCreating(false)
    setEditingId(r.id)
    setForm({
      code: r.code,
      label: r.label,
      period_type: r.period_type,
      period_start: r.period_start.slice(0, 10),
      period_end: r.period_end.slice(0, 10),
      max_leave_days: String(r.max_leave_days),
      bonus_amount: String(r.bonus_amount),
      count_statuses: (r.count_statuses ?? ['L']).join(','),
      is_active: r.is_active,
    })
    setMsg('')
  }

  function closeForm() {
    setCreating(false)
    setEditingId(null)
    setForm(EMPTY)
  }

  useModalNativeBack(formOpen, closeForm, { dirty: formDirty })

  const saveMut = useMutation({
    mutationFn: async () => {
      const payload = {
        code: form.code.trim().toUpperCase(),
        label: form.label.trim(),
        period_type: form.period_type,
        period_start: form.period_start,
        period_end: form.period_end,
        max_leave_days: Number(form.max_leave_days),
        bonus_amount: Number(form.bonus_amount),
        count_statuses: form.count_statuses.split(/[\s,]+/).map(s => s.trim().toUpperCase()).filter(Boolean),
        is_active: form.is_active,
      }
      if (editingId) {
        const { code: _c, ...patch } = payload
        return apiPatch(`/api/admin/leave-bonus-rules/${editingId}`, patch, adminToken!)
      }
      return apiPost('/api/admin/leave-bonus-rules', payload, adminToken!)
    },
    onSuccess: () => {
      const wasEdit = !!editingId
      void invalidateAfterLeaveBonus(qc, admin?.company_id)
      closeForm()
      setMsg(wasEdit ? 'Bonus rule updated' : 'Bonus rule created')
    },
    onError: (e: Error) => setMsg(e.message),
  })

  async function compute(r: LeaveBonusRule) {
    setBusyId(r.id)
    setMsg('')
    try {
      const res = await apiPost<{ count: number }>(
        `/api/admin/leave-bonus-rules/${r.id}/compute`,
        {},
        adminToken!,
      )
      setMsg(`Computed for ${res.count} employees · ≤${r.max_leave_days} leaves = bonus`)
      void invalidateAfterLeaveBonus(qc, admin?.company_id)
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Compute failed')
    } finally {
      setBusyId(null)
    }
  }

  async function remove(r: LeaveBonusRule) {
    if (!window.confirm(`Delete rule "${r.label}"?`)) return
    setBusyId(r.id)
    try {
      await apiDelete(`/api/admin/leave-bonus-rules/${r.id}`, adminToken!)
      if (editingId === r.id) closeForm()
      void invalidateAfterLeaveBonus(qc, admin?.company_id)
      setMsg('Rule deleted')
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Delete failed')
    } finally {
      setBusyId(null)
    }
  }

  return {
    rules,
    isLoading,
    error,
    refetch,
    msg,
    busyId,
    formOpen,
    form,
    setForm,
    editingId,
    editingRule,
    formDirty,
    openCreate,
    openEdit,
    closeForm,
    saveMut,
    compute,
    remove,
    formatCurrency,
  }
}
