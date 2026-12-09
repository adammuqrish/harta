import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import Update from './pages/Update'

vi.mock('./data/store', async () => {
  const { EMPTY_DATA } = await import('./data/types')
  const now = new Date()
  const month = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`

  return {
    useHarta: () => ({
      data: {
        ...EMPTY_DATA,
        accounts: [
          {
            id: 'account-1',
            name: 'ASB',
            category: 'fund',
            liquid: false,
            zakat: true,
            performance: true,
            bucket: 'investment',
            archivedAt: null,
          },
          {
            id: 'account-2',
            name: 'Maybank',
            category: 'cash',
            liquid: true,
            zakat: false,
            performance: false,
            bucket: 'spending',
            archivedAt: null,
          },
        ],
        balances: [
          { accountId: 'account-1', month, amount: 1000, contribution: 100 },
          { accountId: 'account-2', month, amount: 500 },
        ],
      },
      dispatch: vi.fn(),
    }),
  }
})

describe('update layout', () => {
  it('uses responsive columns for account cards', () => {
    const html = renderToStaticMarkup(createElement(MemoryRouter, { initialEntries: ['/update'] }, createElement(Update)))

    expect(html).toContain('ASB')
    expect(html).toContain('Maybank')
    expect(html).toContain('lg:columns-2')
    expect((html.match(/id="contribution-account-1"/g) || []).length).toBe(1)
    expect(html).not.toContain('id="contribution-account-2"')
  })
})
