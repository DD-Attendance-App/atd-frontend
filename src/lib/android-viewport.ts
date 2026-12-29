/** Android Capacitor viewport helpers — no-ops unless called from the native shell. */

const VIEWPORT_OVERLAYS = 'interactive-widget=overlays-content'

export function applyAndroidViewportMeta(doc: Document = document): void {
  const meta = doc.querySelector('meta[name="viewport"]')
  if (!meta) return
  const parts = (meta.getAttribute('content') ?? '')
    .split(',')
    .map(s => s.trim())
    .filter(Boolean)
    .filter(s => !s.toLowerCase().startsWith('interactive-widget'))
  parts.push(VIEWPORT_OVERLAYS)
  meta.setAttribute('content', parts.join(', '))
}

export function createAndroidShellHeightLock(win: Window = window): {
  apply: () => void
  resetFloor: () => void
  dispose: () => void
} {
  const root = win.document.documentElement
  let floor = 0

  const apply = () => {
    const layoutH = Math.round(win.innerHeight)
    if (layoutH <= 0) return
    const vv = win.visualViewport
    const visualH = vv ? Math.round(vv.height) : layoutH
    const imeOpen = Boolean(vv && layoutH - visualH > 80)
    if (!imeOpen && layoutH > floor) floor = layoutH
    const h = Math.max(layoutH, floor)
    if (h > 0) root.style.setProperty('--android-shell-h', `${h}px`)
  }

  const resetFloor = () => {
    floor = 0
    apply()
  }

  const onFocusIn = (e: Event) => {
    const t = e.target
    if (!(t instanceof HTMLElement)) return
    if (!/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return
    win.requestAnimationFrame(() => {
      t.scrollIntoView({ block: 'nearest', inline: 'nearest' })
    })
  }

  win.addEventListener('resize', apply)
  win.visualViewport?.addEventListener('resize', apply)
  win.addEventListener('orientationchange', () => {
    resetFloor()
    win.setTimeout(() => apply(), 120)
    win.setTimeout(() => apply(), 400)
  })
  win.addEventListener('focus', apply)
  win.document.addEventListener('visibilitychange', apply)
  win.document.addEventListener('focusin', onFocusIn)

  apply()

  return {
    apply,
    resetFloor,
    dispose: () => {
      win.removeEventListener('resize', apply)
      win.visualViewport?.removeEventListener('resize', apply)
      win.removeEventListener('orientationchange', resetFloor)
      win.removeEventListener('focus', apply)
      win.document.removeEventListener('visibilitychange', apply)
      win.document.removeEventListener('focusin', onFocusIn)
    },
  }
}
