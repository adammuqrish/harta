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
    { accountId: 'asb', month: '2026-11', amount: 5000 },
    { accountId: 'asb', month: '2026-12', amount: 5100 },
    { accountId: 'ria', month: '2026-11', amount: 800 },
    { accountId: 'ria', month: '2026-12', amount: 790, contribution: 115, withdrawal: 0 },
    { accountId: 'kwsp', month: '2026-11', amount: 2000 },
    { accountId: 'kwsp', month: '2026-12', amount: 2000 },
    { accountId: 'versa', month: '2026-11', amount: 12000 },
    { accountId: 'versa', month: '2026-12', amount: 11500 },
    { accountId: 'shopee', month: '2026-11', amount: 400 },
    { accountId: 'shopee', month: '2026-12', amount: 700 },
    { accountId: 'tng', month: '2026-11', amount: 350 },
    { accountId: 'tng', month: '2026-12', amount: 0 },
  ],
}

afterEach(() => {
  cleanup()
  useHarta.setState({ data: EMPTY_DATA })
})

describe('Semakan untung card', () => {
  it('lists all-time investment and savings accounts, excludes spending wallets and accounts with no balance', () => {
    useHarta.setState({ data })

    render(
      <MemoryRouter>
        <Dashboard />
      </MemoryRouter>,
    )

    const card = screen.getByText('Semakan untung').closest('.ui-card') as HTMLElement | null
    expect(card).not.toBeNull()
    const rows = Array.from(card!.querySelectorAll<HTMLTableRowElement>('tbody tr'))
    expect(rows).toHaveLength(4)

    const names = rows.map((row) => row.querySelector('th')?.textContent)
    expect(names).toEqual(['RIA ASNB', 'Versa Cash-i', 'ASB', 'KWSP Syariah'])
    expect(card!.textContent).not.toContain('ShopeePay')
    expect(card!.textContent).not.toContain('TNG GO+')
    expect(card!.textContent).not.toContain('StashAway')
    expect(card!.textContent).toContain('Semua masa')
    expect(card!.textContent).toContain('Kumulatif sejak baki pertama direkodkan')
    expect(card!.textContent).not.toContain('Bulanan')

    const ria = rows[0]
    expect(ria.textContent).toContain('RM 790.00')
    expect(ria.textContent).toContain('RM 115.00')
    const riaGain = within(ria).getByText('−RM 125.00 (−15.6%)')
    expect(riaGain.className).toContain('text-[var(--danger)]')

    const versa = rows[1]
    expect(versa.textContent).toContain('RM 11,500.00')
    expect(within(versa).getByText('−RM 500.00 (−4.2%)')).toBeTruthy()

    const note = screen.getByText('Nilai Pelaburan').closest('.ui-card')
    expect(note?.textContent).toContain('ROI −4.9%')
    expect(note?.textContent).toContain('Untung −RM 625.00')
    expect(note?.textContent).not.toContain('·')
  })
})
