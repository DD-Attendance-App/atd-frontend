import type { ReactNode } from 'react'
import { BrowserRouter, HashRouter } from 'react-router-dom'
import { isNativeApp } from '../lib/platform'

/** Hash URLs on native so deep links work without a server fallback. */
export function AppRouter({ children }: { children: ReactNode }) {
  if (isNativeApp()) {
    return <HashRouter>{children}</HashRouter>
  }
  return <BrowserRouter>{children}</BrowserRouter>
}