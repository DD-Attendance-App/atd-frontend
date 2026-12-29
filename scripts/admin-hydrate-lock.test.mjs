import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const src = readFileSync(join(dirname(fileURLToPath(import.meta.url)), '../src/auth/admin-hydrate-lock.ts'), 'utf8')
const auth = readFileSync(join(dirname(fileURLToPath(import.meta.url)), '../src/auth/AuthContext.tsx'), 'utf8')

describe('production admin hydration lock', () => {
  it('exports the production runOncePerToken helper used by AuthContext', () => {
    expect(src).toContain('export function runOncePerToken')
    expect(auth).toContain("from './admin-hydrate-lock'")
    expect(auth).toContain('runOncePerToken')
  })
})

function expect(actual) {
  return {
    toContain(value) { assert.equal(actual.includes(value), true) },
  }
}