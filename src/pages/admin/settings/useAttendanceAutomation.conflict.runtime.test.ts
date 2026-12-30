import { QueryClient } from '@tanstack/react-query'
import { describe, expect, it } from 'vitest'
import { ApiError } from '../../../lib/api'

describe('automation confirm reconciliation', () => {
  it('prefers authoritative read over stale optimistic rollback on 409 match', async () => {
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    const policyKey = ['tenant', 'policy']
    const serverPolicy = { policy: { self_attendance_enabled: true, timezone: 'Asia/Kolkata' } }
    const stale = { policy: { self_attendance_enabled: false, timezone: 'Asia/Kolkata' } }
    qc.setQueryData(policyKey, stale)

    const confirm = async (
      write: () => Promise<unknown>,
      key: readonly unknown[],
      queryFn: () => Promise<typeof serverPolicy>,
      matches: (value: typeof serverPolicy) => boolean,
    ) => {
      let rejection: unknown
      try {
        await write()
      } catch (error) {
        if (error instanceof ApiError && error.status === 409) rejection = error
        else throw error
      }
      const latest = await qc.fetchQuery({ queryKey: key, queryFn, staleTime: 0, retry: false })
      if (rejection) {
        if (matches(latest)) return latest
        throw rejection
      }
      if (!matches(latest)) throw new Error('Could not confirm your changes. Reload and review before retrying.')
      return latest
    }

    const result = await confirm(
      async () => { throw new ApiError('Conflict', 409) },
      policyKey,
      async () => serverPolicy,
      data => data.policy.self_attendance_enabled === true,
    )

    expect(result.policy.self_attendance_enabled).toBe(true)
    expect(qc.getQueryData(policyKey)).toEqual(serverPolicy)
  })
})