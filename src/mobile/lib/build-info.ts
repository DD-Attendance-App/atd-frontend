/** Embedded at build time so device QA can confirm APK freshness. */
export const MOBILE_BUILD_INFO = {
  commit: typeof import.meta.env.VITE_GIT_COMMIT === 'string'
    ? import.meta.env.VITE_GIT_COMMIT
    : 'local',
  builtAt: typeof import.meta.env.VITE_BUILD_TIME === 'string'
    ? import.meta.env.VITE_BUILD_TIME
    : new Date().toISOString(),
  mode: typeof import.meta.env.MODE === 'string' ? import.meta.env.MODE : 'unknown',
} as const

export function formatMobileBuildInfo(): string {
  return `commit ${MOBILE_BUILD_INFO.commit} · ${MOBILE_BUILD_INFO.builtAt} · ${MOBILE_BUILD_INFO.mode}`
}
