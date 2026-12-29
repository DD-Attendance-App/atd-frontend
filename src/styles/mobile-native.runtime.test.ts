import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

describe('native mobile design system', () => {
  it('scopes styles to data-native and is imported from main', () => {
    const css = readFileSync(resolve(import.meta.dirname, 'mobile-native.css'), 'utf8')
    expect(css).toMatch(/^\/\*\*/)
    expect(css).not.toMatch(/^html\s*\{/)
    expect(css.match(/html\[data-native="true"\]/g)?.length).toBeGreaterThan(40)

    const main = readFileSync(resolve(import.meta.dirname, '../main.tsx'), 'utf8')
    expect(main).toContain('mobile-native.css')
  })

  it('defines shell safe-area and bottom nav chrome', () => {
    const css = readFileSync(resolve(import.meta.dirname, 'mobile-native.css'), 'utf8')
    expect(css).toMatch(/safe-area-inset-bottom/)
    expect(css).toMatch(/m-report-row/)
    expect(css).toMatch(/settings-hub--native/)
  })

  it('locks Android native shell to WebView height instead of dvh', () => {
    const css = readFileSync(resolve(import.meta.dirname, 'mobile-native.css'), 'utf8')
    expect(css).toMatch(/data-native-android/)
    expect(css).toMatch(/--android-shell-h/)
    expect(css).toMatch(/m3-overlay-root/)
  })
})