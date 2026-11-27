import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

function src(path: string): string {
  return readFileSync(new URL(path, import.meta.url), 'utf8')
}

describe('dialog wrappers', () => {
  const code = src('./components/dialog.tsx')

  it('exports Dialog and AlertDialog', () => {
    expect(code).toMatch(/export (function|const) Dialog\b/)
    expect(code).toMatch(/export (function|const) AlertDialog\b/)
  })

  it('Dialog uses headless @radix-ui/react-dialog', () => {
    expect(code).toContain('@radix-ui/react-dialog')
  })

  it('AlertDialog uses headless @radix-ui/react-alert-dialog', () => {
    expect(code).toContain('@radix-ui/react-alert-dialog')
  })

  it('uses existing design tokens', () => {
    expect(code).toContain('var(--')
  })

  it('uses Tailwind classes', () => {
    expect(code).toMatch(/className=/)
  })

  it('preserves overlay behaviour', () => {
    expect(code).toMatch(/Overlay/i)
  })
})