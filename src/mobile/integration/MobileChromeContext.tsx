import {
  createContext,
  useCallback,
  useContext,
  useLayoutEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'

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

function chromeEqual(a: MobileChromeState, b: MobileChromeState): boolean {
  return (
    a.title === b.title
    && a.subtitle === b.subtitle
    && (a.hideNav ?? false) === (b.hideNav ?? false)
    && a.stickyFooter === b.stickyFooter
  )
}

export function MobileChromeProvider({ children }: { children: ReactNode }) {
  const [chrome, setChromeState] = useState<MobileChromeState>({})

  // Do not reset chrome on pathname here: that layout effect runs after child
  // useMobileChrome effects and wiped titles every navigation. Consumers clear
  // their own chrome in the effect cleanup when they unmount.

  const setChrome = useCallback((patch: MobileChromeState) => {
    setChromeState(prev => {
      const next = { ...prev, ...patch }
      return chromeEqual(prev, next) ? prev : next
    })
  }, [])

  const value = useMemo(() => ({ chrome, setChrome }), [chrome, setChrome])

  return <MobileChromeContext.Provider value={value}>{children}</MobileChromeContext.Provider>
}

/**
 * Publishes optional app-bar / sticky-footer chrome for the active mobile route.
 * Depends on stable `setChrome` — never on the whole context object — to avoid
 * Maximum update depth loops when chrome state changes.
 */
export function useMobileChrome(patch?: MobileChromeState) {
  const ctx = useContext(MobileChromeContext)
  const setChrome = ctx?.setChrome

  useLayoutEffect(() => {
    if (!setChrome || !patch) return
    setChrome(patch)
    return () => {
      setChrome({ title: undefined, subtitle: undefined, hideNav: false, stickyFooter: undefined })
    }
  }, [setChrome, patch?.title, patch?.subtitle, patch?.hideNav, patch?.stickyFooter])

  return ctx
}
