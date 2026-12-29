type Props = {
  initials: string
  src?: string | null
  size?: number
  editable?: boolean
  onEdit?: () => void
}

export function M3Avatar({ initials, src, size = 72, editable, onEdit }: Props) {
  return (
    <div className="m3-avatar-wrap" style={{ width: size, height: size }}>
      {src ? (
        <img className="m3-avatar-img" src={src} alt="" width={size} height={size} />
      ) : (
        <div className="m3-avatar-fallback" style={{ width: size, height: size, fontSize: size * 0.32 }}>{initials}</div>
      )}
      {editable && (
        <button type="button" className="m3-avatar-edit" aria-label="Change photo" onClick={onEdit}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden>
            <path d="M4 16.5V20h3.5L18 9.5 14.5 6 4 16.5Z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
          </svg>
        </button>
      )}
    </div>
  )
}