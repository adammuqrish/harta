// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import QuickRecord from './components/QuickRecord'

afterEach(cleanup)

describe('Quick Record amount label', () => {
  it('puts the amount label text in its own element above the number input', () => {
    render(<QuickRecord open={false} onClose={() => {}} />)

    const label = screen.getByText('Jumlah (RM)')
    expect(label.tagName).toBe('SPAN')
    expect(label.parentElement?.tagName).toBe('LABEL')
    expect(label.nextElementSibling?.tagName).toBe('INPUT')
  })
})
