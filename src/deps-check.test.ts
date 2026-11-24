import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

describe('fintech dependencies', () => {
  it('has tailwind and lucide', () => {
    const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'))
    expect(pkg.dependencies.tailwindcss).toBeTruthy()
    expect(pkg.dependencies['lucide-react']).toBeTruthy()
  })
})
