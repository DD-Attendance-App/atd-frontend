import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const css = readFileSync(resolve(__dirname, 'm3-tokens.css'), 'utf8')

describe('V3 safe-area architecture', () => {
  it('applies --safe-top to the app bar (not hardcoded status heights)', () => {
    expect(css).toMatch(/\.attivro-mobile-app \.m3-app-bar[\s\S]*?var\(--safe-top/)
  })

  it('applies --safe-bottom to bottom nav and sticky footers', () => {
    expect(css).toMatch(/\.attivro-mobile-app \.m3-bottom-nav[\s\S]*?var\(--safe-bottom/)
    expect(css).toMatch(/\.attivro-mobile-app \.m3-sticky-foot[\s\S]*?var\(--safe-bottom/)
  })

  it('applies safe insets once on auth body', () => {
    expect(css).toMatch(/\.attivro-mobile-app \.m3-body--auth[\s\S]*?var\(--safe-top/)
    expect(css).toMatch(/\.attivro-mobile-app \.m3-body--auth[\s\S]*?var\(--safe-bottom/)
  })

  it('does not let 100dvh win on native Android', () => {
    expect(css).toMatch(/data-native-android='true'[\s\S]*?--android-shell-h/)
  })
})
