import { CalendarCheck } from 'lucide-react'
import { Spinner } from './ui'

/** Full-screen hold while workspace membership is resolved — avoids admin shell flash. */
export function WorkspacePreparing({ label = 'Preparing workspace…' }: { label?: string }) {
  return (
    <div className="onboard-overlay onboard-overlay--boot" aria-busy="true">
      <div className="onboard-overlay__backdrop" aria-hidden />
      <div className="onboard-overlay__center">
        <div className="workspace-boot glass-card">
          <div className="workspace-boot__logo" aria-hidden>
            <CalendarCheck size={22} />
          </div>
          <div className="workspace-boot__text">
            <Spinner size={16} />
            <span>{label}</span>
          </div>
        </div>
      </div>
    </div>
  )
}