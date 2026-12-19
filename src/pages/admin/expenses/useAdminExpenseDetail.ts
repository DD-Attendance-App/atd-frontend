import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useParams } from 'react-router-dom'
import { useAuth } from '../../../auth/AuthContext'
import { apiDelete, apiGet, apiPatch, apiPost } from '../../../lib/api'
import { todayISO } from '../../../lib/format'
import { invalidateAfterExpense } from '../../../lib/invalidate'
import { tenantQueryKey } from '../../../lib/tenant-query'

export type ExpenseFund = {
  id: string
  amount: number
  given_date: string
  given_by: string
  notes?: string | null
  payment_method?: string | null
}

export type ExpenseLine = {
  id: string
  amount: number
  spend_date: string
  category: string
  description: string
}

export type ExpenseDetail = {
  trip: {
    id: string
    title: string
    category: string
    location?: string | null
    start_date: string
    status: string
    employees?: { name: string; emp_code: string } | { name: string; emp_code: string }[]
  }
  funds: ExpenseFund[]
  lines: ExpenseLine[]
  totals: { given: number; spent: number; balance: number }
}

export function useAdminExpenseDetail() {
  const { id } = useParams<{ id: string }>()
  const { adminToken, admin } = useAuth()
  const qc = useQueryClient()
  const [msg, setMsg] = useState('')
  const [fundOpen, setFundOpen] = useState(false)
  const [lineOpen, setLineOpen] = useState(false)
  const [fundForm, setFundForm] = useState({
    amount: '',
    given_by: admin?.email ?? 'Admin',
    given_date: todayISO(),
    notes: '',
    payment_method: 'cash' as 'cash' | 'upi' | 'online',
  })
  const [lineForm, setLineForm] = useState({
    amount: '',
    spend_date: todayISO(),
    category: 'misc',
    description: '',
    payment_method: 'cash',
    spend_location: '',
    notes: '',
  })

  const query = useQuery({
    queryKey: tenantQueryKey(admin?.company_id, 'expense', id),
    queryFn: () => apiGet<ExpenseDetail>(`/api/admin/expenses/${id}`, adminToken!),
    enabled: !!adminToken && !!id,
  })

  function refresh() {
    void invalidateAfterExpense(qc, id)
  }

  const addFund = useMutation({
    mutationFn: () => apiPost(`/api/admin/expenses/${id}/funds`, {
      amount: Number(fundForm.amount),
      given_by: fundForm.given_by.trim(),
      given_date: fundForm.given_date,
      notes: fundForm.notes || null,
      payment_method: fundForm.payment_method,
    }, adminToken!),
    onSuccess: () => {
      refresh()
      setFundForm(f => ({ ...f, amount: '', notes: '', payment_method: 'cash' }))
      setFundOpen(false)
      setMsg('Given entry added')
    },
    onError: (e: Error) => setMsg(e.message),
  })

  const addLine = useMutation({
    mutationFn: () => apiPost(`/api/admin/expenses/${id}/lines`, {
      amount: Number(lineForm.amount),
      spend_date: lineForm.spend_date,
      category: lineForm.category,
      description: lineForm.description.trim(),
      payment_method: lineForm.payment_method || null,
      spend_location: lineForm.spend_location || null,
      notes: lineForm.notes || null,
    }, adminToken!),
    onSuccess: () => {
      refresh()
      setLineForm(f => ({ ...f, amount: '', description: '', spend_location: '', notes: '', payment_method: 'cash' }))
      setLineOpen(false)
      setMsg('Daily expense added')
    },
    onError: (e: Error) => setMsg(e.message),
  })

  const setStatus = useMutation({
    mutationFn: (status: string) => apiPatch(`/api/admin/expenses/${id}`, { status }, adminToken!),
    onSuccess: () => { refresh(); setMsg('Status updated') },
    onError: (e: Error) => setMsg(e.message),
  })

  const delFundMut = useMutation({
    mutationFn: (fundId: string) => apiDelete(`/api/admin/expenses/${id}/funds/${fundId}`, adminToken!),
    onSuccess: () => { refresh(); setMsg('Given entry deleted') },
    onError: (e: Error) => setMsg(e.message || 'Delete failed'),
  })

  const delLineMut = useMutation({
    mutationFn: (lineId: string) => apiDelete(`/api/admin/expenses/${id}/lines/${lineId}`, adminToken!),
    onSuccess: () => { refresh(); setMsg('Expense deleted') },
    onError: (e: Error) => setMsg(e.message || 'Delete failed'),
  })

  function delFund(fundId: string) {
    if (!window.confirm('Delete this given entry?')) return
    delFundMut.mutate(fundId)
  }

  function delLine(lineId: string) {
    if (!window.confirm('Delete this expense line?')) return
    delLineMut.mutate(lineId)
  }

  return {
    id,
    ...query,
    data: query.data,
    msg,
    setMsg,
    fundOpen,
    setFundOpen,
    lineOpen,
    setLineOpen,
    fundForm,
    setFundForm,
    lineForm,
    setLineForm,
    addFund,
    addLine,
    setStatus,
    delFund,
    delLine,
  }
}