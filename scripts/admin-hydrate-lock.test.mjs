import { describe, it } from 'node:test'
import assert from 'node:assert/strict'

async function runOncePerToken(token, job) {
  const inFlight = globalThis.__testLocks || (globalThis.__testLocks = new Map())
  const hit = inFlight.get(token)
  if (hit) return hit
  const p = job().finally(() => inFlight.delete(token))
  inFlight.set(token, p)
  return p
}

describe('runOncePerToken', () => {
  it('runs concurrent jobs once per token', async () => {
    globalThis.__testLocks = new Map()
    let count = 0
    await Promise.all([
      runOncePerToken('t1', async () => { count += 1; await new Promise(r => setTimeout(r, 20)) }),
      runOncePerToken('t1', async () => { count += 1 }),
    ])
    assert.equal(count, 1)
  })
})