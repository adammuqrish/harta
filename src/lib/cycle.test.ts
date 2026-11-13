import { describe, expect, it } from 'vitest'
import { cycleOf, cycleRange } from './cycle'

describe('cycleRange', () => {
  it('runs from the salary day to the day before it next month', () => {
    expect(cycleRange('2026-11', 6)).toEqual({ start: '2026-11-06', end: '2026-12-05' })
  })

  it('is the plain calendar month when the salary lands on the first', () => {
    expect(cycleRange('2026-11', 1)).toEqual({ start: '2026-11-01', end: '2026-11-30' })
  })

  it('clamps a late salary day to the short month', () => {
    expect(cycleRange('2026-02', 31)).toEqual({ start: '2026-02-28', end: '2026-03-30' })
  })

  it('crosses the year boundary', () => {
    expect(cycleRange('2026-12', 6)).toEqual({ start: '2026-12-06', end: '2027-01-05' })
  })
})

describe('cycleOf', () => {
  it('puts the days before the salary into the previous cycle', () => {
    expect(cycleOf('2026-11-05', 6)).toBe('2026-10')
  })

  it('starts a new cycle on the salary day', () => {
    expect(cycleOf('2026-11-06', 6)).toBe('2026-11')
    expect(cycleOf('2026-11-13', 6)).toBe('2026-11')
  })

  it('uses the calendar month when the salary lands on the first', () => {
    expect(cycleOf('2026-11-01', 1)).toBe('2026-11')
    expect(cycleOf('2026-11-30', 1)).toBe('2026-11')
  })
})
