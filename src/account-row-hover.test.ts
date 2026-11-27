import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

function css(): string {
  return readFileSync(new URL('./index.css', import.meta.url), 'utf8')
}

describe('account row hover affordance', () => {
  it('raises the background on hover using an existing token', () => {
    const text = css()
    const rule = text.match(/\.account-row-button:hover\s*\{([^}]*)\}/s)?.[1] ?? ''
    expect(rule).toContain('background-color: var(--panel-raised)')
  })

  it('keeps keyboard focus styling intact', () => {
    const text = css()
    expect(text).toContain(':focus-visible')
    expect(text).toContain('outline: 2px solid var(--accent)')
  })
})
