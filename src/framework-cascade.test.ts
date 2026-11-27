import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

function src(path: string): string {
  return readFileSync(new URL(path, import.meta.url), 'utf8')
}

describe('framework cascade', () => {
  it('does not import Radix CSS directly in main.tsx', () => {
    const main = src('./main.tsx')
    expect(main).not.toMatch(/import\s+['"]@radix-ui\/themes\/styles\.css['"]/)
  })

  it('imports Radix CSS into a radix layer in index.css', () => {
    const css = src('./index.css')
    expect(css).toMatch(/@layer\s+radix\b/)
    expect(css).toContain('@radix-ui/themes/styles.css')
    expect(css).toMatch(/layer\(\s*radix\s*\)/)
  })

  it('declares the radix layer before Tailwind layers', () => {
    const css = src('./index.css')
    const radixLayerIndex = css.indexOf('@layer radix')
    const tailwindImportIndex = css.indexOf('@import "tailwindcss"')
    expect(radixLayerIndex).toBeGreaterThanOrEqual(0)
    expect(tailwindImportIndex).toBeGreaterThan(radixLayerIndex)
  })
})
