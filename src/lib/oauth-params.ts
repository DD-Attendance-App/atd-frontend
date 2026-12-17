/** Parse ?code= / OAuth errors from search + HashRouter hash query (Capacitor Android). */
export function oauthParamsFromLocation(href = window.location.href): URLSearchParams {
  const url = new URL(href)
  const out = new URLSearchParams(url.searchParams)
  const hash = url.hash
  const qIdx = hash.indexOf('?')
  if (qIdx >= 0) {
    const hashQs = hash.slice(qIdx + 1)
    for (const [k, v] of new URLSearchParams(hashQs)) out.set(k, v)
  }
  if (hash.includes('error') || hash.includes('error_description')) {
    const inner = hash.match(/\?([^#]+)/)
    if (inner?.[1]) {
      for (const [k, v] of new URLSearchParams(inner[1])) out.set(k, v)
    }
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