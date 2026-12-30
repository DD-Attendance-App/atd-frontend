import { useRef, useState, type ReactNode } from 'react'
import { LogOut } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Spinner } from '../../../components/ui'
import { apiDelete, apiUpload } from '../../../lib/api'
import { humanizeApiError } from '../../../lib/humanize-api-error'
import { M3Block, M3Div, M3Muted, M3Row } from '../../components/ui-helpers'
import { M3Avatar } from '../../ui/M3Avatar'
import { M3BottomSheet } from '../../ui/M3BottomSheet'
import { formatAvatarMaxSize, validateAvatarFile } from '../../../lib/avatar-upload'
import { compressImageFile } from '../../ui/compress-image'

export function ProfileHero({
  initials,
  name,
  subtitle,
  badge,
  photoUrl,
  onChangePhoto,
  children,
}: {
  initials: string
  name: string
  subtitle?: string
  badge?: string
  photoUrl?: string | null
  onChangePhoto?: () => void
  children?: ReactNode
}) {
  return (
    <M3Div className="m3-profile-hero m3-profile-hero--center">
      <div style={{ display: 'flex', justifyContent: 'center' }}>
        <M3Avatar initials={initials} src={photoUrl} size={88} editable={Boolean(onChangePhoto)} onEdit={onChangePhoto} />
      </div>
      <div className="m3-profile-hero__name" style={{ marginTop: 12 }}>{name}</div>
      {subtitle && <M3Muted style={{ marginTop: 4, display: 'block' }}>{subtitle}</M3Muted>}
      {badge && <span className="m3-chip m3-chip--success m3-profile-hero__badge">{badge}</span>}
      {children}
    </M3Div>
  )
}

export function ProfileSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="m3-profile-section">
      <h2 className="m3-section-label">{title}</h2>
      <M3Div className="m3-list m3-profile-details">{children}</M3Div>
    </section>
  )
}

export function ProfileDetailRow({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="m3-list-row m3-profile-detail-row">
      <M3Muted style={{ flex: '0 0 38%', fontSize: '0.75rem' }}>{label}</M3Muted>
      <span style={{ flex: 1, fontWeight: 600, textAlign: 'right', wordBreak: 'break-word' }}>{value}</span>
    </div>
  )
}

export function ProfilePrefLink({
  to,
  icon,
  title,
  description,
}: {
  to: string
  icon: ReactNode
  title: string
  description: string
}) {
  return (
    <Link to={to} className="m3-list-row m3-list-row--tap m3-profile-link" style={{ textDecoration: 'none' }}>
      <span className="m3-profile-link__icon">{icon}</span>
      <M3Block style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontWeight: 700 }}>{title}</div>
        <M3Muted style={{ fontSize: '0.75rem' }}>{description}</M3Muted>
      </M3Block>
      <span className="m3-chevron" aria-hidden>›</span>
    </Link>
  )
}

export function ProfileSignOutBlock({ onSignOut }: { onSignOut: () => void | Promise<void> }) {
  return (
    <M3Div className="m3-profile-signout">
      <button type="button" className="m3-btn m3-btn--signout" onClick={() => void onSignOut()}>
        <LogOut size={18} /> Sign out
      </button>
    </M3Div>
  )
}

export function ProfilePhotoSheet({
  open,
  onClose,
  token,
  uploadPath,
  deletePath,
  hasUploaded,
  onDone,
}: {
  open: boolean
  onClose: () => void
  token: string
  uploadPath: string
  deletePath: string
  hasUploaded?: boolean
  onDone: () => Promise<void>
}) {
  const fileRef = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [preview, setPreview] = useState<string | null>(null)

  async function onFile(file: File | undefined) {
    if (!file) return
    const validation = validateAvatarFile(file)
    if (validation) {
      setErr(validation)
      return
    }
    setErr('')
    setBusy(true)
    try {
      const blob = await compressImageFile(file)
      setPreview(URL.createObjectURL(blob))
      const fd = new FormData()
      fd.append('file', blob, 'avatar.jpg')
      await apiUpload(uploadPath, fd, token)
      await onDone()
      onClose()
    } catch (e) {
      setErr(humanizeApiError(e instanceof Error ? e.message : 'Upload failed'))
    } finally {
      setBusy(false)
    }
  }

  async function onRemove() {
    setErr('')
    setBusy(true)
    try {
      await apiDelete(deletePath, token)
      setPreview(null)
      await onDone()
      onClose()
    } catch (e) {
      setErr(humanizeApiError(e instanceof Error ? e.message : 'Remove failed'))
    } finally {
      setBusy(false)
    }
  }

  if (!open) return null
  return (
    <M3BottomSheet
      title="Profile photo"
      subtitle={`PNG, JPEG or WebP · max ${formatAvatarMaxSize()}. Photos are compressed before upload.`}
      onClose={onClose}
    >
      {preview && <img src={preview} alt="" style={{ width: 96, height: 96, borderRadius: '50%', objectFit: 'cover', margin: '0 auto 12px', display: 'block' }} />}
      {err && <p className="m3-field-hint m3-field-hint--error">{err}</p>}
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        className="sr-only"
        onChange={e => void onFile(e.target.files?.[0])}
      />
      <M3Row gap={8} style={{ flexDirection: 'column' }}>
        <button type="button" className="m3-btn m3-btn--primary" disabled={busy} onClick={() => fileRef.current?.click()}>
          {busy && <Spinner size={16} />} Choose photo
        </button>
        {hasUploaded && (
          <button type="button" className="m3-btn m3-btn--tonal" disabled={busy} onClick={() => void onRemove()}>
            Remove photo
          </button>
        )}
      </M3Row>
    </M3BottomSheet>
  )
}

export function profileInitials(name?: string | null, second?: string | null) {
  const base = (name || second || 'A').trim()
  const parts = base.split(/\s+/).filter(Boolean)
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase()
  return base.slice(0, 2).toUpperCase()
}

export function formatRoleLabel(role?: string | null) {
  if (!role) return 'Administrator'
  return role.replace(/[_-]+/g, ' ').replace(/\b\w/g, c => c.toUpperCase())
}