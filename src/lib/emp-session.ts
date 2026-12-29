export function employeeTokenExpiryMs(token: string): number | null {
  try {
    const payload = token.split('.')[1]
    if (!payload) return null
    const json = JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/'))) as { exp?: number }
    return typeof json.exp === 'number' ? json.exp * 1000 : null
  } catch {
    return null
  }
}

export function employeeTokenNeedsRefresh(token: string, now = Date.now(), windowMs = 2 * 60 * 60 * 1000) {
  const exp = employeeTokenExpiryMs(token)
  return exp != null && exp - now <= windowMs
}
