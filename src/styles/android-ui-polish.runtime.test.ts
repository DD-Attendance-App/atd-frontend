import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

describe('Android UI polish (Phase B)', () => {
  it('is scoped to native Android and imported from main', () => {
    const css = readFileSync(resolve(import.meta.dirname, 'android-ui-polish.css'), 'utf8')
    expect(css).toMatch(/data-native-android/)
    expect(css).toMatch(/app-update-toast/)
    expect(css).toMatch(/m3-profile-hero/)
    expect(css).not.toMatch(/^html\s*\{/)

    const main = readFileSync(resolve(import.meta.dirname, '../main.tsx'), 'utf8')
    expect(main).toContain('android-ui-polish.css')
  })

  it('fixes light-mode toast contrast via data-theme', () => {
    const css = readFileSync(resolve(import.meta.dirname, 'android-ui-polish.css'), 'utf8')
    expect(css).toMatch(/data-theme="light"\] \.app-update-toast/)
    expect(css).toMatch(/data-theme="dark"\] \.app-update-toast/)
  })
})