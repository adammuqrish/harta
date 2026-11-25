import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import Update from './pages/Update'

vi.mock('./data/store', async () => {
  const { EMPTY_DATA } = await import('./data/types')

  return {
    useHarta: () => ({
      data: {
        ...EMPTY_DATA,
        accounts: [],
        balances: [],
      },
      dispatch: vi.fn(),
    }),
  }
})

describe('update layout empty', () => {
  it('renders the empty account state', () => {
    const html = renderToStaticMarkup(
      createElement(MemoryRouter, { initialEntries: ['/update'] }, createElement(Update)),
    )

    expect(html).toContain('Tiada akaun lagi.')
    expect(html).toContain('/accounts')
  })
})
