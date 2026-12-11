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
import { apiGet } from './api'

const STORAGE_KEY = 'atd-warehouse-id'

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
  const [activeWarehouseId, setId] = useState<string | null>(() => localStorage.getItem(STORAGE_KEY))

  const { data, isLoading } = useQuery({
    queryKey: ['warehouses'],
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
    localStorage.setItem(STORAGE_KEY, first)
  }, [warehouses, activeWarehouseId])

  const setActiveWarehouseId = useCallback((id: string | null) => {
    setId(id)
    if (id) localStorage.setItem(STORAGE_KEY, id)
    else localStorage.removeItem(STORAGE_KEY)
  }, [])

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
