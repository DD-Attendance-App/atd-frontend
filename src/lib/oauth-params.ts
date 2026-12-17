/** Parse ?code= / OAuth errors from search, hash query, or custom-scheme deep links. */
export function oauthParamsFromLocation(href = window.location.href): URLSearchParams {
  const out = new URLSearchParams()
  const q = href.indexOf('?')
  if (q >= 0) {
    const raw = href.slice(q + 1).split('#')[0]
    for (const [k, v] of new URLSearchParams(raw)) out.set(k, v)
  }
  try {
    const url = new URL(href)
    for (const [k, v] of url.searchParams) out.set(k, v)
    const hash = url.hash
    const qIdx = hash.indexOf('?')
    if (qIdx >= 0) {
      for (const [k, v] of new URLSearchParams(hash.slice(qIdx + 1))) out.set(k, v)
    }
  } catch {
    /* non-standard scheme; ? query handled above */
  }
  return out
}

export function oauthCallbackPathFromDeepLink(link: string): string {
  try {
    const u = new URL(link)
    if (u.hash.startsWith('#/')) return u.hash.slice(1).split('?')[0] || '/auth/callback'
    if (u.pathname.includes('auth/callback')) return '/auth/callback'
  } catch {
    /* ignore */
  }
  return '/auth/callback'
}