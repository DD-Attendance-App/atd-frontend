import {
  createContext,
  useCallback,
  useContext,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react'

/** Route chrome metadata — primitives only (safe for effect deps). */
export type MobileChromeMeta = {
  title?: string
  subtitle?: string
  hideNav?: boolean
}

/** Public registration shape (stickyFooter is NOT stored in React state). */
export type MobileChromeState = MobileChromeMeta & {
  stickyFooter?: ReactNode
}

type StickyFooterStore = {
  node: ReactNode
  listeners: Set<() => void>
}

type ChromeApi = {
  setMeta: (patch: MobileChromeMeta) => void
  publishStickyFooter: (node: ReactNode) => void
  subscribeStickyFooter: (listener: () => void) => () => void
  getStickyFooter: () => ReactNode
}

/**
 * Split contexts so pages that only *publish* chrome do not re-render when
 * metadata state updates (that feedback was a second #185 path).
 */
const MobileChromeApiContext = createContext<ChromeApi | null>(null)
const MobileChromeReadContext = createContext<MobileChromeMeta>({})

function metaEqual(a: MobileChromeMeta, b: MobileChromeMeta): boolean {
  return (
    a.title === b.title
    && a.subtitle === b.subtitle
    && (a.hideNav ?? false) === (b.hideNav ?? false)
  )
}

export function MobileChromeProvider({ children }: { children: ReactNode }) {
  const [chrome, setChromeState] = useState<MobileChromeMeta>({})
  const footerStoreRef = useRef<StickyFooterStore>({
    node: null,
    listeners: new Set(),
  })

  const setMeta = useCallback((patch: MobileChromeMeta) => {
    setChromeState(prev => {
      const next = { ...prev, ...patch }
      return metaEqual(prev, next) ? prev : next
    })
  }, [])

  const publishStickyFooter = useCallback((node: ReactNode) => {
    const store = footerStoreRef.current
    if (Object.is(store.node, node)) return
    store.node = node
    store.listeners.forEach(listener => listener())
  }, [])

  const subscribeStickyFooter = useCallback((listener: () => void) => {
    const store = footerStoreRef.current
    store.listeners.add(listener)
    return () => {
      store.listeners.delete(listener)
    }
  }, [])

  const getStickyFooter = useCallback(() => footerStoreRef.current.node, [])

  const api = useMemo(
    () => ({
      setMeta,
      publishStickyFooter,
      subscribeStickyFooter,
      getStickyFooter,
    }),
    [setMeta, publishStickyFooter, subscribeStickyFooter, getStickyFooter],
  )

  return (
    <MobileChromeApiContext.Provider value={api}>
      <MobileChromeReadContext.Provider value={chrome}>
        {children}
      </MobileChromeReadContext.Provider>
    </MobileChromeApiContext.Provider>
  )
}

/** Layouts only: subscribe to title / subtitle / hideNav. */
export function useMobileChromeState(): MobileChromeMeta {
  return useContext(MobileChromeReadContext)
}

/**
 * Pages: publish chrome via the stable API context only.
 * Does not subscribe to metadata state — avoids publisher ↔ state feedback (#185).
 */
export function useMobileChrome(patch?: MobileChromeState) {
  const api = useContext(MobileChromeApiContext)
  const setMeta = api?.setMeta
  const publishStickyFooter = api?.publishStickyFooter

  const title = patch?.title
  const subtitle = patch?.subtitle
  const hideNav = patch?.hideNav
  const stickyFooter = patch?.stickyFooter

  useLayoutEffect(() => {
    if (!setMeta || patch === undefined) return
    setMeta({ title, subtitle, hideNav: hideNav ?? false })
    return () => {
      setMeta({ title: undefined, subtitle: undefined, hideNav: false })
    }
  }, [setMeta, title, subtitle, hideNav])

  // Publish without cleanup-on-every-render (avoids null→node churn). Clear only on unmount.
  useLayoutEffect(() => {
    if (!publishStickyFooter || patch === undefined) return
    publishStickyFooter(stickyFooter ?? null)
  })

  useLayoutEffect(() => {
    if (!publishStickyFooter || patch === undefined) return
    return () => {
      publishStickyFooter(null)
    }
  }, [publishStickyFooter])
}

/** Sticky action bar host — external store, not React context state. */
export function MobileChromeStickySlot() {
  const api = useContext(MobileChromeApiContext)
  const node = useSyncExternalStore(
    api?.subscribeStickyFooter ?? (() => () => {}),
    api?.getStickyFooter ?? (() => null),
    () => null,
  )
  if (node == null) return null
  return <div className="m3-sticky-foot">{node}</div>
}
