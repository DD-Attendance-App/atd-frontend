import { createContext, useContext, useLayoutEffect, useMemo, useState, type ReactNode } from 'react'
import { useLocation } from 'react-router-dom'

export type MobileChromeState = {
  title?: string
  subtitle?: string
  hideNav?: boolean
  stickyFooter?: ReactNode
}

type Ctx = {
  chrome: MobileChromeState
  setChrome: (patch: MobileChromeState) => void
}

const MobileChromeContext = createContext<Ctx | null>(null)

export function MobileChromeProvider({ children }: { children: ReactNode }) {
  const [chrome, setChromeState] = useState<MobileChromeState>({})
  const location = useLocation()

  useLayoutEffect(() => {
    setChromeState({})
  }, [location.pathname])

  const setChrome = (patch: MobileChromeState) => {
    setChromeState(prev => ({ ...prev, ...patch }))
  }

  const value = useMemo(() => ({ chrome, setChrome }), [chrome])

  return <MobileChromeContext.Provider value={value}>{children}</MobileChromeContext.Provider>
}

export function useMobileChrome(patch?: MobileChromeState) {
  const ctx = useContext(MobileChromeContext)
  useLayoutEffect(() => {
    if (!ctx || !patch) return
    ctx.setChrome(patch)
    return () => ctx.setChrome({ title: undefined, subtitle: undefined, hideNav: false, stickyFooter: undefined })
  }, [ctx, patch?.title, patch?.subtitle, patch?.hideNav, patch?.stickyFooter])
  return ctx
}