import { afterEach, vi } from 'vitest'
import { cleanup } from '@testing-library/react'

/** jsdom has no matchMedia; production browsers do. Keeps mobile-shell-ui hooks testable without changing app code. */
function createMatchMediaList(query: string): MediaQueryList {
  return {
    matches: false,
    media: query,
    onchange: null,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }
}

if (typeof window !== 'undefined' && typeof window.matchMedia !== 'function') {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    configurable: true,
    value: vi.fn((query: string) => createMatchMediaList(query)),
  })
}

afterEach(() => {
  cleanup()
})