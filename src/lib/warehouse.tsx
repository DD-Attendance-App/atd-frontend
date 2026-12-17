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
import { useTenantQueryKey } from '../hooks/useTenantQueryKey'
import { apiGet } from './api'
import { companyStorageKey } from './tenant-query'

const STORAGE_BASE = 'atd-warehouse-id'

export type Warehouse = {
  id: string
  code: string
  name: string
  address?: string | null
  is_active: boolean
}

type WarehouseState = {
  warehouses: Warehouse[]
  activeWarehouseId: string | null
  activeWarehouse: Warehouse | null
  setActiveWarehouseId: (id: string | null) => void
  loading: boolean
  warehouseLabel: string
}

const WarehouseContext = createContext<WarehouseState | null>(null)

export function WarehouseProvider({ children }: { children: ReactNode }) {
  const { adminToken, admin } = useAuth()
  const warehousesKey = useTenantQueryKey('warehouses')
  const storageKey = companyStorageKey(STORAGE_BASE, admin?.company_id)
  const [activeWarehouseId, setId] = useState<string | null>(() => localStorage.getItem(storageKey))

  useEffect(() => {
    setId(localStorage.getItem(storageKey))
  }, [storageKey])

  const { data, isLoading } = useQuery({
    queryKey: warehousesKey,
    queryFn: () => apiGet<{ warehouses: Warehouse[] }>('/api/admin/warehouses', adminToken!),
    enabled: !!adminToken && !!admin,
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

  const activeWarehouse = warehouses.find(w => w.id === activeWarehouseId) ?? null
  const warehouseLabel = activeWarehouse
    ? `${activeWarehouse.name}${activeWarehouse.code ? ` (${activeWarehouse.code})` : ''}`
    : 'All warehouses'

  const value = useMemo(() => ({
    warehouses,
    activeWarehouseId,
    activeWarehouse,
    setActiveWarehouseId,
    loading: isLoading,
    warehouseLabel,
  }), [warehouses, activeWarehouseId, activeWarehouse, setActiveWarehouseId, isLoading, warehouseLabel])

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
