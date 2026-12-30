import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const src = readFileSync(resolve(import.meta.dirname, 'AttendanceAutomationPage.tsx'), 'utf8')

describe('web attendance automation save', () => {
  it('desktop policy toggles stay in draft until Save settings', () => {
    expect(src).toContain('draftPolicy')
    expect(src).toContain('Save settings')
    expect(src).toContain('changePolicy')
    expect(src).toContain('saveAll')
    expect(src).not.toMatch(/onChange=\{e => \{\s*a\.savePolicy\.mutate/)
    expect(src).not.toMatch(/onBlur=\{e => \{\s*const n = Number/)
  })
})
