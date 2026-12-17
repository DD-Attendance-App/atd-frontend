import { useEffect } from 'react'

/** Clears "Redirecting…" when user backs out of Google OAuth without completing sign-in. */
export function useResetGoogleRedirectState(setGoogleBusy: (busy: boolean) => void) {
  useEffect(() => {
    const reset = () => setGoogleBusy(false)
    reset()
    const onPageShow = (e: PageTransitionEvent) => {
      if (e.persisted) reset()
    }
    const onVis = () => {
      if (document.visibilityState === 'visible') reset()
    }
    window.addEventListener('pageshow', onPageShow)
    document.addEventListener('visibilitychange', onVis)
    return () => {
      window.removeEventListener('pageshow', onPageShow)
      document.removeEventListener('visibilitychange', onVis)
    }
  }, [setGoogleBusy])
}