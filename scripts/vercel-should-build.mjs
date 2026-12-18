/**
 * Vercel ignoreCommand hook: exit 0 = skip deployment, exit 1 = build.
 * @see https://vercel.com/docs/project-configuration/vercel-json#ignorecommand
 */
import { execFileSync } from 'node:child_process'

const INFRA_ONLY = [
  /^\.github\/workflows\//,
  /^scripts\/(assert-publish-version|verify-release-apk|publish-android-apk|release-version|vercel-should-build)\.mjs$/,
  /^vercel\.json$/,
  /^docs\/ATTIVRO_ANDROID\.md$/,
]

function listChangedFiles() {
  try {
    const out = execFileSync('git', ['diff', '--name-only', 'HEAD^', 'HEAD'], {
      encoding: 'utf8',
    })
    return out
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean)
  } catch {
    return null
  }
}

const msg = process.env.VERCEL_GIT_COMMIT_MESSAGE ?? ''
if (/\[(vercel skip|skip vercel)\]/i.test(msg)) {
  console.log('Commit message requests Vercel skip.')
  process.exit(0)
}

const files = listChangedFiles()
if (!files?.length) {
  console.log('No parent diff (initial or shallow); proceeding with build.')
  process.exit(1)
}

const infraOnly = files.every((f) => INFRA_ONLY.some((re) => re.test(f)))
if (infraOnly && process.env.VERCEL_ENV === 'production') {
  console.log(`Infrastructure-only change (${files.join(', ')}); skip production build.`)
  process.exit(0)
}

console.log('Application or mixed changes; proceed with build.')
process.exit(1)