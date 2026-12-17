import { Suspense, type ReactNode } from 'react'
import { LoadingState } from './ui'

export function RouteSuspense({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={
      <div className="page-stack" style={{ padding: 'var(--app-pad)' }}>
        <LoadingState />
      </div>
    }>
      {children}
    </Suspense>
  )
}