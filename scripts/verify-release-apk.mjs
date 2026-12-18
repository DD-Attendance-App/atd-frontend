/**
 * Verify a signed release APK without uploading or mutating the live manifest.
 * Usage: node scripts/verify-release-apk.mjs --apk path/to.apk [--expect-cert HEX]
 */
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const gradlePath = resolve(root, 'android/app/build.gradle')
const PACKAGE_NAME = 'com.attivro.attendance'
const PRODUCTION_CERT_SHA256 = 'ecb547656c5471e53c995bdc09ed85ab45e1256332a4dca1f95157b405b1a7ee'

function parseArg(name) {
  const pref = `--${name}=`
  const hit = process.argv.find((a) => a.startsWith(pref))
  if (hit) return hit.slice(pref.length)
  const i = process.argv.indexOf(`--${name}`)
  if (i >= 0) return process.argv[i + 1]
  return null
}

function readGradle() {
  const text = readFileSync(gradlePath, 'utf8')
  const versionCode = Number(text.match(/versionCode\s+(\d+)/)?.[1] ?? 0)
  const versionName = text.match(/versionName\s+"([^"]+)"/)?.[1] ?? ''
  const appId = text.match(/applicationId\s+"([^"]+)"/)?.[1] ?? ''
  return { versionCode, versionName, applicationId: appId }
}

function signingCertSha256(apkPath) {
  const sdk = process.env.ANDROID_SDK_ROOT || process.env.ANDROID_HOME
  if (!sdk) throw new Error('Set ANDROID_SDK_ROOT or ANDROID_HOME')
  const apksigner = resolve(sdk, 'build-tools/36.0.0/apksigner')
  execFileSync(apksigner, ['verify', '--verbose', apkPath], { encoding: 'utf8', stdio: 'pipe' })
  const out = execFileSync(apksigner, ['verify', '--print-certs', apkPath], { encoding: 'utf8' })
  const m = out.match(/Signer\s+#1[\s\S]*?SHA-256 digest:\s*([a-fA-F0-9:]+)/)
  return m?.[1]?.replace(/:/g, '').toLowerCase()
}

function packageFromApk(apkPath) {
  const sdk = process.env.ANDROID_SDK_ROOT || process.env.ANDROID_HOME
  const aapt = resolve(sdk, 'build-tools/36.0.0/aapt')
  const out = execFileSync(aapt, ['dump', 'badging', apkPath], { encoding: 'utf8' })
  const pkg = out.match(/package: name='([^']+)'/)?.[1]
  const vc = out.match(/versionCode='(\d+)'/)?.[1]
  const vn = out.match(/versionName='([^']+)'/)?.[1]
  return { packageName: pkg, versionCode: vc ? Number(vc) : 0, versionName: vn ?? '' }
}

const apkArg = parseArg('apk')
if (!apkArg) {
  console.error('Usage: node scripts/verify-release-apk.mjs --apk <path>')
  process.exit(1)
}

const expectCert = (parseArg('expect-cert') || PRODUCTION_CERT_SHA256).toLowerCase()
const expectVersion = parseArg('expect-version') || '1.0.4'
const expectCode = Number(parseArg('expect-code') ?? '5')
const apkPath = resolve(process.cwd(), apkArg)
const body = readFileSync(apkPath)
const sha256 = createHash('sha256').update(body).digest('hex')
const sizeBytes = body.length
const gradle = readGradle()
const apkMeta = packageFromApk(apkPath)
const cert = signingCertSha256(apkPath)

const checks = [
  ['package', apkMeta.packageName === PACKAGE_NAME, `${apkMeta.packageName} (expect ${PACKAGE_NAME})`],
  ['versionName', apkMeta.versionName === expectVersion, apkMeta.versionName],
  ['versionCode', apkMeta.versionCode === expectCode, String(apkMeta.versionCode)],
  ['gradle.versionName', gradle.versionName === expectVersion, gradle.versionName],
  ['gradle.versionCode', gradle.versionCode === expectCode, String(gradle.versionCode)],
  ['signingCertSha256', cert === expectCert, cert ?? 'missing'],
  ['apksigner verify', true, 'ok'],
]

let failed = false
console.log('Attivro release APK verification')
console.log(`  path: ${apkPath}`)
console.log(`  sizeBytes: ${sizeBytes}`)
console.log(`  sha256: ${sha256}`)
console.log(`  mandatory (manifest policy): false — not written in this verify-only step`)
for (const [label, ok, detail] of checks) {
  console.log(`  [${ok ? 'OK' : 'FAIL'}] ${label}: ${detail}`)
  if (!ok) failed = true
}

if (failed) process.exit(1)
console.log('All checks passed.')