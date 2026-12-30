import { useIsMutating, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '../../../auth/AuthContext'
import { ApiError, apiDownload, apiFetch } from '../../../lib/api'
import { adminQueryKey, androidUi } from '../../../lib/android-ui'
import { invalidateAfterAttendance } from '../../../lib/invalidate'
import { tenantQueryKey } from '../../../lib/tenant-query'
import { useWarehouse } from '../../../lib/warehouse'

export type AttendancePolicy = {
  self_attendance_enabled: boolean
  self_attendance_require_approval: boolean
  check_in_enabled: boolean
  auto_mark_weekly_offs: boolean
  auto_mark_holidays: boolean
  attendance_reminder_enabled: boolean
  attendance_reminder_hour: number
  missing_lookback_days: number
  salary_working_days: number
  timezone: string
  holiday_region_code?: string | null
}

const WEEKDAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

export type Holiday = {
  id: string
  company_id?: string
  holiday_date: string
  name: string
  kind: string
  is_active: boolean
  warehouse_id: string | null
  region_code: string | null
}
type HolidayInput = Pick<Holiday, 'holiday_date' | 'name' | 'kind'> & Partial<Pick<Holiday, 'warehouse_id' | 'region_code'>>
export const HOLIDAY_KIND_LABELS: Record<string, string> = {
  national: 'Official public holiday',
  state: 'Optional regional holiday',
  festival: 'Company festival',
  custom: 'Company-specific holiday',
}
export function holidayKindLabel(kind: string) {
  return HOLIDAY_KIND_LABELS[kind] ?? kind
}
type Offs = { supports_expected_weekdays?: boolean; weekly_offs: Array<{ weekday: number; warehouse_id: string | null; is_active?: boolean }> }
type PolicyRes = { policy: AttendancePolicy; supports_expected_policy?: boolean }
type HolidayList = { holidays: Holiday[] }

function companyOffDays(data: Offs) {
  const rows = data.weekly_offs.filter(o => o.warehouse_id == null)
  // No schedule inherits Sunday. Inactive rows represent an explicit empty schedule.
  if (!rows.length) return [0]
  return rows.filter(o => o.is_active !== false).map(o => o.weekday).sort()
}

export function automationError(error: unknown) {
  if (error instanceof ApiError && error.status === 401) return 'Sign in again to access this calendar.'
  if (error instanceof ApiError && error.status === 403) return 'You do not have permission for this company or site.'
  const message = error instanceof Error ? error.message : ''
  if (!/^Policy saved\./.test(message) && /23505|uq_company_holidays_scope|duplicate key|holiday already exists/i.test(message)) {
    return 'A holiday already exists for this date, site and region. Edit it or choose another date.'
  }
  if (/policy saved|changed elsewhere|could not confirm|may have been sent|already started|check the attendance register|calendar setup|weekly offs require a server update/i.test(message)) return message
  if (error instanceof ApiError && [400, 404, 405, 422].includes(error.status)) {
    return 'The server rejected this change. Check the values and whether the server supports this app version.'
  }
  if (error instanceof ApiError && error.status === 409) return 'The calendar changed. Reload and review your changes.'
  return 'Could not complete this action. Check your connection and reload before trying again.'
}

function snapshot({ holiday_date, name, kind, is_active, region_code }: Holiday) {
  return { holiday_date, name, kind, is_active, region_code: region_code ?? null }
}

export function useAttendanceAutomation(year = new Date().getFullYear()) {
  const { adminToken, admin } = useAuth()
  const { activeWarehouseId } = useWarehouse()
  const qc = useQueryClient()
  const companyId = admin?.company_id

  const enabled = !!adminToken && !!admin?.id && !!companyId
  const siteReady = enabled && (!androidUi() || !!activeWarehouseId)
  const canRead = siteReady && !!admin?.permissions?.some(p => p === 'settings:view' || p === 'settings:edit')
  const root = '/api/admin/attendance'
  const opts = { token: adminToken!, headers: { 'X-Company-Id': companyId! } }
  const mutationKey = adminQueryKey(admin, 'automation-write')
  const busy = useIsMutating({ mutationKey }) > 0
  const mutation = { mutationKey, retry: false, networkMode: 'always' as const }
  const policyKey = adminQueryKey(admin, 'att-policy')
  const offsKey = adminQueryKey(admin, 'weekly-offs')
  const holidayKeyFor = (target: number) => adminQueryKey(admin, 'holidays', target, activeWarehouseId)
  const holidayKey = holidayKeyFor(year)
  const readPolicy = async ({ signal }: { signal: AbortSignal }) => {
    const data = await apiFetch<PolicyRes>(root + '/policy', { ...opts, signal, cache: 'no-store' })
    if (!data?.policy) throw new Error('Could not verify attendance policy.')
    return data
  }
  const readOffs = async ({ signal }: { signal: AbortSignal }) => {
    const data = await apiFetch<Offs>(root + '/weekly-offs', { ...opts, signal, cache: 'no-store' })
    if (!Array.isArray(data?.weekly_offs)) throw new Error('Could not verify weekly offs.')
    return data
  }
  const readHolidays = async ({ signal }: { signal: AbortSignal }, targetYear = year) => {
    const qs = new URLSearchParams({ year: String(targetYear) })
    if (activeWarehouseId) qs.set('warehouse_id', activeWarehouseId)
    const data = await apiFetch<HolidayList>(root + '/holidays?' + qs, { ...opts, signal, cache: 'no-store' })
    if (!Array.isArray(data?.holidays) || data.holidays.some(h =>
      !h?.id || typeof h.name !== 'string' || !h.holiday_date?.startsWith(targetYear + '-') ||
      (h.company_id != null && h.company_id !== companyId) ||
      (activeWarehouseId && h.warehouse_id && h.warehouse_id !== activeWarehouseId)
    )) throw new Error('Could not verify the holiday calendar.')
    return data
  }

  const policyQ = useQuery({ queryKey: policyKey, queryFn: readPolicy, enabled: canRead })
  const offsQ = useQuery({ queryKey: offsKey, queryFn: readOffs, enabled: canRead })
  const holidaysQ = useQuery({ queryKey: holidayKey, queryFn: readHolidays, enabled: canRead })
  const missingQ = useQuery({
    queryKey: adminQueryKey(admin, 'missing-att', activeWarehouseId),
    queryFn: ({ signal }) => {
      const qs = new URLSearchParams()
      if (activeWarehouseId) qs.set('warehouse_id', activeWarehouseId)
      return apiFetch<{ missing: Array<{ employee_id: string; name: string; emp_code: string; date: string; day_kind: string }>; from: string; to: string }>(
        `/api/admin/attendance/missing?${qs}`, { ...opts, signal },
      )
    },
    enabled: siteReady && !!admin?.permissions.includes('attendance:edit'),
  })

  const denied = [policyQ.error, offsQ.error, holidaysQ.error].some(
    error => error instanceof ApiError && [401, 403].includes(error.status),
  )
  const readable = canRead && !denied
  const companyOffs = readable && offsQ.data ? companyOffDays(offsQ.data) : []
  const holidays = readable ? holidaysQ.data?.holidays ?? [] : []
  const refresh = (...resources: string[]) => {
    for (const resource of resources) void qc.invalidateQueries({ queryKey: tenantQueryKey(companyId, resource) })
  }

  // Never replay an ambiguous write. A fresh read can confirm a lost response;
  // an explicit rejection remains an error even if another writer saved the value.
  async function confirm<T>(
    write: () => Promise<unknown>,
    key: readonly unknown[],
    queryFn: (ctx: { signal: AbortSignal }) => Promise<T>,
    matches: (value: T) => boolean,
  ) {
    let rejection: unknown
    try {
      await write()
    } catch (error) {
      if (error instanceof ApiError && error.status >= 400 && error.status < 500) {
        if (error.status !== 409 && !/duplicate key|holiday already exists|uq_company_holidays_scope/i.test(error.message)) throw error
        rejection = error
      }
      if (error instanceof ApiError && /calendar setup|apply v10 migration/i.test(error.message)) {
        throw new Error('Calendar setup is incomplete. Ask your administrator to check the server version.')
      }
    }
    await qc.cancelQueries({ queryKey: key, exact: true })
    const latest = await qc.fetchQuery({ queryKey: key, queryFn, staleTime: 0, retry: false }).catch(error => {
      throw rejection ?? error
    })
    if (rejection) {
      if (matches(latest)) return latest
      throw rejection
    }
    if (!matches(latest)) throw new Error('Could not confirm your changes. Reload and review before retrying.')
    return latest
  }

  const savePolicy = useMutation({
    ...mutation,
    onMutate: async (patch) => {
      const changes = Object.fromEntries(Object.entries(patch).filter(([key]) => key !== 'expected'))
      await qc.cancelQueries({ queryKey: policyKey })
      const prev = qc.getQueryData<PolicyRes>(policyKey)
      if (prev?.policy) {
        qc.setQueryData<PolicyRes>(policyKey, {
          ...prev,
          policy: { ...prev.policy, ...changes } as AttendancePolicy,
        })
      }
      return { prev }
    },
    onSuccess: result => {
      qc.setQueryData(policyKey, result)
    },
    onError: (error, _patch, ctx) => {
      if (error instanceof ApiError && error.status === 409) {
        void qc.invalidateQueries({ queryKey: policyKey })
        return
      }
      if (error instanceof Error && /could not confirm your changes/i.test(error.message)) {
        void qc.invalidateQueries({ queryKey: policyKey })
        return
      }
      if (ctx?.prev) qc.setQueryData(policyKey, ctx.prev)
    },
    mutationFn: async (patch: Partial<AttendancePolicy> & { expected?: Partial<AttendancePolicy> }) => {
      const changes = Object.entries(patch).filter(([key]) => key !== 'expected')
      const paired = policyQ.data?.supports_expected_policy === true
      const body = paired ? patch : Object.fromEntries(changes)
      const result = await confirm(
        () => apiFetch(root + '/policy', { ...opts, method: 'PATCH', body: JSON.stringify(body) }),
        policyKey, readPolicy, data => changes.every(([key, value]) => data.policy[key as keyof AttendancePolicy] === value),
      )
      refresh('day-kind', 'missing-att')
      return result
    },
  })

  const saveOffs = useMutation({
    ...mutation,
    mutationFn: async (days: number[] | { weekdays: number[]; expected: number[] }) => {
      // Legacy servers ignore expected_weekdays and delete before inserting.
      if (offsQ.data?.supports_expected_weekdays !== true) {
        throw new Error('Weekly offs require a server update. Your changes are still here.')
      }
      const weekdays = [...(Array.isArray(days) ? days : days.weekdays)].sort()
      const expected = Array.isArray(days) ? companyOffs : days.expected
      const result = await confirm(
        () => apiFetch(root + '/weekly-offs', { ...opts, method: 'PUT', body: JSON.stringify({
          warehouse_id: null, weekdays, expected_weekdays: expected,
        }) }),
        offsKey, readOffs, data => (!androidUi() || data.supports_expected_weekdays === true) &&
          companyOffDays(data).join() === weekdays.join(),
      )
      refresh('day-kind', 'missing-att')
      return result
    },
  })

  const addHoliday = useMutation({
    ...mutation,
    mutationFn: async (body: HolidayInput) => {
      const sameScope = (h: Holiday) => h.holiday_date === body.holiday_date &&
        (h.warehouse_id ?? null) === (body.warehouse_id ?? null) && (h.region_code ?? null) === (body.region_code ?? null)
      const target = Number(body.holiday_date.slice(0, 4))
      const key = holidayKeyFor(target)
      if (qc.getQueryData<HolidayList>(key)?.holidays.some(h => sameScope(h) && h.is_active)) {
        throw new ApiError('Holiday already exists', 409)
      }
      await confirm(
        () => apiFetch(root + '/holidays', { ...opts, method: 'POST', body: JSON.stringify(body) }),
        key, ctx => readHolidays(ctx, target), data => data.holidays.some(h => sameScope(h) && h.name === body.name && h.kind === body.kind && h.is_active),
      )
      refresh('day-kind', 'missing-att')
    },
  })

  const editHoliday = useMutation({
    ...mutation,
    mutationFn: async ({ original, patch }: { original: Holiday; patch: Partial<Pick<Holiday, 'name' | 'holiday_date'>> }) => {
      const target = Number((patch.holiday_date ?? original.holiday_date).slice(0, 4))
      await confirm(
        () => apiFetch(root + '/holidays/' + original.id, {
          ...opts, method: 'PATCH', body: JSON.stringify({ ...patch, expected: snapshot(original) }),
        }),
        holidayKeyFor(target), ctx => readHolidays(ctx, target), data => data.holidays.some(h => h.id === original.id && h.warehouse_id === original.warehouse_id && h.region_code === original.region_code &&
          Object.entries(patch).every(([key, value]) => h[key as keyof Holiday] === value)),
      )
      if (target !== year) {
        // Only the original year lost a row. The destination was just verified.
        await qc.cancelQueries({ queryKey: holidayKey, exact: true })
        qc.setQueryData<HolidayList>(holidayKey, previous => previous && {
          holidays: previous.holidays.filter(h => h.id !== original.id),
        })
      }
      refresh('day-kind', 'missing-att')
    },
  })

  const importHolidays = useMutation({
    ...mutation,
    mutationFn: async (rows: HolidayInput[]) => {
      const result = await apiFetch<{ created: number; skipped: Array<{ holiday_date: string; reason: string }> }>(
        root + '/holidays/import',
        { ...opts, method: 'POST', body: JSON.stringify({ holidays: rows }) },
      )
      const years = [...new Set(rows.map(row => Number(row.holiday_date.slice(0, 4))))]
      await Promise.all(years.map(target => qc.invalidateQueries({ queryKey: holidayKeyFor(target) })))
      refresh('day-kind', 'missing-att')
      return result
    },
  })

  const downloadHolidayTemplate = async () => {
    await apiDownload(root + '/holidays/template', opts.token, 'holiday-template.csv')
  }

  const deleteHoliday = useMutation({
    ...mutation,
    mutationFn: async (id: string) => {
      const original = holidays.find(h => h.id === id)
      if (!original) throw new ApiError('Holiday changed elsewhere', 409)
      await confirm(
        () => apiFetch(root + '/holidays/' + id, { ...opts, method: 'DELETE', body: JSON.stringify({ expected: snapshot(original) }) }),
        holidayKey, readHolidays, data => !data.holidays.some(h => h.id === id),
      )
      refresh('day-kind', 'missing-att')
    },
  })

  const autoMark = useMutation({
    ...mutation,
    mutationFn: async () => {
      const { result } = await apiFetch<{ result: { marked: number; skipped_existing?: number; skipped_protected?: number; skipped_policy: number; error?: string } }>(
        root + '/auto-mark', { ...opts, method: 'POST', body: JSON.stringify({ warehouse_id: activeWarehouseId }) },
      )
      if (!result || result.error || !Number.isInteger(result.marked)) throw new Error('Could not confirm auto-mark. Check the attendance register.')
      return result
    },
    onSettled: () => {
      void invalidateAfterAttendance(qc, companyId)
      refresh('missing-att')
    },
  })

  const runReminders = useMutation({
    ...mutation,
    mutationFn: async () => {
      const result = await apiFetch<{ missing_count: number; notifications: number; push?: { sent: number; failed: number; skipped: number } }>(
        root + '/reminders/run', { ...opts, method: 'POST', body: '{}' },
      )
      if (!Number.isInteger(result.notifications) || !Number.isInteger(result.missing_count)) {
        throw new Error('Reminders may have been sent. Check notifications before retrying.')
      }
      return result
    },
    onSettled: () => refresh('missing-att', 'notifications'),
  })

  return {
    WEEKDAY_LABELS,
    policy: readable ? policyQ.data?.policy : undefined,
    siteReady, activeWarehouseId, denied: denied || (siteReady && !canRead),
    policyReady: readable && policyQ.isSuccess,
    offsReady: readable && offsQ.isSuccess,
    offsLoading: offsQ.isLoading,
    offsAvailable: readable && !!offsQ.data,
    legacyOffs: !!offsQ.data && offsQ.data.supports_expected_weekdays !== true,
    policyLoading: policyQ.isLoading || offsQ.isLoading,
    settingsReady: readable && policyQ.isSuccess && offsQ.isSuccess,
    holidaysReady: readable && holidaysQ.isSuccess,
    holidaysRefreshing: holidaysQ.isFetching && !!holidaysQ.data,
    retryHolidays: () => holidaysQ.refetch(),
    policyError: policyQ.error || offsQ.error,
    holidaysLoading: holidaysQ.isLoading,
    holidaysError: holidaysQ.error,
    missingError: missingQ.error,
    busy,
    canEdit: readable && !!admin?.permissions.includes('settings:edit'),
    canRun: readable && !!admin?.permissions.includes('attendance:edit'),
    reload: () => Promise.all([policyQ.refetch(), offsQ.refetch()]),
    companyOffs,
    holidays,
    missing: readable ? missingQ.data?.missing ?? [] : [],
    missingRange: readable && missingQ.data ? { from: missingQ.data.from, to: missingQ.data.to } : null,
    savePolicy,
    saveOffs,
    addHoliday,
    editHoliday,
    deleteHoliday,
    importHolidays,
    downloadHolidayTemplate,
    autoMark,
    runReminders,
    refetchMissing: () => missingQ.refetch(),
  }
}
