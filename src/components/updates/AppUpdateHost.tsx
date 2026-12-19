import { useEffect, useState } from 'react'
import {
  checkForAppUpdate,
  isAndroidInAppUpdatesEnabled,
  startAndroidUpdateLifecycle,
  subscribeUpdateChecks,
  type UpdateCheckResult,
} from '../../lib/releases/update-service'
import type { ReleaseManifest } from '../../lib/releases/manifest'
import type { AppVersionInfo } from '../../plugins/attivro-app-update'
import { AppUpdateDialog } from './AppUpdateDialog'
import { UpdateErrorBoundary } from './UpdateErrorBoundary'

const STARTUP_DEFER_MS = 250

export function AppUpdateHost() {
  const [dialog, setDialog] = useState<{
    mandatory: boolean
    installed: AppVersionInfo
    release: ReleaseManifest
  } | null>(null)
  const [manualMessage, setManualMessage] = useState('')

  useEffect(() => {
    if (!isAndroidInAppUpdatesEnabled()) return
    let cleanup: (() => void) | undefined
    const timer = window.setTimeout(() => {
      cleanup = startAndroidUpdateLifecycle()
    }, STARTUP_DEFER_MS)
    return () => {
      window.clearTimeout(timer)
      cleanup?.()
    }
  }, [])

  useEffect(() => {
    const unsub = subscribeUpdateChecks((result: UpdateCheckResult) => {
      if (result.status === 'update_available') {
        setDialog({
          mandatory: result.mandatory,
          installed: result.installed,
          release: result.release,
        })
        setManualMessage('')
      } else if (result.status === 'error') {
        setManualMessage(result.message)
      } else if (result.status === 'skipped_channel') {
        setManualMessage(result.message)
      } else if (result.status === 'up_to_date') {
        setManualMessage('You are on the latest Attivro build.')
      }
    })
    return () => {
      unsub()
    }
  }, [])

  useEffect(() => {
    const onManual = () => {
      void checkForAppUpdate({ manual: true }).catch(() => {})
    }
    window.addEventListener('attivro:check-updates', onManual)
    return () => window.removeEventListener('attivro:check-updates', onManual)
  }, [])

  useEffect(() => {
    if (!manualMessage) return
    const t = setTimeout(() => setManualMessage(''), 4000)
    return () => clearTimeout(t)
  }, [manualMessage])

  if (!isAndroidInAppUpdatesEnabled()) return null

  return (
    <UpdateErrorBoundary>
      {manualMessage && (
        <div role="status" className="app-update-toast" aria-live="polite">
          {manualMessage}
        </div>
      )}
      {dialog && (
        <AppUpdateDialog
          open
          mandatory={dialog.mandatory}
          installed={dialog.installed}
          release={dialog.release}
          onClose={() => setDialog(null)}
        />
      )}
    </UpdateErrorBoundary>
  )
}