import { useRef, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '../../../auth/AuthContext'
import { displayRequests } from '../../../lib/request-status'
import { apiFetch, ApiError } from '../../../lib/api'
import { useWarehouse } from '../../../lib/warehouse'
import { tenantQueryKey } from '../../../lib/tenant-query'
import { adminQueryKey, androidUi } from '../../../lib/android-ui'

export type AdminRequestRow = {
  id: string
  employee_id: string
  request_type: string
  date_from: string
  date_to?: string | null
  reason?: string
  status: string
  employees?: { name: string; emp_code: string } | { name: string; emp_code: string }[]
}

export function empLabel(r: AdminRequestRow) {
  const e = r.employees
  if (!e) return { name: 'Employee', code: '' }
  const one = Array.isArray(e) ? e[0] : e
  return { name: one?.name ?? 'Employee', code: one?.emp_code ?? '' }
}

type Decision = 'approved' | 'rejected'
type Outcome = {
  request_id: string
  status: Decision
  reviewed_by: string
  reviewed_at: string
  applied: number
}
type Preview = {
  status: 'pending' | Decision
  days: number
  target: string
  expected: {
    id: string
    employee_id: string
    warehouse_id: string | null
    request_type: string
    date_from: string
    date_to: string | null
    requested_status: string | null
    ot_hours: number | null
    reason: string | null
    marks: Record<string, { revision: string; status: string; ot_hours: number | null }>
  }
  outcome: Outcome | null
}
type Review = { preview: Preview; decision: Decision }
type Feedback = { scope: string; msg?: string; ok?: boolean; review?: Review }

function confirmed(result: Outcome | null | undefined, review: Review, reviewer: string) {
  const { preview, decision } = review
  return result?.request_id === preview.expected.id && result.status === decision && result.reviewed_by === reviewer
    && !!result.reviewed_at && Number.isFinite(Date.parse(result.reviewed_at))
    && result.applied === (decision === 'approved' ? preview.days : 0)
}

function currentOutcome(latest: Preview, review: Review, reviewer: string) {
  const { expected, outcome } = latest
  const original = review.preview.expected
  if (latest.status !== review.decision || !confirmed(outcome, review, reviewer)
    || latest.days !== review.preview.days || latest.target !== review.preview.target
    || expected.employee_id !== original.employee_id || expected.warehouse_id !== original.warehouse_id
    || expected.request_type !== original.request_type || expected.ot_hours !== original.ot_hours
    || expected.reason !== original.reason || expected.requested_status !== original.requested_status
    || expected.date_from !== original.date_from || expected.date_to !== original.date_to) return false
  if (review.decision === 'rejected') return true
  return Object.keys(expected.marks).length === latest.days && Object.entries(expected.marks).every(([date, mark]) =>
    mark.status === latest.target && mark.revision !== original.marks[date]?.revision
    && mark.ot_hours === (expected.request_type === 'ot_claim' && expected.ot_hours != null
      ? expected.ot_hours : original.marks[date]?.ot_hours ?? null))
}

export function useAdminRequests() {
  const { admin, adminToken } = useAuth()
  const { activeWarehouseId, warehouseLabel } = useWarehouse()
  const qc = useQueryClient()
  const [filter, changeFilter] = useState('pending')
  const [feedback, setFeedback] = useState<Feedback>()
  const [pending, setPending] = useState(false)
  const busy = useRef(false)
  const company = admin?.company_id
  const scope = JSON.stringify([admin?.id, company, activeWarehouseId, filter])
  const state = feedback?.scope === scope ? feedback : undefined
  const options = { token: adminToken!, headers: { 'X-Company-Id': company! } }
  const warehouse = activeWarehouseId ? '?warehouse_id=' + encodeURIComponent(activeWarehouseId) : ''
  const query = useQuery({
    queryKey: androidUi()
      ? adminQueryKey(admin, 'admin-requests', filter, activeWarehouseId)
      : tenantQueryKey(company, 'admin-requests', filter, activeWarehouseId, admin?.id),
    queryFn: ({ signal }) => {
      const qs = new URLSearchParams({ status: filter })
      if (activeWarehouseId) qs.set('warehouse_id', activeWarehouseId)
      return apiFetch<{ requests: AdminRequestRow[] }>(`/api/admin/requests?${qs}`, { ...options, signal })
    },
    select: displayRequests,
    enabled: !!adminToken && !!company,
  })

  function refresh() {
    return Promise.all(['admin-requests', 'attendance-day', 'attendance', 'dashboard', 'salary-list', 'salary', 'emp-history']
      .map(key => qc.invalidateQueries({ queryKey: tenantQueryKey(company, key) })))
  }

  async function read(id: string) {
    const data = await apiFetch<Preview>(`/api/admin/requests/${id}/review${warehouse}`, { ...options, cache: 'no-store' })
    const e = data.expected
    if (e?.id !== id || !data.target || !e.marks || !Number.isInteger(data.days) || data.days < 1
      || (activeWarehouseId && e.warehouse_id !== activeWarehouseId)
      || data.days !== 1 + (Date.parse(e.date_to ?? e.date_from) - Date.parse(e.date_from)) / 86400000
      || Object.keys(e.marks).length > data.days
      || Object.entries(e.marks).some(([day, m]) => !m.revision || !m.status || day < e.date_from
        || day > (e.date_to ?? e.date_from) || new Date(day).toISOString().slice(0, 10) !== day)) {
      throw new Error('Incomplete request preview')
    }
    return data
  }

  async function start(id: string, decision: Decision) {
    if (busy.current) return
    busy.current = true
    setPending(true)
    setFeedback(undefined)
    try {
      const preview = await read(id)
      const row = query.data?.requests.find(item => item.id === id)
      const e = preview.expected
      if (preview.status === 'pending' && row?.employee_id === e.employee_id
        && row.request_type === e.request_type && row.date_from === e.date_from
        && (row.date_to ?? null) === e.date_to && (row.reason ?? null) === e.reason) {
        setFeedback({ scope, review: { preview, decision } })
      } else {
        setFeedback({ scope, msg: 'Request changed or already reviewed. Check the updated request list.' })
        await refresh()
      }
    } catch {
      setFeedback({ scope, msg: 'Cannot load this review. Refresh requests and check your access or app version.' })
    } finally {
      busy.current = false
      setPending(false)
    }
  }

  async function submit() {
    const review = state?.review
    if (!review || !admin || busy.current) return
    busy.current = true
    setPending(true)
    const { decision, preview } = review
    const { id } = preview.expected
    const success = decision === 'approved' ? `Approved for ${preview.days} ${preview.days === 1 ? 'day' : 'days'}.` : 'Rejected.'
    try {
      let failure: unknown
      try {
        // Send only once. A decision requires the exact preview the reviewer confirmed.
        const response = await apiFetch<{ outcome: Outcome }>(`/api/admin/requests/${id}${warehouse}`, {
          ...options, method: 'PATCH', body: JSON.stringify({ decision, expected: preview.expected }),
        })
        if (confirmed(response?.outcome, review, admin.id)) {
          setFeedback({ scope, ok: true, msg: success })
          return
        }
      } catch (error) {
        failure = error
      }
      const latest = await read(id).catch(() => null)
      if (failure instanceof ApiError && failure.status >= 400 && failure.status < 500) {
        const retry = failure.status === 409 && latest?.status === 'pending'
          && latest.expected.employee_id === preview.expected.employee_id
          && latest.expected.warehouse_id === preview.expected.warehouse_id
          && latest.expected.reason === preview.expected.reason
        setFeedback({
          scope, msg: retry ? 'Request or attendance changed, or payroll is locked. Review the refreshed details.' : failure.message,
          review: retry ? { preview: latest, decision } : undefined,
        })
      } else if (latest && currentOutcome(latest, review, admin.id)) {
        setFeedback({ scope, ok: true, msg: 'Verified from the latest records. ' + success })
      } else {
        setFeedback({ scope, msg: failure instanceof ApiError && failure.status === 503
          ? 'Review unavailable. Check the request status before trying again.'
          : 'Decision unconfirmed. Check the request status before trying again.' })
      }
    } finally {
      try {
        await refresh()
      } finally {
        busy.current = false
        setPending(false)
      }
    }
  }

  return {
    ...query, filter, warehouseLabel, msg: state?.msg, ok: state?.ok,
    setFilter: (value: string) => { changeFilter(value); setFeedback(undefined) },
    requests: query.data?.requests ?? [],
    actions: {
      allowed: !!company && !!admin?.permissions.includes('requests:review') && query.isSuccess,
      pending, review: state?.review, cancel: () => setFeedback(undefined), start, submit,
    },
  }
}
