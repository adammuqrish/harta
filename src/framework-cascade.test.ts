import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

function src(path: string): string {
  return readFileSync(new URL(path, import.meta.url), 'utf8')
}

describe('framework cascade', () => {
  it('does not import Radix Themes in main.tsx', () => {
    const main = src('./main.tsx')
    expect(main).not.toMatch(/@radix-ui\/themes/)
  })

  it('does not import Radix CSS into index.css', () => {
    const css = src('./index.css')
    expect(css).not.toContain('@radix-ui/themes/styles.css')
    expect(css).not.toMatch(/@layer\s+radix\b/)
  })

  it('imports Tailwind CSS into index.css', () => {
    const css = src('./index.css')
    expect(css).toContain('@import "tailwindcss"')
  })
})