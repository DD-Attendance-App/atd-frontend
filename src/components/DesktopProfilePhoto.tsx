import { useRef, useState } from 'react'
import { Camera, Trash2 } from 'lucide-react'
import { apiDelete, apiUpload } from '../lib/api'
import { humanizeApiError } from '../lib/humanize-api-error'
import { prepareWebProfileAvatar } from '../lib/web-profile-avatar'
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
      const blob = await prepareWebProfileAvatar(file)
      const fd = new FormData()
      fd.append('file', blob, 'avatar.jpg')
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

  const changeLabel = photoUrl ? 'Change profile photo' : 'Upload photo'

  return (
    <div className="web-profile-photo">
      <div className="web-profile-photo__ring">
        {photoUrl
          ? <img src={photoUrl} alt="" className="web-profile-photo__img" />
          : <span className="web-profile-photo__initials" aria-hidden>{initials}</span>}
        <button
          type="button"
          className="web-profile-photo__cam"
          disabled={busy}
          aria-label={changeLabel}
          onClick={() => fileRef.current?.click()}
        >
          {busy ? <Spinner size={14} /> : <Camera size={14} />}
        </button>
      </div>
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        hidden
        onChange={e => { void onFile(e.target.files?.[0]); e.target.value = '' }}
      />
      <div className="web-profile-photo__actions">
        <button type="button" className="btn btn--ghost btn--sm" disabled={busy} onClick={() => fileRef.current?.click()}>
          {changeLabel}
        </button>
        {photoUrl && (
          <button type="button" className="btn btn--ghost btn--sm" disabled={busy} onClick={() => void onRemove()}>
            <Trash2 size={14} /> Remove
          </button>
        )}
      </div>
      {err && <p className="field-error" role="alert">{err}</p>}
    </div>
  )
}
