import { describe, expect, it } from 'vitest'
import { AVATAR_MAX_BYTES, validateAvatarFile } from './avatar-upload'

describe('validateAvatarFile', () => {
  it('rejects unsupported mime types', () => {
    const file = new File(['x'], 'a.gif', { type: 'image/gif' })
    expect(validateAvatarFile(file)).toMatch(/PNG/)
  })

  it('rejects oversized files', () => {
    const blob = new Blob([new Uint8Array(AVATAR_MAX_BYTES + 1)])
    const file = new File([blob], 'big.png', { type: 'image/png' })
    expect(validateAvatarFile(file)).toMatch(/too large/)
  })

  it('accepts a small png', () => {
    const file = new File([new Uint8Array(100)], 'ok.png', { type: 'image/png' })
    expect(validateAvatarFile(file)).toBeNull()
  })
})