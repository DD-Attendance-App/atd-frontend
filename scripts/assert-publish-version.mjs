/**
 * Guard production publish: version must exceed live + repo manifest; object must not exist.
 * Usage: node scripts/assert-publish-version.mjs --version-code 5 [--live-url URL]
 */
import { createClient } from '@supabase/supabase-js'
import { readFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const manifestPath = resolve(root, 'public/releases/attivro-release.json')
const LIVE_MANIFEST_URL =
  process.env.LIVE_MANIFEST_URL?.trim()
  || 'https://ddatd-app.vercel.app/releases/attivro-release.json'
const bucket = 'app-releases'

function parseArg(name) {
  const pref = `--${name}=`
  const hit = process.argv.find((a) => a.startsWith(pref))
  if (hit) return hit.slice(pref.length)
  const i = process.argv.indexOf(`--${name}`)
  if (i >= 0) return process.argv[i + 1]
  return null
}

function readRepoManifest() {
  const raw = JSON.parse(readFileSync(manifestPath, 'utf8'))
  return {
    versionCode: Number(raw.versionCode ?? 0),
    versionName: raw.versionName ?? raw.version ?? '',
    apkFileName: raw.apkFileName ?? '',
  }
}

async function fetchLiveManifest() {
  const res = await fetch(LIVE_MANIFEST_URL, { headers: { accept: 'application/json' } })
  if (!res.ok) throw new Error(`Live manifest fetch failed: HTTP ${res.status}`)
  const raw = await res.json()
  return {
    versionCode: Number(raw.versionCode ?? 0),
    versionName: raw.versionName ?? raw.version ?? '',
    apkFileName: raw.apkFileName ?? '',
  }
}

const versionCode = Number(parseArg('version-code'))
const versionName = parseArg('version-name') ?? ''
if (!Number.isInteger(versionCode) || versionCode < 1) {
  console.error('Usage: --version-code <int> [--version-name x.y.z]')
  process.exit(1)
}

const repo = readRepoManifest()
const live = await fetchLiveManifest()
const productionCode = Math.max(repo.versionCode, live.versionCode)

console.log(`Repo manifest versionCode: ${repo.versionCode} (${repo.versionName})`)
console.log(`Live manifest versionCode: ${live.versionCode} (${live.versionName})`)

if (versionCode <= productionCode) {
  console.error(
    `Rejected: versionCode ${versionCode} must be greater than production ${productionCode}.`,
  )
  process.exit(1)
}

if (versionName && live.versionName && versionCode === live.versionCode) {
  console.error('Rejected: duplicate production versionCode already published live.')
  process.exit(1)
}

const apkFileName = versionName ? `attivro-${versionName}.apk` : `attivro-build-${versionCode}.apk`
const supabaseUrl = process.env.SUPABASE_URL?.trim()
const serviceKey =
  process.env.SUPABASE_SECRET_KEY?.trim()
  || process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()

if (supabaseUrl && serviceKey) {
  const supabase = createClient(supabaseUrl, serviceKey)
  const { data, error } = await supabase.storage.from(bucket).list('', { search: apkFileName })
  if (error) {
    console.warn(`Storage list warning: ${error.message}`)
  } else if ((data ?? []).some((o) => o.name === apkFileName)) {
    console.error(`Rejected: storage object already exists (${apkFileName}). Never overwrite published APKs.`)
    process.exit(1)
  }
}

console.log(`Publish version guard OK for versionCode ${versionCode}.`)