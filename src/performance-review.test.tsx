// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import Dashboard from './pages/Dashboard'
import { useHarta } from './data/store'
import { EMPTY_DATA } from './data/types'

const data = {
  ...EMPTY_DATA,
  accounts: [
    { id: 'asb', name: 'ASB', category: 'fund' as const, liquid: false, zakat: true, bucket: 'saving' as const, performance: true, archivedAt: null },
    { id: 'ria', name: 'RIA ASNB', category: 'fund' as const, liquid: true, zakat: false, bucket: 'investment' as const, performance: true, archivedAt: null },
    { id: 'kwsp', name: 'KWSP Syariah', category: 'retirement' as const, liquid: false, zakat: true, performance: true, archivedAt: null },
    { id: 'versa', name: 'Versa Cash-i', category: 'cash' as const, liquid: true, zakat: true, bucket: 'saving' as const, performance: true, archivedAt: null },
    { id: 'stashaway', name: 'StashAway', category: 'fund' as const, liquid: false, zakat: true, bucket: 'investment' as const, performance: true, archivedAt: null },
    { id: 'shopee', name: 'ShopeePay Money+', category: 'cash' as const, liquid: true, zakat: true, bucket: 'spending' as const, performance: true, archivedAt: null },
    { id: 'tng', name: 'TNG GO+', category: 'cash' as const, liquid: true, zakat: true, bucket: 'spending' as const, performance: true, archivedAt: null },
  ],
  balances: [
    { accountId: 'asb', month: '2026-11', amount: 1753.29 },
    { accountId: 'asb', month: '2026-12', amount: 1803.29 },
    { accountId: 'ria', month: '2026-11', amount: 300.08 },
    { accountId: 'ria', month: '2026-12', amount: 295.52, contribution: 115, withdrawal: 0 },
    { accountId: 'kwsp', month: '2026-11', amount: 3162.1 },
    { accountId: 'kwsp', month: '2026-12', amount: 3162.1 },
    { accountId: 'versa', month: '2026-11', amount: 10465.79 },
    { accountId: 'versa', month: '2026-12', amount: 10189.96 },
    { accountId: 'shopee', month: '2026-11', amount: 350.29 },
    { accountId: 'shopee', month: '2026-12', amount: 600.01 },
    { accountId: 'tng', month: '2026-11', amount: 329.21 },
    { accountId: 'tng', month: '2026-12', amount: 0 },
  ],
}

afterEach(() => {
  cleanup()
  useHarta.setState({ data: EMPTY_DATA })
})

describe('Semakan untung card', () => {
  it('lists investment and savings accounts, marks StashAway missing and excludes spending wallets', () => {
    useHarta.setState({ data })

    render(
      <MemoryRouter>
        <Dashboard />
      </MemoryRouter>,
    )

    const card = screen.getByText('Semakan untung').closest('.ui-card') as HTMLElement | null
    expect(card).not.toBeNull()
    const rows = within(card!).getAllByRole('listitem')
    expect(rows).toHaveLength(5)

    const names = rows.map((row) => within(row).getAllByText(/./)[0].textContent)
    expect(names).toEqual(['RIA ASNB', 'Versa Cash-i', 'StashAway', 'ASB', 'KWSP Syariah'])
    expect(card!.textContent).not.toContain('ShopeePay')
    expect(card!.textContent).not.toContain('TNG GO+')

    const ria = rows[0]
    expect(ria.textContent).toContain('RM 295.52')
    expect(ria.textContent).toContain('RM 115.00')
    const riaGain = within(ria).getByText('−RM 119.56 (−39.8%)')
    expect(riaGain.className).toContain('text-[var(--danger)]')

    const stash = rows[2]
    expect(stash.textContent).toContain('Belum ada baki')
    expect(stash.textContent).toContain('RM 0.00')
    expect(stash.textContent).toContain('(–)')

    const note = screen.getByText('Investment Value').closest('.ui-card')
    expect(note?.textContent).toContain('ROI −3.7% · Untung −RM 395.39')
  })
})
