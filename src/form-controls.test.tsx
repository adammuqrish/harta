import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

function src(path: string): string {
  return readFileSync(new URL(path, import.meta.url), 'utf8')
}

describe('form controls', () => {
  const code = src('./components/form-controls.tsx')

  it('exports Input, Checkbox, Progress and Select', () => {
    expect(code).toMatch(/export (function|const) Input\b/)
    expect(code).toMatch(/export (function|const) Checkbox\b/)
    expect(code).toMatch(/export (function|const) Progress\b/)
    expect(code).toMatch(/export (function|const) Select\b/)
  })

  it('Select uses headless @radix-ui/react-select', () => {
    expect(code).toContain("@radix-ui/react-select")
  })

  it('uses existing design tokens', () => {
    expect(code).toContain('var(--')
  })

  it('uses Tailwind classes', () => {
    expect(code).toMatch(/className=/)
  })

  it('Checkbox uses headless radix checkbox', () => {
    expect(code).toContain('@radix-ui/react-checkbox')
  })

  it('Progress uses headless radix progress', () => {
    expect(code).toContain('@radix-ui/react-progress')
  })
})