import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

function css(): string {
  return readFileSync(new URL('./index.css', import.meta.url), 'utf8')
}

describe('post-migration regressions', () => {
  it('excludes checkbox from the global button min-height rule', () => {
    const text = css()
    expect(text).toMatch(/button:not\(\.ui-button-sm\):not\(\.ui-icon-button\):not\(\[role="checkbox"\]\)/)
  })

  it('excludes number inputs from the 360px max-width rule', () => {
    const text = css()
    expect(text).toMatch(/input:not\(\[type='checkbox'\]\):not\(\[type='radio'\]\):not\(\[type='file'\]\):not\(\[type='date'\]\):not\(\[type='month'\]\):not\(\[type='number'\]\):not\(\.contribution-input\):not\(\.withdrawal-input\)\s*\{[^}]*max-width: 360px/s)
  })

  it('caps balance card inputs at 140px and keeps right alignment', () => {
    const text = css()
    const rule = text.match(/\.balance-card-row input\s*\{([^}]*)\}/s)?.[1] ?? ''
    expect(rule).toContain('max-width: 140px')
    expect(rule).toContain('text-align: right')
  })

  it('makes account row buttons flex containers', () => {
    const text = css()
    const rule = text.match(/\.account-row-button\s*\{([^}]*)\}/s)?.[1] ?? ''
    expect(rule).toContain('display: flex')
    expect(rule).toContain('align-items: center')
  })
})
