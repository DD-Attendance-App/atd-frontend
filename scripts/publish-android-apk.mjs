/**
 * Upload a built APK to Supabase Storage (app-releases) and update attivro-release.json.
 */
import { createClient } from '@supabase/supabase-js'
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const gradlePath = resolve(root, 'android/app/build.gradle')
const manifestPath = resolve(root, 'public/releases/attivro-release.json')
const bucket = 'app-releases'
const PACKAGE_NAME = 'com.attivro.attendance'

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

function apkUrlFor(supabaseUrl, objectKey) {
  const base = supabaseUrl.replace(/\/$/, '')
  return `${base}/storage/v1/object/public/${bucket}/${objectKey}`
}

function sha256Buffer(buf) {
  return createHash('sha256').update(buf).digest('hex')
}

function signingCertSha256(apkPath) {
  const sdk = process.env.ANDROID_SDK_ROOT || process.env.ANDROID_HOME
  if (!sdk) return undefined
  const apksigner = resolve(sdk, 'build-tools/36.0.0/apksigner')
  try {
    const out = execFileSync(apksigner, ['verify', '--print-certs', apkPath], { encoding: 'utf8' })
    const m = out.match(/Signer\s+#1[\s\S]*?SHA-256 digest:\s*([a-fA-F0-9:]+)/)
    return m?.[1]?.replace(/:/g, '').toLowerCase()
  } catch {
    return undefined
  }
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
  console.error('Missing SUPABASE_URL and a server key (SUPABASE_SECRET_KEY or legacy SUPABASE_SERVICE_ROLE_KEY)')
  process.exit(1)
}

const apkPath = resolve(process.cwd(), apkArg)
const body = readFileSync(apkPath)
const gradleText = readFileSync(gradlePath, 'utf8')
const { versionCode, versionName } = readGradleVersions(gradleText)

const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'))
const repoCode = Number(manifest.versionCode ?? 0)
if (versionCode <= repoCode) {
  console.error(
    `Rejected publish: versionCode ${versionCode} must be greater than repo manifest ${repoCode}.`,
  )
  process.exit(1)
}

let liveCode = repoCode
try {
  const liveUrl =
    process.env.LIVE_MANIFEST_URL?.trim()
    || 'https://ddatd-app.vercel.app/releases/attivro-release.json'
  const res = await fetch(liveUrl, { headers: { accept: 'application/json' } })
  if (res.ok) {
    const live = await res.json()
    liveCode = Math.max(liveCode, Number(live.versionCode ?? 0))
  }
} catch {
  /* assert-publish-version should have run in CI; continue with repo guard only */
}
if (versionCode <= liveCode) {
  console.error(
    `Rejected publish: versionCode ${versionCode} must be greater than live production ${liveCode}.`,
  )
  process.exit(1)
}
const apkFileName = `attivro-${versionName}.apk`
const objectKey = apkFileName
const sha256 = sha256Buffer(body)
const sizeBytes = body.length
const signing = signingCertSha256(apkPath)

const supabase = createClient(supabaseUrl, serviceKey)

const { error: uploadError } = await supabase.storage.from(bucket).upload(objectKey, body, {
  contentType: 'application/vnd.android.package-archive',
  upsert: false,
  cacheControl: '3600',
})

if (uploadError) {
  const detail = uploadError.message || String(uploadError)
  if (/already exists|duplicate/i.test(detail)) {
    console.error(
      `Upload rejected (object exists): ${objectKey}. Bump versionCode/versionName — never overwrite published APKs.`,
    )
  } else {
    console.error('Upload failed:', detail)
  }
  process.exit(1)
}

const apkUrl = apkUrlFor(supabaseUrl, objectKey)
const releasedAt = new Date().toISOString().slice(0, 10)
const notes =
  process.env.RELEASE_NOTES?.trim()
  || `Attivro ${versionName} — in-app updates and improvements.`

const updatedManifest = {
  version: versionName,
  versionName,
  versionCode,
  apkFileName,
  apkUrl,
  packageName: PACKAGE_NAME,
  releasedAt,
  releaseDate: releasedAt,
  notes,
  releaseNotes: notes,
  sizeBytes,
  sha256,
  signingCertSha256: signing,
  mandatory: false,
  minSupportedVersionCode: 1,
}

writeFileSync(manifestPath, `${JSON.stringify(updatedManifest, null, 2)}\n`, 'utf8')

console.log(`Uploaded ${objectKey} (${sizeBytes} bytes, sha256 ${sha256.slice(0, 12)}…)`)
console.log(`Manifest → ${apkUrl}`)