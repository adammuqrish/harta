// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { createElement } from 'react'
import { ChartTooltip } from './pages/Dashboard'

afterEach(cleanup)

const point = {
  month: '12',
  fullMonth: 'Disember 2026',
  value: 2500,
  i: 0,
  accounts: [
    { name: 'ASB', value: 3000 },
    { name: 'JPA', value: -500 },
  ],
}

describe('Dashboard chart tooltip', () => {
  it('shows the month name, total and account rows without a value prefix', () => {
    render(createElement(ChartTooltip, { active: true, payload: [{ payload: point }] }))

    expect(screen.getByText('Disember 2026')).toBeTruthy()
    expect(screen.getByText('RM 2,500.00')).toBeTruthy()
    expect(screen.getByText('ASB')).toBeTruthy()
    expect(screen.getByText('JPA')).toBeTruthy()
    expect(screen.getByText('−RM 500.00')).toBeTruthy()
    expect(screen.queryByText(/value :/)).toBeNull()
  })

  it('caps a long account list with an internal scroll', () => {
    const { container } = render(createElement(ChartTooltip, {
      active: true,
      payload: [{ payload: { ...point, accounts: Array.from({ length: 13 }, (_, i) => ({ name: `Akaun ${i}`, value: 100 - i })) } }],
    }))

    const list = screen.getByText('Akaun 0').parentElement?.parentElement
    expect(list?.style.maxHeight).toBe('180px')
    expect(list?.style.overflowY).toBe('auto')
    expect(list?.style.paddingRight).toBe('16px')
    expect(container.firstElementChild).toBeTruthy()
  })
})
