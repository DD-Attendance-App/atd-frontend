import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { useQuery } from '@tanstack/react-query'
import { useAuth } from '../auth/AuthContext'
import { adminQueryKey, androidUi } from './android-ui'
import { ApiError, apiFetch, apiGet } from './api'
import { companyStorageKey } from './tenant-query'

const STORAGE_BASE = 'atd-warehouse-id'

export type Warehouse = {
  id: string
  code: string
  name: string
  address?: string | null
  is_active: boolean
  company_id?: string | null
}

export async function loadAndroidWarehouses(token: string, company: string, signal: AbortSignal) {
  const result = await apiFetch<{ warehouses: Warehouse[] }>('/api/admin/warehouses', {
    token, signal, headers: { 'X-Company-Id': company },
  })
  if (!Array.isArray(result.warehouses) || result.warehouses.some(w => w.company_id && w.company_id !== company)) {
    throw new ApiError('Could not verify workspace access.', 403)
  }
  return result
}

type WarehouseState = {
  warehouses: Warehouse[]
  activeWarehouseId: string | null
  activeWarehouse: Warehouse | null
  setActiveWarehouseId: (id: string | null) => void
  loading: boolean
  error: Error | null
  retry: () => void
  warehouseLabel: string
}

const WarehouseContext = createContext<WarehouseState | null>(null)

export function WarehouseProvider({ children }: { children: ReactNode }) {
  const { adminToken, admin } = useAuth()
  const warehousesKey = adminQueryKey(admin, 'warehouses')
  const storageKey = companyStorageKey(STORAGE_BASE, admin?.company_id)
  const [activeWarehouseId, setId] = useState<string | null>(() => localStorage.getItem(storageKey))

  useEffect(() => {
    setId(localStorage.getItem(storageKey))
  }, [storageKey])

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: warehousesKey,
    queryFn: ({ signal }) => androidUi() && admin?.company_id
      ? loadAndroidWarehouses(adminToken!, admin.company_id, signal)
      : apiGet<{ warehouses: Warehouse[] }>('/api/admin/warehouses', adminToken!),
    enabled: !!adminToken && !!admin,
    ...(androidUi() && {
      retryOnMount: false,
      retry: (attempt: number, failure: Error) =>
        attempt < 1 && !(failure instanceof ApiError && [401, 403].includes(failure.status)),
    }),
  })

  const warehouses = useMemo(
    () => (data?.warehouses ?? []).filter(w => w.is_active),
    [data?.warehouses],
  )

  useEffect(() => {
    if (!warehouses.length) return
    if (activeWarehouseId && warehouses.some(w => w.id === activeWarehouseId)) return
    const first = warehouses[0].id
    setId(first)
    localStorage.setItem(storageKey, first)
  }, [warehouses, activeWarehouseId, storageKey])

  const setActiveWarehouseId = useCallback((id: string | null) => {
    setId(id)
    if (id) localStorage.setItem(storageKey, id)
    else localStorage.removeItem(storageKey)
  }, [storageKey])

  const activeWarehouse = warehouses.find(w => w.id === activeWarehouseId) ?? (androidUi() ? warehouses[0] : null) ?? null
  const selectedId = androidUi() ? activeWarehouse?.id ?? null : activeWarehouseId
  const warehouseLabel = activeWarehouse
    ? `${activeWarehouse.name}${activeWarehouse.code ? ` (${activeWarehouse.code})` : ''}`
    : 'All warehouses'

  const value = useMemo(() => ({
    warehouses,
    activeWarehouseId: selectedId,
    activeWarehouse,
    setActiveWarehouseId,
    loading: isLoading,
    error,
    retry: () => void refetch(),
    warehouseLabel,
  }), [warehouses, selectedId, activeWarehouse, setActiveWarehouseId, isLoading, error, refetch, warehouseLabel])

  return <WarehouseContext.Provider value={value}>{children}</WarehouseContext.Provider>
}

export function useWarehouse() {
  const ctx = useContext(WarehouseContext)
  if (!ctx) throw new Error('useWarehouse must be used within WarehouseProvider')
  return ctx
}

/** Optional hook when provider may be absent (e.g. employee portal). */
export function useWarehouseOptional() {
  return useContext(WarehouseContext)
}
