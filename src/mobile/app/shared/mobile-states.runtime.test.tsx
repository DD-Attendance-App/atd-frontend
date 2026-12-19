import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import {
  MobileCalendarSkeleton,
  MobileDashboardSkeleton,
  MobileDetailSkeleton,
  MobileErrorBlock,
  MobileListSkeleton,
  MobileSettingsSkeleton,
} from './mobile-states'

describe('content-aware mobile skeletons', () => {
  it('dashboard skeleton fills structure beyond two bars', () => {
    const { container } = render(<MobileDashboardSkeleton />)
    expect(screen.getByTestId('mobile-dashboard-skeleton')).toBeTruthy()
    expect(container.querySelectorAll('.m3-skeleton').length).toBeGreaterThan(6)
  })

  it('list / calendar / detail / settings skeletons expose test ids', () => {
    const { rerender } = render(<MobileListSkeleton />)
    expect(screen.getByTestId('mobile-list-skeleton')).toBeTruthy()
    rerender(<MobileCalendarSkeleton />)
    expect(screen.getByTestId('mobile-calendar-skeleton')).toBeTruthy()
    rerender(<MobileDetailSkeleton />)
    expect(screen.getByTestId('mobile-detail-skeleton')).toBeTruthy()
    rerender(<MobileSettingsSkeleton />)
    expect(screen.getByTestId('mobile-settings-skeleton')).toBeTruthy()
  })

  it('error block supports retry', () => {
    let clicks = 0
    render(<MobileErrorBlock message="Network down" onRetry={() => { clicks += 1 }} />)
    screen.getByRole('button', { name: /retry/i }).click()
    expect(clicks).toBe(1)
  })
})
