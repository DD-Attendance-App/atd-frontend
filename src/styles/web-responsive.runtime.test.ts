import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

describe('web responsive layout', () => {
  it('is imported and scopes tablet card layouts to web only', () => {
    const main = readFileSync(resolve(import.meta.dirname, '../main.tsx'), 'utf8')
    const css = readFileSync(resolve(import.meta.dirname, 'web-responsive.css'), 'utf8')
    expect(main).toContain('web-responsive.css')
    expect(css).toContain('html:not([data-native="true"])')
    expect(css).toMatch(/768px\) and \(max-width: 899px/)
    expect(css).toContain('.mobile-only.emp-card-grid')
    expect(css).not.toContain('data-native-android')
  })
})