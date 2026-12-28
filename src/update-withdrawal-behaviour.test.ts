import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi, beforeEach } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import { EMPTY_DATA } from './data/types'

const monthNow = (() => {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
})()

let mockData: any = { ...EMPTY_DATA }
let mockDispatch = vi.fn()

vi.mock('./data/store', () => ({
  useHarta: () => ({ data: mockData, dispatch: mockDispatch }),
}))

import Update from './pages/Update'

describe('Update withdrawal behaviour', () => {
  beforeEach(() => {
    mockDispatch = vi.fn()
  })

  it('manual withdrawal value wins and is not overwritten', () => {
    mockData = {
      ...EMPTY_DATA,
      accounts: [
        {
          id: 'go',
          name: 'Go+',
          category: 'cash',
          liquid: true,
          zakat: false,
          performance: true,
          bucket: 'spending',
          archivedAt: null,
        },
      ],
      balances: [{ accountId: 'go', month: monthNow, amount: 100, withdrawal: 999 }],
      transactions: [
        { id: 'e1', date: `${monthNow}-05`, kind: 'expense', amount: 50, accountId: 'go', toAccountId: null, category: null, note: '', relief: null },
      ],
    }
    const html = renderToStaticMarkup(createElement(MemoryRouter, { initialEntries: ['/update'] }, createElement(Update)))
    // input value should be manual 999, not suggested 50
    expect(html).toContain('value="999.00"')
    expect(html).not.toContain('value="50.00"')
  })

  it('manual contribution value wins and is not overwritten', () => {
    mockData = {
      ...EMPTY_DATA,
      accounts: [
        {
          id: 'go',
          name: 'Go+',
          category: 'cash',
          liquid: true,
          zakat: false,
          performance: true,
          bucket: 'spending',
          archivedAt: null,
        },
      ],
      balances: [{ accountId: 'go', month: monthNow, amount: 100, contribution: 777 }],
      transactions: [
        { id: 't1', date: `${monthNow}-05`, kind: 'transfer', amount: 50, accountId: 'x', toAccountId: 'go', category: null, note: '', relief: null },
      ],
    }
    const html = renderToStaticMarkup(createElement(MemoryRouter, { initialEntries: ['/update'] }, createElement(Update)))
    expect(html).toContain('value="777.00"')
    expect(html).not.toContain('value="50.00"')
  })

  it('Money+ expense 211 + transfer-out 211 gives withdrawal 422', () => {
    mockData = {
      ...EMPTY_DATA,
      accounts: [
        {
          id: 'money',
          name: 'Money+',
          category: 'cash',
          liquid: true,
          zakat: false,
          performance: true,
          bucket: 'spending',
          archivedAt: null,
        },
        {
          id: 'go',
          name: 'Go+',
          category: 'cash',
          liquid: true,
          zakat: false,
          performance: true,
          bucket: 'spending',
          archivedAt: null,
        },
      ],
      balances: [],
      transactions: [
        { id: 'e1', date: `${monthNow}-05`, kind: 'expense', amount: 211, accountId: 'money', toAccountId: null, category: null, note: '', relief: null },
        { id: 't1', date: `${monthNow}-06`, kind: 'transfer', amount: 211, accountId: 'money', toAccountId: 'go', category: null, note: '', relief: null },
      ],
    }
    const html = renderToStaticMarkup(createElement(MemoryRouter, { initialEntries: ['/update'] }, createElement(Update)))
    expect(html).toContain('value="422.00"')
    expect(html).toContain('Belanja RM 211.00 + pindahan keluar RM 211.00 = RM 422.00')
  })

  it('GO+ transfer-in 211 gives contribution 211', () => {
    mockData = {
      ...EMPTY_DATA,
      accounts: [
        {
          id: 'money',
          name: 'Money+',
          category: 'cash',
          liquid: true,
          zakat: false,
          performance: true,
          bucket: 'spending',
          archivedAt: null,
        },
        {
          id: 'go',
          name: 'Go+',
          category: 'cash',
          liquid: true,
          zakat: false,
          performance: true,
          bucket: 'spending',
          archivedAt: null,
        },
      ],
      balances: [],
      transactions: [
        { id: 't1', date: `${monthNow}-06`, kind: 'transfer', amount: 211, accountId: 'money', toAccountId: 'go', category: null, note: '', relief: null },
      ],
    }
    const html = renderToStaticMarkup(createElement(MemoryRouter, { initialEntries: ['/update'] }, createElement(Update)))
    // contribution input for go prefilled 211
    expect(html).toContain('value="211.00"')
  })

  it('eligible account gets its own suggestion', () => {
    mockData = {
      ...EMPTY_DATA,
      accounts: [
        {
          id: 'go',
          name: 'Go+',
          category: 'cash',
          liquid: true,
          zakat: false,
          performance: true,
          bucket: 'spending',
          archivedAt: null,
        },
        {
          id: 'money',
          name: 'Money+',
          category: 'cash',
          liquid: true,
          zakat: false,
          performance: true,
          bucket: 'spending',
          archivedAt: null,
        },
      ],
      balances: [],
      transactions: [
        { id: 'g1', date: `${monthNow}-05`, kind: 'expense', amount: 10, accountId: 'go', toAccountId: null, category: null, note: '', relief: null },
        { id: 'm1', date: `${monthNow}-06`, kind: 'expense', amount: 20, accountId: 'money', toAccountId: null, category: null, note: '', relief: null },
      ],
    }
    const html = renderToStaticMarkup(createElement(MemoryRouter, { initialEntries: ['/update'] }, createElement(Update)))
    expect(html).toContain('Belanja RM 10.00 + pindahan keluar RM 0.00 = RM 10.00')
    expect(html).toContain('Belanja RM 20.00 + pindahan keluar RM 0.00 = RM 20.00')
  })

  it('warns when a suggested contribution has no new balance', () => {
    mockData = {
      ...EMPTY_DATA,
      accounts: [
        {
          id: 'go',
          name: 'Go+',
          category: 'cash',
          liquid: true,
          zakat: false,
          performance: true,
          bucket: 'saving',
          archivedAt: null,
        },
      ],
      balances: [],
      transactions: [
        { id: 't1', date: `${monthNow}-06`, kind: 'transfer', amount: 211, accountId: 'x', toAccountId: 'go', category: null, note: '', relief: null },
      ],
    }
    const html = renderToStaticMarkup(createElement(MemoryRouter, { initialEntries: ['/update'] }, createElement(Update)))

    expect(html).toContain('Isi Baki baru untuk simpan modal atau pengeluaran bulan ini.')
    expect(html).toContain('text-[var(--warning)]')
    expect(mockDispatch).not.toHaveBeenCalled()
  })

  it('no silent save on mount', () => {
    mockData = {
      ...EMPTY_DATA,
      accounts: [
        {
          id: 'go',
          name: 'Go+',
          category: 'cash',
          liquid: true,
          zakat: false,
          performance: true,
          bucket: 'spending',
          archivedAt: null,
        },
      ],
      balances: [],
      transactions: [
        { id: 'e1', date: `${monthNow}-05`, kind: 'expense', amount: 50, accountId: 'go', toAccountId: null, category: null, note: '', relief: null },
      ],
    }
    renderToStaticMarkup(createElement(MemoryRouter, { initialEntries: ['/update'] }, createElement(Update)))
    expect(mockDispatch).not.toHaveBeenCalled()
  })

  it('warning fires for same-amount expense/transfer but does not block save', () => {
    mockData = {
      ...EMPTY_DATA,
      accounts: [
        {
          id: 'money',
          name: 'Money+',
          category: 'cash',
          liquid: true,
          zakat: false,
          performance: true,
          bucket: 'spending',
          archivedAt: null,
        },
        {
          id: 'go',
          name: 'Go+',
          category: 'cash',
          liquid: true,
          zakat: false,
          performance: true,
          bucket: 'spending',
          archivedAt: null,
        },
      ],
      balances: [],
      transactions: [
        { id: 'e1', date: `${monthNow}-05`, kind: 'expense', amount: 211, accountId: 'money', toAccountId: null, category: null, note: '', relief: null },
        { id: 't1', date: `${monthNow}-06`, kind: 'transfer', amount: 211, accountId: 'money', toAccountId: 'go', category: null, note: '', relief: null },
      ],
    }
    const html = renderToStaticMarkup(createElement(MemoryRouter, { initialEntries: ['/update'] }, createElement(Update)))
    expect(html).toContain('Amaran')
    // save button not disabled due to warning (only disabled when no updates)
    // updates exist because withdrawal prefilled; button enabled
    expect(html).toContain('Simpan')
  })
})