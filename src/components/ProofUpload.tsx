import { useRef, useState } from 'react'
import { FileImage, Loader2, X } from 'lucide-react'
import { apiUpload } from '../lib/api'
import { newOperationKey } from '../lib/expense-operation-store'

type Proof = { url: string; name: string; storage_ref?: string }

type Props = {
  uploadPath: string
  token: string
  value: Proof | null
  onChange: (proof: Proof | null) => void
  label?: string
  hint?: string
  required?: boolean
}

export function ProofUpload({
  uploadPath,
  token,
  value,
  onChange,
  label = 'Proof (screenshot / slip)',
  hint,
  required,
}: Props) {
  const inputRef = useRef<HTMLInputElement>(null)
  const operationKeyRef = useRef<string | null>(null)
  const lastFileRef = useRef<string>('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  async function onFile(file: File | null) {
    if (!file) return
    setErr('')
    setBusy(true)
    try {
      const fileId = `${file.name}:${file.size}:${file.lastModified}`
      if (lastFileRef.current !== fileId || !operationKeyRef.current) {
        operationKeyRef.current = newOperationKey()
        lastFileRef.current = fileId
      }
      const fd = new FormData()
      fd.append('file', file)
      const joiner = uploadPath.includes('?') ? '&' : '?'
      const res = await apiUpload<Proof>(
        `${uploadPath}${joiner}operation_key=${operationKeyRef.current}`,
        fd,
        token,
      )
      onChange({ url: res.url, name: res.name || file.name, storage_ref: res.storage_ref })
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Upload failed')
      onChange(null)
    } finally {
      setBusy(false)
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  return (
    <div className="field">
      <label>
        {label}{required ? ' *' : ''}
      </label>
      {hint && <div className="proof-upload__hint">{hint}</div>}
      {value ? (
        <div className="proof-upload__preview">
          {/\.(png|jpe?g|webp|gif)$/i.test(value.name) || /image/i.test(value.url) ? (
            <a href={value.url} target="_blank" rel="noreferrer" className="proof-upload__thumb-wrap">
              <img src={value.url} alt={value.name} className="proof-upload__thumb" />
            </a>
          ) : (
            <a href={value.url} target="_blank" rel="noreferrer" className="proof-upload__file">
              <FileImage size={16} /> {value.name}
            </a>
          )}
          <button type="button" className="btn btn--ghost btn--sm" onClick={() => onChange(null)} aria-label="Remove proof">
            <X size={14} />
          </button>
        </div>
      ) : (
        <button
          type="button"
          className="proof-upload__btn"
          disabled={busy}
          onClick={() => inputRef.current?.click()}
        >
          {busy ? <Loader2 size={16} className="spin" /> : <FileImage size={16} />}
          {busy ? 'Uploading…' : 'Choose image / PDF'}
        </button>
      )}
      <input
        ref={inputRef}
        type="file"
        accept="image/*,application/pdf"
        hidden
        onChange={e => onFile(e.target.files?.[0] ?? null)}
      />
      {err && <div className="proof-upload__err">{err}</div>}
    </div>
  )
}
