import { useState, type FormEvent } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../../auth/AuthContext'
import { apiPost } from '../../../lib/api'
import { humanizeApiError } from '../../../lib/humanize-api-error'
import { useWarehouse } from '../../../lib/warehouse'
import { tenantQueryKey } from '../../../lib/tenant-query'

export function useAdminOnboarding() {
  const { adminToken, admin, logout, refreshAdminProfile } = useAuth()
  const { warehouses, loading, setActiveWarehouseId } = useWarehouse()
  const navigate = useNavigate()
  const qc = useQueryClient()
  const [company, setCompany] = useState('')
  const [siteName, setSiteName] = useState('')
  const [code, setCode] = useState('')
  const [weeklyOff, setWeeklyOff] = useState(0)
  const [workingDays, setWorkingDays] = useState(26)
  const [selfAttendance, setSelfAttendance] = useState(true)
  const [checkIn, setCheckIn] = useState(false)
  const [seedHolidays, setSeedHolidays] = useState(false)
  const [error, setError] = useState('')
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  const displayName = admin?.display_name?.split(' ')[0] ?? admin?.email?.split('@')[0] ?? 'there'

  async function onLogoutConfirm() {
    if (!window.confirm('Sign out before finishing workspace setup?')) return
    await logout()
    navigate('/', { replace: true })
  }

  const createMut = useMutation({
    mutationFn: async () => {
      const cleanCode = code.toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 12)
      return apiPost<{ warehouse: { id: string }; company_id?: string | null }>(
        '/api/admin/onboarding/workspace',
        {
          company_name: company.trim(),
          site_name: siteName.trim(),
          code: cleanCode,
          weekly_off_weekday: weeklyOff,
          salary_working_days: workingDays,
          timezone: 'Asia/Kolkata',
          seed_india_holidays: seedHolidays,
          self_attendance_enabled: selfAttendance,
          check_in_enabled: checkIn,
        },
        adminToken!,
      )
    },
    onSuccess: async (res) => {
      await refreshAdminProfile()
      await qc.invalidateQueries({ queryKey: tenantQueryKey(admin?.company_id, 'warehouses') })
      if (res.warehouse?.id) setActiveWarehouseId(res.warehouse.id)
      navigate('/admin', { replace: true })
    },
    onError: (e: Error) => setError(humanizeApiError(e.message)),
  })

  function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError('')
    const next: Record<string, string> = {}
    if (!company.trim()) next.company = 'Enter your company name'
    if (!siteName.trim()) next.site = 'Enter a name for your first site'
    if (!code.trim()) next.code = 'Enter a short site code (e.g. HQ)'
    setFieldErrors(next)
    if (Object.keys(next).length) return
    createMut.mutate()
  }

  return {
    loading,
    hasWorkspace: warehouses.length > 0,
    company,
    setCompany,
    siteName,
    setSiteName,
    code,
    setCode,
    weeklyOff,
    setWeeklyOff,
    workingDays,
    setWorkingDays,
    selfAttendance,
    setSelfAttendance,
    checkIn,
    setCheckIn,
    seedHolidays,
    setSeedHolidays,
    error,
    fieldErrors,
    setFieldErrors,
    displayName,
    createMut,
    onSubmit,
    onLogoutConfirm,
  }
}