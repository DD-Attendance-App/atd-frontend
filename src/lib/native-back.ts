import { App as CapApp } from '@capacitor/app'
import { isNativeApp } from './platform'

type BackHandler = () => boolean

const handlers: BackHandler[] = []

/** Register a handler; return true if the event was consumed (modal closed, etc.). */
export function pushNativeBackHandler(handler: BackHandler) {
  handlers.push(handler)
  return () => {
    const i = handlers.lastIndexOf(handler)
    if (i >= 0) handlers.splice(i, 1)
  }
}

function consumeBack(): boolean {
  for (let i = handlers.length - 1; i >= 0; i--) {
    try {
      if (handlers[i]()) return true
    } catch {
      /* ignore handler errors */
    }
  }
  return false
}

let listenerRegistered = false

export function registerNativeBackNavigation() {
  if (!isNativeApp() || listenerRegistered) return
  listenerRegistered = true

  void CapApp.addListener('backButton', ({ canGoBack }) => {
    if (consumeBack()) return
    const hash = window.location.hash.replace(/^#/, '') || '/'
    const atRoot =
      hash === '/'
      || hash === '/employee'
      || hash === '/admin'
      || hash === '/admin/onboarding'
      || hash === '/platform'
    if (canGoBack && window.history.length > 1 && !atRoot) {
      window.history.back()
      return
    }
    if (atRoot) {
      void CapApp.exitApp()
      return
    }
    if (window.history.length > 1) window.history.back()
    else void CapApp.exitApp()
  })
}