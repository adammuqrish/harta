import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

function accounts(): string {
  return readFileSync(new URL('./pages/Accounts.tsx', import.meta.url), 'utf8')
}

describe('account form layout', () => {
  it('groups the form into clear sections', () => {
    const code = accounts()

    expect((code.match(/account-form-section/g) ?? []).length).toBeGreaterThanOrEqual(2)
    expect(code).toContain('account-form-primary')
    expect(code).toContain('account-form-pair grid grid-cols-1 gap-3 sm:grid-cols-2')
    expect(code).toContain('account-form-options')
    expect(code).toContain('account-form-footer')
    expect(code).not.toContain('grid grid-cols-1 gap-4 lg:grid-cols-2')
  })

  it('keeps account rows inside their column', () => {
    const css = readFileSync(new URL('./index.css', import.meta.url), 'utf8')
    const rowRule = css.match(/\.account-row-button\s*\{([^}]*)\}/s)?.[1] ?? ''

    expect(rowRule).toContain('width: 100%')
  })
})
