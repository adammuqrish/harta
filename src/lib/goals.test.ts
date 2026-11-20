import { describe, expect, it } from 'vitest'
import { goalProgress, monthsToTarget, monthlyGrowth, projectedMonth } from './goals'

describe('goals', () => {
  it('averages the monthly growth', () => {
    expect(monthlyGrowth([1000, 1500, 2000])).toBe(500)
  })

  it('needs at least two months', () => {
    expect(monthlyGrowth([2000])).toBeNull()
  })

  it('reports shrinking wealth as negative', () => {
    expect(monthlyGrowth([2000, 1500])).toBe(-500)
  })

  it('rounds the months to target up', () => {
    expect(monthsToTarget(1000, 2000, 400)).toBe(3)
  })

  it('returns null when nothing is growing', () => {
    expect(monthsToTarget(1000, 2000, 0)).toBeNull()
  })

  it('is zero once the target is reached', () => {
    expect(monthsToTarget(3000, 2000, 400)).toBe(0)
  })

  it('caps progress at 100%', () => {
    expect(goalProgress(3000, 2000)).toBe(1)
  })

  it('reports progress as a fraction', () => {
    expect(goalProgress(500, 2000)).toBe(0.25)
  })

  it('never reports negative progress when wealth is below zero', () => {
    expect(goalProgress(-1000, 2000)).toBe(0)
  })

  it('projects forward across a year', () => {
    expect(projectedMonth('2026-11', 3)).toBe('2027-02')
  })
})
