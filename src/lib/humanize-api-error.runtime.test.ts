import { describe, expect, it } from 'vitest'
import { humanizeApiError } from './humanize-api-error'

describe('humanizeApiError team / P1-C07', () => {
  it('maps P1-C07 trigger text without exposing UUIDs', () => {
    const raw = 'P1-C07: user 4afebf85-5384-4d2c-8756-12edc106d903 lacks active membership in warehouse company a1000001-0001-4001-8001-000000000003 (suspended/revoked/foreign/missing denied)'
    const msg = humanizeApiError(raw)
    expect(msg).not.toMatch(/4afebf85|a1000001/)
    expect(msg).toMatch(/company membership|site/i)
  })

  it('maps duplicate email', () => {
    expect(humanizeApiError('This email is already registered')).toMatch(/already registered/i)
  })

  it('maps technical network errors to friendly copy', () => {
    const raw =
      'Cannot reach the API at https://example.onrender.com. Check internet, HTTPS certificate, and server CORS'
    const msg = humanizeApiError(raw)
    expect(msg).not.toMatch(/CORS|certificate/i)
    expect(msg).toMatch(/waking up|internet/i)
  })
})
