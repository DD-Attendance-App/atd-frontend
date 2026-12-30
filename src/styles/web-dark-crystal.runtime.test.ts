import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

describe('web dark crystal theme', () => {
  it('is wired for web dark mode only', () => {
    const main = readFileSync(resolve(import.meta.dirname, '../main.tsx'), 'utf8')
    const css = readFileSync(resolve(import.meta.dirname, 'web-dark-crystal.css'), 'utf8')
    expect(main).toContain('web-dark-crystal.css')
    expect(css).toContain('html[data-theme="dark"]:not([data-native="true"])')
    expect(css).not.toContain('data-native-android')
  })
})