import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const src = readFileSync(resolve(import.meta.dirname, 'DesktopProfilePhoto.tsx'), 'utf8')

describe('web profile photo picker', () => {
  it('hides format/size hint and converts any image on upload', () => {
    expect(src).toContain('Change profile photo')
    expect(src).toContain('accept="image/*"')
    expect(src).toContain('prepareWebProfileAvatar')
    expect(src).not.toMatch(/PNG, JPEG or WebP/)
    expect(src).not.toMatch(/max 400/)
    expect(src).not.toContain('Replace photo')
    expect(src).not.toContain('validateAvatarFile')
  })
})
