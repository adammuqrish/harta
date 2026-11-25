import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

describe('compact layout', () => {
  it('gives every input readable horizontal padding and a 44px target', () => {
    const css = readFileSync(new URL('./index.css', import.meta.url), 'utf8')

    expect(css).toContain('padding-left: 12px')
    expect(css).toContain('padding-right: 12px')
    expect(css).toContain('min-height: 44px')
  })
})
