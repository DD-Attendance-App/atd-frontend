import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

describe('mobile admin layout regressions', () => {
  it('reserves bottom navigation safe space on admin page stacks', () => {
    const css = readFileSync(resolve(import.meta.dirname, 'mobile-admin.css'), 'utf8')
    expect(css).toMatch(/shell-scroll-mobile\s+\.page-stack/)
    expect(css).toMatch(/mobile-chrome-bottom/)
  })

  it('keeps dashboard KPI cards compact on narrow widths', () => {
    const css = readFileSync(resolve(import.meta.dirname, 'mobile-admin.css'), 'utf8')
    expect(css).toMatch(/\.dash-kpi[\s\S]*min-height:\s*72px/)
  })
})