import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { Field } from './components/ui'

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
})
