import { useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { scopeQueryStatus } from '../../../lib/query-scope'
import { useAuth } from '../../../auth/AuthContext'
import { useModalNativeBack } from '../../../hooks/useModalNativeBack'
import { apiGet, apiPatch, apiPost } from '../../../lib/api'
import { formatCurrency, todayISO } from '../../../lib/format'
import { invalidateAfterEmployee } from '../../../lib/invalidate'
import { useWarehouse } from '../../../lib/warehouse'
import type { ArchiveReason, ArchivedEmployee, Employee } from '../../../types'
import { adminQueryKey, androidUi } from '../../../lib/android-ui'
import { sanitizeEmployeePinDigits, validateEmployeePin } from '../../../lib/login-validation'

export type EmployeeFormState = {
  name: string
  emp_code: string
  phone: string
  monthly_salary: string
  joining_date: string
  pin: string
  warehouse_id: string
}

export const ARCHIVE_OPTIONS: { value: ArchiveReason; label: string; hint: string }[] = [
  { value: 'long_leave', label: 'Long leave', hint: 'Away for a long period — keep on file' },
  { value: 'exited', label: 'Exited', hint: 'Left the company — history stays' },
  { value: 'archived', label: 'Remove from roster', hint: 'Hide from active list — records kept' },
]

export function reasonLabel(reason: ArchiveReason) {
  return ARCHIVE_OPTIONS.find(o => o.value === reason)?.label ?? 'Archived'
}

function qs(warehouseId: string | null | undefined, extra?: Record<string, string>) {
  const p = new URLSearchParams()
  if (warehouseId) p.set('warehouse_id', warehouseId)
  if (extra) for (const [k, v] of Object.entries(extra)) p.set(k, v)
  const s = p.toString()
  return s ? `?${s}` : ''
}

export function useAdminEmployeesPage() {
  const { admin, adminToken } = useAuth()
  const { warehouses, activeWarehouseId, warehouseLabel } = useWarehouse()
  const qc = useQueryClient()
  const [creating, setCreating] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [archiving, setArchiving] = useState<Employee | null>(null)
  const [archiveReason, setArchiveReason] = useState<ArchiveReason>('exited')
  const [showArchive, setShowArchive] = useState(false)
  const [form, setForm] = useState<EmployeeFormState>(() => ({
    name: '', emp_code: '', phone: '', monthly_salary: '', joining_date: todayISO(), pin: '',
    warehouse_id: activeWarehouseId ?? '',
  }))
  const [msg, setMsg] = useState('')
  const [search, setSearch] = useState('')

  const now = new Date()
  const month = now.getMonth() + 1
  const year = now.getFullYear()

  const emptyForm = useMemo((): EmployeeFormState => ({
    name: '', emp_code: '', phone: '', monthly_salary: '', joining_date: todayISO(), pin: '',
    warehouse_id: activeWarehouseId ?? warehouses[0]?.id ?? '',
  }), [activeWarehouseId, warehouses])

  const employeeQuery = useQuery({
    queryKey: adminQueryKey(admin, 'employees', activeWarehouseId, 'active'),
    queryFn: () => apiGet<{ employees: Employee[] }>(
      `/api/admin/employees${qs(activeWarehouseId)}`,
      adminToken!,
    ),
    enabled: !!adminToken,
    ...(androidUi() ? { staleTime: 45_000 } : {}),
  })
  const { data, error, refetch, isSuccess } = employeeQuery
  const employeeScope = scopeQueryStatus(employeeQuery, isSuccess, !!adminToken)

  const archivedQ = useQuery({
    queryKey: adminQueryKey(admin, 'employees', activeWarehouseId, 'inactive'),
    queryFn: () => apiGet<{ employees: ArchivedEmployee[] }>(
      `/api/admin/employees${qs(activeWarehouseId, { status: 'inactive' })}`,
      adminToken!,
    ),
    enabled: !!adminToken && showArchive,
  })

  const formOpen = creating || !!editingId
  const employees = employeeScope.scopeReady ? (data?.employees ?? []) : []
  const filteredEmployees = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return employees
    return employees.filter(e => (
      e.name.toLowerCase().includes(q)
      || e.emp_code.toLowerCase().includes(q)
      || (e.phone?.toLowerCase().includes(q) ?? false)
    ))
  }, [employees, search])
  const editingEmp = editingId ? employees.find(e => e.id === editingId) : null
  const formBaseline: EmployeeFormState = editingEmp
    ? {
      name: editingEmp.name,
      emp_code: editingEmp.emp_code,
      phone: editingEmp.phone ?? '',
      monthly_salary: String(editingEmp.monthly_salary ?? 0),
      joining_date: editingEmp.joining_date?.slice(0, 10) || todayISO(),
      pin: '',
      warehouse_id: editingEmp.warehouse_id ?? editingEmp.warehouse?.id ?? '',
    }
    : emptyForm
  const formDirty = formOpen && JSON.stringify(form) !== JSON.stringify(formBaseline)
  const archived = archivedQ.data?.employees ?? []

  function openCreate() {
    setEditingId(null)
    setCreating(true)
    setForm({ ...emptyForm, warehouse_id: activeWarehouseId ?? warehouses[0]?.id ?? '' })
    setMsg('')
  }

  function openEdit(emp: Employee) {
    setCreating(false)
    setEditingId(emp.id)
    setForm({
      name: emp.name,
      emp_code: emp.emp_code,
      phone: emp.phone ?? '',
      monthly_salary: String(emp.monthly_salary ?? 0),
      joining_date: emp.joining_date?.slice(0, 10) || todayISO(),
      pin: '',
      warehouse_id: emp.warehouse_id ?? emp.warehouse?.id ?? '',
    })
    setMsg('')
  }

  function closeForm() {
    setCreating(false)
    setEditingId(null)
    setForm(emptyForm)
  }

  useModalNativeBack(formOpen && !androidUi(), closeForm, { dirty: formDirty })
  useModalNativeBack(!!archiving && !androidUi(), () => setArchiving(null))

  const saveMut = useMutation({
    mutationFn: async (livePin?: string) => {
      const pin = sanitizeEmployeePinDigits(livePin ?? form.pin)
      if (pin) {
        const pinErr = validateEmployeePin(pin)
        if (pinErr) throw new Error(pinErr)
      }
      const payload = {
        name: form.name.trim(),
        emp_code: form.emp_code.trim(),
        phone: form.phone || null,
        monthly_salary: Number(form.monthly_salary),
        joining_date: form.joining_date,
        warehouse_id: form.warehouse_id || null,
        ...(pin ? { pin } : {}),
      }
      if (editingId) {
        return apiPatch(`/api/admin/employees/${editingId}`, payload, adminToken!)
      }
      return apiPost('/api/admin/employees', {
        ...payload,
        pin: pin || null,
      }, adminToken!)
    },
    onSuccess: () => {
      const wasEdit = !!editingId
      void invalidateAfterEmployee(qc, admin?.company_id)
      closeForm()
      setMsg(wasEdit ? 'Employee updated' : 'Employee added')
    },
    onError: (e: Error) => setMsg(e.message),
  })

  const archiveMut = useMutation({
    mutationFn: ({ emp, reason }: { emp: Employee; reason: ArchiveReason }) =>
      apiPost(`/api/admin/employees/${emp.id}/archive`, { reason }, adminToken!),
    onSuccess: (_data, { emp, reason }) => {
      void invalidateAfterEmployee(qc, admin?.company_id)
      if (!androidUi()) void qc.invalidateQueries({ queryKey: adminQueryKey(admin, 'employees', activeWarehouseId, 'inactive') })
      setArchiving(null)
      setMsg(`${emp.name} moved to ${reasonLabel(reason).toLowerCase()} — records kept`)
      setShowArchive(true)
    },
    onError: (e: Error) => setMsg(e.message),
  })

  const restoreMut = useMutation({
    mutationFn: (emp: ArchivedEmployee) =>
      apiPost(`/api/admin/employees/${emp.id}/restore`, {}, adminToken!),
    onSuccess: (_data, emp) => {
      void invalidateAfterEmployee(qc, admin?.company_id)
      if (!androidUi()) void qc.invalidateQueries({ queryKey: adminQueryKey(admin, 'employees', activeWarehouseId, 'inactive') })
      setMsg(`${emp.name} restored to active list`)
    },
    onError: (e: Error) => setMsg(e.message),
  })

  function startArchive(emp: Employee) {
    setMsg('')
    setArchiveReason('exited')
    setArchiving(emp)
  }

  return {
    admin,
    warehouses,
    activeWarehouseId,
    warehouseLabel,
    month,
    year,
    employees,
    filteredEmployees,
    isLoading: employeeScope.scopeLoading,
    scopeLoading: employeeScope.scopeLoading,
    scopeRefreshing: employeeScope.scopeRefreshing,
    listReady: employeeScope.scopeReady,
    error,
    refetch,
    refreshAfterImport: () => invalidateAfterEmployee(qc, admin?.company_id),
    search,
    setSearch,
    msg,
    setMsg,
    showArchive,
    setShowArchive,
    archivedQ,
    archived,
    openCreate,
    openEdit,
    formOpen,
    form,
    setForm,
    formDirty,
    editingId,
    closeForm,
    saveMut,
    archiving,
    setArchiving,
    archiveReason,
    setArchiveReason,
    archiveMut,
    restoreMut,
    startArchive,
    formatCurrency,
  }
}
