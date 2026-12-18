/**
 * Allocate the next Android release version before CI builds the APK.
 * CI invokes this on each release job after syncing with origin/main.
 * Usage: node scripts/release-version.mjs --bump patch|minor|major
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const gradlePath = resolve(root, 'android/app/build.gradle')
const manifestPath = resolve(root, 'public/releases/attivro-release.json')

function parseArg(name) {
  const pref = `--${name}=`
  const hit = process.argv.find(a => a.startsWith(pref))
  if (hit) return hit.slice(pref.length)
  const i = process.argv.indexOf(`--${name}`)
  if (i >= 0) return process.argv[i + 1]
  return null
}

function readJsonSafe(path) {
  try {
    return JSON.parse(readFileSync(path, 'utf8'))
  } catch {
    return {}
  }
}

function readGradle() {
  const text = readFileSync(gradlePath, 'utf8')
  const versionCode = Number(text.match(/versionCode\s+(\d+)/)?.[1] ?? 0)
  const versionName = text.match(/versionName\s+"([^"]+)"/)?.[1] ?? '1.0.0'
  return { text, versionCode, versionName }
}

function bumpSemver(version, kind) {
  const parts = version.split('.').map(n => Number(n) || 0)
  while (parts.length < 3) parts.push(0)
  if (kind === 'major') {
    parts[0] += 1
    parts[1] = 0
    parts[2] = 0
  } else if (kind === 'minor') {
    parts[1] += 1
    parts[2] = 0
  } else {
    parts[2] += 1
  }
  return parts.join('.')
}

function writeGradle(text, versionName, versionCode) {
  let out = text.replace(/versionName\s+"[^"]+"/, `versionName "${versionName}"`)
  out = out.replace(/versionCode\s+\d+/, `versionCode ${versionCode}`)
  writeFileSync(gradlePath, out, 'utf8')
}

const pinName = parseArg('pin')
const pinCode = parseArg('code')
if (pinName != null || pinCode != null) {
  if (!pinName || pinCode == null) {
    console.error('Use --pin <semver> --code <int> together (no auto bump).')
    process.exit(1)
  }
  const code = Number(pinCode)
  if (!Number.isInteger(code) || code < 1) {
    console.error('Invalid --code')
    process.exit(1)
  }
  const { text } = readGradle()
  writeGradle(text, pinName, code)
  console.log(`Pinned release version to ${pinName} (${code})`)
  process.exit(0)
}

const bump = (parseArg('bump') || 'patch').toLowerCase()
if (!['patch', 'minor', 'major'].includes(bump)) {
  console.error('Invalid --bump (patch|minor|major)')
  process.exit(1)
}

const manifest = readJsonSafe(manifestPath)
const { text, versionCode: gradleCode, versionName: gradleName } = readGradle()
const publishedCode = Number(manifest.versionCode ?? 0)
const publishedName = manifest.versionName ?? manifest.version ?? gradleName

let nextCode
let nextName
if (gradleCode > publishedCode) {
  nextCode = gradleCode
  nextName = gradleName
  if (nextName === publishedName) {
    nextName = bumpSemver(publishedName || gradleName, bump)
  }
  if (nextName !== gradleName) {
    writeGradle(text, nextName, nextCode)
    console.log(`Aligned Gradle versionName to ${nextName} (${nextCode})`)
  } else {
    console.log(`Reusing pre-bumped Gradle version ${nextName} (${nextCode})`)
  }
} else {
  nextCode = publishedCode + 1
  if (gradleCode >= nextCode && gradleName) {
    console.error(
      `Rejected: Gradle versionCode ${gradleCode} must not exceed unpublished bump target; use --pin for intentional versions.`,
    )
    process.exit(1)
  }
  nextName = bumpSemver(publishedName || gradleName, bump)
  writeGradle(text, nextName, nextCode)
  console.log(`Release version set to ${nextName} (${nextCode})`)
}