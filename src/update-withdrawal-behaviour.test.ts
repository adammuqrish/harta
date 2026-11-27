import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi, beforeEach } from 'vitest'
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
    const html = renderToStaticMarkup(createElement(Update))
    // input value should be manual 999, not suggested 50
    expect(html).toContain('value="999"')
    expect(html).not.toContain('value="50"')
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
    const html = renderToStaticMarkup(createElement(Update))
    // per-account suggestions appear in helper lines
    expect(html).toContain('Cadangan (perbelanjaan): RM 10.00')
    expect(html).toContain('Cadangan (perbelanjaan): RM 20.00')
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
    renderToStaticMarkup(createElement(Update))
    expect(mockDispatch).not.toHaveBeenCalled()
  })
})