/** Serialize admin session hydration (OAuth can fire multiple callbacks at once). */
const inFlight = new Map<string, Promise<void>>()

export function runOncePerToken(token: string, job: () => Promise<void>): Promise<void> {
  const hit = inFlight.get(token)
  if (hit) return hit
  const p = job().finally(() => {
    inFlight.delete(token)
  })
  inFlight.set(token, p)
  return p
}
