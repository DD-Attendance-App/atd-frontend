import { Link } from 'react-router-dom'
import { Pencil, Plus, Power, Trash2 } from 'lucide-react'
import { AttendanceSettingsSheets } from '../../../pages/admin/settings/AttendanceSettingsSheets'
import { useAttendanceSettingsAdmin } from '../../../pages/admin/settings/useAttendanceSettingsAdmin'
import { usePayrollSettings } from '../../../pages/admin/settings/usePayrollSettings'
import { Spinner } from '../../../components/ui'
import { useMobileChrome } from '../../integration/MobileChromeContext'
import { M3Block, M3List, M3Muted, M3Row, M3Small } from '../../components/ui-helpers'
import { MobileErrorBlock, MobileSettingsSkeleton } from '../shared/mobile-states'

export function SettingsAttendanceMobileContent() {
  const a = useAttendanceSettingsAdmin()
  const payroll = usePayrollSettings()
  useMobileChrome({ title: 'Attendance types', subtitle: 'Codes, colors, salary rules' })

  if (a.isLoading) return <MobileSettingsSkeleton />
  if (a.error) return <MobileErrorBlock message={(a.error as Error).message} onRetry={() => void a.refetch()} />

  return (
    <>
      <Link to="/admin/settings" className="m3-btn m3-btn--ghost" style={{ width: 'auto', marginBottom: 12, minHeight: 36 }}>‹ Settings</Link>
      <M3Small style={{ marginBottom: 8 }}>Payroll divisor (days per month)</M3Small>
      <M3Row gap={8} style={{ marginBottom: 16, flexWrap: 'wrap' }}>
        <input
          type="number"
          min={1}
          max={31}
          className="m3-input-row"
          style={{ flex: 1, minWidth: 80 }}
          value={payroll.draftValue}
          onChange={e => payroll.setDraft(e.target.value)}
        />
        <button type="button" className="m3-btn m3-btn--primary" style={{ flex: '0 0 auto' }}
          disabled={!payroll.dirty || payroll.saveMut.isPending}
          onClick={() => payroll.saveMut.mutate()}>
          {payroll.saveMut.isPending ? 'Saving…' : 'Save'}
        </button>
      </M3Row>
      {payroll.msg && <p className="m3-field-hint" style={{ marginBottom: 12 }}>{payroll.msg}</p>}
      <M3Row gap={8} style={{ marginBottom: 12 }}>
        <button type="button" className="m3-btn m3-btn--primary" style={{ flex: 1 }} onClick={a.openCreate}><Plus size={18} /> Add type</button>
      </M3Row>
      {a.msg && <p className={`m3-field-hint${/fail|error|cannot/i.test(a.msg) ? ' m3-field-hint--error' : ' m3-field-hint--ok'}`} style={{ marginBottom: 8 }}>{a.msg}</p>}
      <M3Small style={{ marginBottom: 8 }}>Attendance types</M3Small>
      <M3List style={{ marginBottom: 16 }}>
        {a.settings.map(s => {
          const rowBusy = a.busyId === s.id
          return (
            <M3Row key={s.id} gap={8} style={{ opacity: s.is_active ? 1 : 0.55, marginBottom: 10, flexWrap: 'wrap' }}>
              <M3Block
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 8,
                  background: s.color || 'var(--m3-surface-variant)',
                  color: s.text_color || 'var(--m3-text)',
                  display: 'grid',
                  placeItems: 'center',
                  fontWeight: 800,
                  fontSize: '0.75rem',
                }}
              >
                {s.code}
              </M3Block>
              <M3Block style={{ flex: 1, minWidth: 120 }}>
                <div style={{ fontWeight: 700 }}>{s.label}</div>
                <M3Muted>{s.calc_type}{s.multiplier != null && s.multiplier !== 1 ? ` · ×${s.multiplier}` : ''}</M3Muted>
              </M3Block>
              <M3Row gap={6}>
                <button type="button" className="m3-icon-btn" aria-label={`Edit ${s.code}`} disabled={rowBusy} onClick={() => a.openEdit(s)}><Pencil size={18} /></button>
                <button type="button" className="m3-icon-btn" aria-label={s.is_active ? `Disable ${s.code}` : `Enable ${s.code}`} disabled={rowBusy} onClick={() => void a.toggleActive(s)}>
                  {rowBusy ? <Spinner size={16} /> : <Power size={18} />}
                </button>
                <button type="button" className="m3-icon-btn" aria-label={`Delete ${s.code}`} disabled={rowBusy || s.is_system} onClick={() => void a.removeSetting(s)}><Trash2 size={18} /></button>
              </M3Row>
            </M3Row>
          )
        })}
      </M3List>
      <AttendanceSettingsSheets a={a} />
    </>
  )
}
