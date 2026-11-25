import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { load } from 'cheerio'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { Field } from './components/ui'
import Budget from './pages/Budget'
import Money from './pages/Money'

vi.mock('./data/store', async () => {
  const { EMPTY_DATA } = await import('./data/types')
  const now = new Date()
  const month = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`

  return {
    useHarta: () => ({
      data: {
        ...EMPTY_DATA,
        bills: [{ id: 'bill-1', name: 'Internet', amount: 120, dueDay: 5 }],
        transactions: [
          {
            id: 'tx-1',
            date: `${month}-15`,
            kind: 'expense',
            amount: 12,
            accountId: null,
            toAccountId: null,
            category: 'makan',
            note: 'Nasi lemak',
            relief: null,
          },
        ],
      },
      dispatch: vi.fn(),
    }),
  }
})

describe('ui spacing', () => {
  it('separates field hints from inputs by 8px', () => {
    const html = renderToStaticMarkup(
      createElement(Field, {
        label: 'Bulan',
        hint: 'Pilih bulan',
        children: createElement('input', { type: 'month' }),
      }),
    )

    expect(html).toContain('mt-2')
    expect(html).not.toContain('mt-1')
  })

  it('cards the bill and relief sections with a small bill action', () => {
    const $ = load(renderToStaticMarkup(createElement(Budget)))
    const billHeading = $('h2').filter((_, element) => $(element).text().trim() === 'Bil bulan ini')
    const reliefHeading = $('h2').filter((_, element) => $(element).text().trim().startsWith('Pelepasan cukai'))

    expect(billHeading.length).toBe(1)
    expect(billHeading.parent().next('section').length).toBe(1)
    expect(billHeading.parent().find('button').hasClass('min-h-8')).toBe(true)
    expect(reliefHeading.length).toBe(1)
    expect(reliefHeading.parent().next('section').length).toBe(1)
  })

  it('keeps the transaction list compact', () => {
    const html = renderToStaticMarkup(
      createElement(MemoryRouter, { initialEntries: ['/duit'] }, createElement(Money)),
    )
    const $ = load(html)

    expect($('body').text()).toContain('Nasi lemak')
    expect($('table').length).toBe(1)
    expect($('table').closest('section').hasClass('max-w-[760px]')).toBe(true)
  })
})
