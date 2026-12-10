// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import Dashboard from './pages/Dashboard'
import { useHarta } from './data/store'
import { EMPTY_DATA } from './data/types'
import { formatMonth } from './lib/months'

const currentMonth = '2026-12'

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-12-15T12:00:00Z'))
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  useHarta.setState({ data: EMPTY_DATA })
})

describe('balance freshness banner', () => {
  it('shows the banner and links to the current month when the latest balance is older', () => {
    useHarta.setState({
      data: {
        ...EMPTY_DATA,
        balances: [{ accountId: 'a1', month: '2026-11', amount: 1000 }],
      },
    })
    render(<MemoryRouter><Dashboard /></MemoryRouter>)

    const banner = screen.getByText(/Baki terakhir/)
    expect(banner.textContent).toContain(`Baki terakhir ${formatMonth('2026-11')}.`)
    expect(banner.textContent).toContain(`Bulan ${formatMonth(currentMonth)} belum diisi.`)
    expect(screen.getByRole('link', { name: 'Isi baki bulan ini' }).getAttribute('href')).toBe(`/update?month=${currentMonth}`)
  })

  it('shows no banner when the latest balance is the current month', () => {
    useHarta.setState({
      data: {
        ...EMPTY_DATA,
        balances: [{ accountId: 'a1', month: currentMonth, amount: 1000 }],
      },
    })
    render(<MemoryRouter><Dashboard /></MemoryRouter>)

    expect(screen.queryByText(/Baki terakhir/)).toBeNull()
    expect(screen.queryByRole('link', { name: 'Isi baki bulan ini' })).toBeNull()
  })
})
