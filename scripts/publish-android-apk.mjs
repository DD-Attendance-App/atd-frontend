/**
 * Upload a built APK to Supabase Storage (app-releases) and update attivro-release.json.
 * Used by .github/workflows/release-android.yml — requires SUPABASE_URL and a server-only key:
 * SUPABASE_SECRET_KEY (sb_secret_…) preferred; legacy SUPABASE_SERVICE_ROLE_KEY (JWT) still accepted.
 */
import { createClient } from '@supabase/supabase-js'
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const gradlePath = resolve(root, 'android/app/build.gradle')
const manifestPath = resolve(root, 'public/releases/attivro-release.json')
const bucket = 'app-releases'

function readGradleVersions(gradleText) {
  const versionCodeMatch = gradleText.match(/versionCode\s+(\d+)/)
  const versionNameMatch = gradleText.match(/versionName\s+"([^"]+)"/)
  if (!versionCodeMatch || !versionNameMatch) {
    throw new Error('Could not parse versionCode / versionName from android/app/build.gradle')
  }
  return {
    versionCode: Number(versionCodeMatch[1]),
    versionName: versionNameMatch[1],
  }
}

function bumpVersionCode(gradleText, nextCode) {
  return gradleText.replace(/versionCode\s+\d+/, `versionCode ${nextCode}`)
}

function apkUrlFor(supabaseUrl, objectKey) {
  const base = supabaseUrl.replace(/\/$/, '')
  return `${base}/storage/v1/object/public/${bucket}/${objectKey}`
}

const apkArg = process.argv.find((a) => a.startsWith('--apk='))?.slice('--apk='.length)
  ?? (process.argv.includes('--apk') ? process.argv[process.argv.indexOf('--apk') + 1] : null)

if (!apkArg) {
  console.error('Usage: node scripts/publish-android-apk.mjs --apk <path-to.apk>')
  process.exit(1)
}

const supabaseUrl = process.env.SUPABASE_URL?.trim()
const serviceKey =
  process.env.SUPABASE_SECRET_KEY?.trim()
  || process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()
if (!supabaseUrl || !serviceKey) {
  console.error(
    'Missing SUPABASE_URL and a server key (set SUPABASE_SECRET_KEY or legacy SUPABASE_SERVICE_ROLE_KEY)',
  )
  process.exit(1)
}
if (serviceKey.startsWith('eyJ')) {
  console.warn(
    '[publish-android-apk] Using legacy service_role JWT; prefer sb_secret_… via SUPABASE_SECRET_KEY before early 2027.',
  )
}

const apkPath = resolve(process.cwd(), apkArg)
const gradleText = readFileSync(gradlePath, 'utf8')
const { versionCode, versionName } = readGradleVersions(gradleText)
const apkFileName = `attivro-${versionName}.apk`
const objectKey = apkFileName

const supabase = createClient(supabaseUrl, serviceKey)
const body = readFileSync(apkPath)

const { error: uploadError } = await supabase.storage.from(bucket).upload(objectKey, body, {
  contentType: 'application/vnd.android.package-archive',
  upsert: true,
  cacheControl: '3600',
})

if (uploadError) {
  // Log message only — never log keys or full request payloads
  console.error('Upload failed:', uploadError.message)
  process.exit(1)
}

const apkUrl = apkUrlFor(supabaseUrl, objectKey)

let manifest = {}
try {
  manifest = JSON.parse(readFileSync(manifestPath, 'utf8'))
} catch {
  /* new manifest */
}

const releasedAt = new Date().toISOString().slice(0, 10)
const updatedManifest = {
  ...manifest,
  version: versionName,
  versionCode,
  apkFileName,
  apkUrl,
  releasedAt,
  notes: manifest.notes ?? 'Pilot build — admin and employee sign-in in one app.',
}

writeFileSync(manifestPath, `${JSON.stringify(updatedManifest, null, 2)}\n`, 'utf8')

const nextVersionCode = versionCode + 1
writeFileSync(gradlePath, bumpVersionCode(gradleText, nextVersionCode), 'utf8')

console.log(`Uploaded ${objectKey} → ${apkUrl}`)
console.log(`Manifest updated; next build.gradle versionCode = ${nextVersionCode}`)