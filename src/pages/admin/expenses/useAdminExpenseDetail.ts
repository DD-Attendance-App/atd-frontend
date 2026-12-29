import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useParams } from 'react-router-dom'
import { useAuth } from '../../../auth/AuthContext'
import { apiDelete, apiDownload, apiGet, apiPatch, apiPost, apiUpload } from '../../../lib/api'
import { ensureFundOperation, readFundOperation, writeFundOperation } from '../../../lib/expense-operation-store'
import { todayISO } from '../../../lib/format'
import { invalidateAfterExpense } from '../../../lib/invalidate'
import { adminQueryKey } from '../../../lib/android-ui'

export type ExpenseFund = {
  id: string
  amount: number
  given_date: string
  given_by: string
  notes?: string | null
  payment_method?: string | null
  proof_url?: string | null
  proof_name?: string | null
}

export type ExpenseLine = {
  id: string
  amount: number
  spend_date: string
  category: string
  description: string
  proof_url?: string | null
  proof_name?: string | null
  spend_location?: string | null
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
  const [fundProof, setFundProof] = useState<{ url: string; name: string; storage_ref?: string } | null>(null)
  const [lineProof, setLineProof] = useState<{ url: string; name: string; storage_ref?: string } | null>(null)
  const [bulkBusy, setBulkBusy] = useState(false)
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
    queryKey: adminQueryKey(admin, 'expense', id),
    queryFn: () => apiGet<ExpenseDetail>(`/api/admin/expenses/${id}`, adminToken!),
    enabled: !!adminToken && !!id,
  })

  function refresh() {
    void invalidateAfterExpense(qc, id, admin?.company_id)
  }

  const addFund = useMutation({
    mutationFn: () => {
      const needsProof = fundForm.payment_method === 'upi' || fundForm.payment_method === 'online'
      if (needsProof && !fundProof) throw new Error('Payment screenshot required for UPI / online')
      const fingerprint = JSON.stringify({
        amount: fundForm.amount,
        given_by: fundForm.given_by,
        given_date: fundForm.given_date,
        notes: fundForm.notes,
        payment_method: fundForm.payment_method,
        proof: fundProof?.storage_ref ?? fundProof?.url ?? null,
      })
      const op = readFundOperation(admin?.company_id, id!) ?? ensureFundOperation(admin?.company_id, id!, fingerprint)
      setMsg('Recording cash given…')
      return apiPost(`/api/admin/expenses/${id}/funds`, {
        amount: Number(fundForm.amount),
        given_by: fundForm.given_by.trim(),
        given_date: fundForm.given_date,
        notes: fundForm.notes || null,
        payment_method: fundForm.payment_method,
        proof_url: fundProof?.storage_ref ?? fundProof?.url ?? null,
        proof_name: fundProof?.name ?? null,
        operation_key: op.fundKey,
      }, adminToken!)
    },
    onSuccess: () => {
      writeFundOperation(admin?.company_id, id!, null)
      refresh()
      setFundForm(f => ({ ...f, amount: '', notes: '', payment_method: 'cash' }))
      setFundProof(null)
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
      proof_url: lineProof?.storage_ref ?? lineProof?.url ?? null,
      proof_name: lineProof?.name ?? null,
    }, adminToken!),
    onSuccess: () => {
      refresh()
      setLineForm(f => ({ ...f, amount: '', description: '', spend_location: '', notes: '', payment_method: 'cash' }))
      setLineProof(null)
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

  async function downloadTemplate() {
    if (!id || !adminToken) return
    try {
      await apiDownload(`/api/admin/expenses/${id}/lines/template`, adminToken, 'expense_lines.xlsx')
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Download failed')
    }
  }

  async function onBulkFile(file: File | null) {
    if (!file || !id || !adminToken) return
    setBulkBusy(true)
    setMsg('')
    try {
      const fd = new FormData()
      fd.append('file', file)
      const res = await apiUpload<{ inserted: number; skipped_errors?: string[] }>(
        `/api/admin/expenses/${id}/lines/bulk`,
        fd,
        adminToken,
      )
      refresh()
      const skip = res.skipped_errors?.length ? ` (${res.skipped_errors.length} rows skipped)` : ''
      setMsg(`Bulk upload: ${res.inserted} expenses added${skip}`)
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Bulk upload failed')
    } finally {
      setBulkBusy(false)
    }
  }

  return {
    id,
    adminToken,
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
    fundProof,
    setFundProof,
    lineProof,
    setLineProof,
    addFund,
    addLine,
    setStatus,
    delFund,
    delLine,
    downloadTemplate,
    onBulkFile,
    bulkBusy,
  }
}
