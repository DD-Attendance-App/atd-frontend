/** Where Supabase OAuth / email links should return (web + Capacitor). */
export function getAuthRedirectUrl(): string {
  if (typeof window === 'undefined') return ''
  const base = window.location.origin + window.location.pathname
  return base.replace(/\/$/, '') + '/'
}

/** E.164 for India (+91 ten-digit mobile). */
export function normalizeIndiaPhone(input: string): string {
  const trimmed = input.trim()
  if (trimmed.startsWith('+')) {
    const digits = trimmed.slice(1).replace(/\D/g, '')
    return `+${digits}`
  }
  const digits = trimmed.replace(/\D/g, '')
  if (digits.length === 10) return `+91${digits}`
  if (digits.length === 12 && digits.startsWith('91')) return `+${digits}`
  return `+${digits}`
}