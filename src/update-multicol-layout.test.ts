import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import Update from './pages/Update'

vi.mock('./data/store', async () => {
  const { EMPTY_DATA } = await import('./data/types')

  return {
    useHarta: () => ({
      data: {
        ...EMPTY_DATA,
        accounts: [
          {
            id: 'a1',
            name: 'ASB',
            category: 'fund',
            liquid: false,
            zakat: true,
            performance: false,
            archivedAt: null,
          },
          {
            id: 'a2',
            name: 'Maybank',
            category: 'cash',
            liquid: true,
            zakat: false,
            performance: false,
            archivedAt: null,
          },
        ],
        balances: [],
      },
      dispatch: vi.fn(),
    }),
  }
})

describe('update balance layout', () => {
  it('flows account cards into columns instead of stretched grid rows', () => {
    const html = renderToStaticMarkup(createElement(MemoryRouter, { initialEntries: ['/update'] }, createElement(Update)))
    const list = html.match(/<div class="([^"]*columns-1[^"]*)">/)?.[1] ?? ''

    expect(list).toContain('lg:columns-2')
    expect(list).toContain('xl:columns-3')
    expect(list).toContain('2xl:columns-4')
    expect(list).not.toContain('grid-cols')
    expect((html.match(/break-inside-avoid/g) ?? []).length).toBe(2)
    expect(html.indexOf('ASB')).toBeLessThan(html.indexOf('Maybank'))
  })
})
