import { describe, expect, it } from 'vitest'
import { employeeTokenNeedsRefresh } from './emp-session'

function tokenWithExp(exp: number) {
  const payload = btoa(JSON.stringify({ exp })).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '')
  return `aaa.${payload}.bbb`
}

describe('employeeTokenNeedsRefresh', () => {
  it('refreshes when less than two hours remain', () => {
    const now = Date.now()
    expect(employeeTokenNeedsRefresh(tokenWithExp(Math.floor((now + 30 * 60 * 1000) / 1000)), now)).toBe(true)
    expect(employeeTokenNeedsRefresh(tokenWithExp(Math.floor((now + 5 * 60 * 60 * 1000) / 1000)), now)).toBe(false)
  })
})
