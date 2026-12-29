import { useRef, useState } from 'react'
import { apiDelete, apiUpload } from '../lib/api'
import { humanizeApiError } from '../lib/humanize-api-error'
import { Spinner } from './ui'

export function DesktopProfilePhoto({
  token,
  photoUrl,
  initials,
  uploadPath,
  deletePath,
  onDone,
}: {
  token: string
  photoUrl?: string | null
  initials: string
  uploadPath: string
  deletePath: string
  onDone: () => Promise<void>
}) {
  const fileRef = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  async function onFile(file: File | undefined) {
    if (!file) return
    setErr('')
    setBusy(true)
    try {
      const fd = new FormData()
      fd.append('file', file)
      await apiUpload(uploadPath, fd, token)
      await onDone()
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
      await onDone()
    } catch (e) {
      setErr(humanizeApiError(e instanceof Error ? e.message : 'Could not remove the photo'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="profile-card__avatar" style={{ display: 'grid', gap: 8, justifyItems: 'center' }}>
      {photoUrl
        ? <img src={photoUrl} alt="" width={72} height={72} style={{ borderRadius: '50%', objectFit: 'cover' }} />
        : <span aria-hidden>{initials}</span>}
      <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" hidden
        onChange={e => { void onFile(e.target.files?.[0]); e.target.value = '' }} />
      <button type="button" className="btn btn--ghost btn--sm" disabled={busy} onClick={() => fileRef.current?.click()}>
        {busy ? <Spinner size={14} /> : photoUrl ? 'Replace photo' : 'Upload photo'}
      </button>
      {photoUrl && (
        <button type="button" className="btn btn--ghost btn--sm" disabled={busy} onClick={() => void onRemove()}>
          Remove photo
        </button>
      )}
      {err && <p className="field-error" role="alert">{err}</p>}
    </div>
  )
}
