import { useCallback, useEffect, useState } from 'react'
import { CalendarCheck } from 'lucide-react'
import {
  connectionStatusCopy,
  probeBackendConnection,
  type BackendConnectionState,
} from '../lib/backend-connection'
import { isNativeApp } from '../lib/platform'
import { androidUi } from '../lib/android-ui'
import { Spinner } from './ui'

type Props = {
  label?: string
  /** When true, run a bounded health probe before showing the label. */
  probe?: boolean
}

/** Full-screen hold while workspace membership is resolved — avoids admin shell flash. */
export function WorkspacePreparing({ label = 'Preparing workspace…', probe = true }: Props) {
  const [state, setState] = useState<BackendConnectionState>(probe ? 'connecting' : 'ready')
  const [detail, setDetail] = useState<string | undefined>()

  const runProbe = useCallback(() => {
    if (!probe) {
      setState('ready')
      return
    }
    setState('connecting')
    setDetail(undefined)
    void probeBackendConnection({
      onProgress: next => setState(next),
    }).then(result => {
      if (result.state === 'ready') {
        setState('ready')
        return
      }
      setState(result.state)
      setDetail(result.detail)
    })
  }, [probe])

  useEffect(() => {
    if (androidUi() && probe) return
    runProbe()
  }, [probe, runProbe])

  const copy = androidUi() && state === 'connecting' ? { title: 'Starting Attivro...', sub: 'Checking your session' } : state === 'ready'
    ? { title: label.includes('Sign') ? label : 'Loading workspace data', sub: label }
    : connectionStatusCopy(state)
  const fail = state === 'offline' || state === 'timeout' || state === 'error'
  const pulse = !fail && state !== 'ready'
  const native = isNativeApp()

  return (
    <div className="onboard-overlay onboard-overlay--boot" aria-busy={!fail} data-testid="workspace-preparing">
      <div className="onboard-overlay__backdrop" aria-hidden />
      <div className="onboard-overlay__center">
        <div className={`workspace-boot glass-card${native ? ' workspace-boot--native' : ''}`}>
          <div className={`workspace-boot__logo${pulse ? ' is-pulse' : ''}`} aria-hidden>
            <CalendarCheck size={22} />
          </div>
          <div className="workspace-boot__text">
            {!fail && <Spinner size={16} />}
            <span>{copy.title}</span>
          </div>
          <p className="workspace-boot__sub">{detail || copy.sub}</p>
          {fail && (
            <button type="button" className="btn btn--primary" style={{ marginTop: 12 }} onClick={runProbe}>
              Retry
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
