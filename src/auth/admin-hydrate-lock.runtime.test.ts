import { describe, expect, it } from 'vitest'
import { runOncePerToken } from './admin-hydrate-lock'

describe('production admin hydration lock', () => {
  it('runs concurrent jobs once per token', async () => {
    let count = 0
    await Promise.all([
      runOncePerToken('t1', async () => { count += 1; await new Promise(r => setTimeout(r, 20)) }),
      runOncePerToken('t1', async () => { count += 1 }),
    ])
    expect(count).toBe(1)
  })

  it('does not reuse a completed lock for a later workspace hydrate', async () => {
    let count = 0
    await runOncePerToken('t1', async () => { count += 1 })
    await runOncePerToken('t1', async () => { count += 1 })
    expect(count).toBe(2)
  })
})
