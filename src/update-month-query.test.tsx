// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import Update from './pages/Update'
import { useHarta } from './data/store'
import { EMPTY_DATA } from './data/types'
import { monthOf } from './lib/months'

afterEach(() => {
  cleanup()
  useHarta.setState({ data: EMPTY_DATA })
})

const account = { id: 'a1', name: 'ASB', category: 'fund' as const, liquid: false, zakat: true, archivedAt: null }

function monthValue(entry: string): string {
  render(<MemoryRouter initialEntries={[entry]}><Update /></MemoryRouter>)
  return (screen.getByLabelText('Bulan') as HTMLInputElement).value
}

describe('Update month from query', () => {
  it('opens the month named in the query', () => {
    useHarta.setState({ data: { ...EMPTY_DATA, accounts: [account] } })
    expect(monthValue('/update?month=2025-12')).toBe('2025-12')
  })

  it('falls back to the current month when the query is not YYYY-MM', () => {
    useHarta.setState({ data: { ...EMPTY_DATA, accounts: [account] } })
    expect(monthValue('/update?month=hello')).toBe(monthOf(new Date()))
  })
})
