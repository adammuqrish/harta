import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

function src(path: string): string {
  return readFileSync(new URL(path, import.meta.url), 'utf8')
}

describe('transaction form layout', () => {
  it('keeps the two-column transaction grid', () => {
    const money = src('./pages/Money.tsx')

    expect(money).toContain('transaction-form')
    expect(money).toContain('grid grid-cols-1 gap-3 md:grid-cols-2')
  })

  it('fills every control in its column', () => {
    const css = src('./index.css')
    const fieldRule = css.match(/\.transaction-form \.rt-TextFieldRoot\s*\{([^}]*)\}/s)?.[1] ?? ''
    const triggerRule = css.match(/\.transaction-form \.rt-SelectTrigger\s*\{([^}]*)\}/s)?.[1] ?? ''

    expect(fieldRule).toContain('width: 100%')
    expect(fieldRule).toContain('max-width: none')
    expect(triggerRule).toContain('width: 100%')
  })

  it('spans Nota and Ke akaun across two columns', () => {
    const money = src('./pages/Money.tsx')

    expect((money.match(/md:col-span-2/g) ?? []).length).toBeGreaterThanOrEqual(2)
  })

  it('moves Simpan into a right-aligned footer row', () => {
    const money = src('./pages/Money.tsx')

    expect(money).toContain('transaction-form-footer')
    expect(money).toContain('justify-end')
  })
})
