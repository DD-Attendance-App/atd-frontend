import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

describe('web mobile M3 styles', () => {
  it('android-design tokens apply under data-mobile-v3 (browser + native)', () => {
    const css = readFileSync(resolve('src/mobile/styles/android-design.css'), 'utf8')
    expect(css).toMatch(/html\[data-mobile-v3\] \.attivro-mobile-app \.at-card/)
    expect(css).not.toMatch(/html\[data-native="true"\]\[data-native-android="true"\] \.attivro-mobile-app \.at-card/)
  })

  it('web mobile sheet overlay is fixed to the viewport', () => {
    const css = readFileSync(resolve('src/styles/web-mobile-m3-shell.css'), 'utf8')
    expect(css).toMatch(/\.m3-overlay-root/)
    expect(css).toMatch(/position:\s*fixed/)
  })
})