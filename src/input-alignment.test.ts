import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

function css(): string {
  return readFileSync(new URL('./index.css', import.meta.url), 'utf8')
}

function ruleBody(selector: string): string {
  return css().match(new RegExp(`${selector}\\s*\\{([^}]*)\\}`))?.[1] ?? ''
}

describe('input alignment', () => {
  it('counts text field padding only once', () => {
    expect(css()).toContain('padding: 0 var(--control-padding-x)')
    expect(css()).toContain('padding-right: var(--date-icon-space) !important')
  })

  it('makes the add pot button as tall as the inputs', () => {
    const bucket = readFileSync(new URL('./pages/Bucket.tsx', import.meta.url), 'utf8')

    expect(bucket).toMatch(/<button[^>]*min-h-11[^>]*>[\s\S]*?Tambah pot/i)
    expect(css()).toMatch(/\.ui-button\s*\{[^}]*min-height: var\(--control-height\)/)
  })

  it('widens the contribution input', () => {
    const update = readFileSync(new URL('./pages/Update.tsx', import.meta.url), 'utf8')

    expect(update).toContain('contribution-input')
    expect(update).toContain('max-w-none')
    expect(css()).toContain('input[type=\'number\']:not(.contribution-input):not(.withdrawal-input)')
    expect(css()).not.toContain(".rt-TextFieldInput[type='number']")
    expect(css()).toMatch(/\.contribution-input\s*\{[^}]*text-align: right/)
  })

  it('widens the withdrawal input', () => {
    const update = readFileSync(new URL('./pages/Update.tsx', import.meta.url), 'utf8')

    expect(update).toContain('withdrawal-input')
    expect(update).toContain('max-w-none')
    expect(css()).toContain('input[type=\'number\']:not(.contribution-input):not(.withdrawal-input)')
    expect(css()).toMatch(/\.withdrawal-input\s*\{[^}]*max-width: none/)
    expect(css()).toMatch(/\.withdrawal-input\s*\{[^}]*text-align: right/)
  })
})