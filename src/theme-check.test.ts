import { readFileSync, existsSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

describe('theme baseline', () => {
  it('has no win7 spike route', () => {
    const app = readFileSync(new URL('./App.tsx', import.meta.url), 'utf8')
    expect(app).not.toContain('Win7Spike')
    expect(app).not.toContain('win7')
  })

  it('has no spike files left', () => {
    expect(existsSync(new URL('./pages/Win7Spike.tsx', import.meta.url))).toBe(false)
    expect(existsSync(new URL('./styles-win7.css', import.meta.url))).toBe(false)
  })

  it('uses the light theme', () => {
    const main = readFileSync(new URL('./main.tsx', import.meta.url), 'utf8')
    expect(main).toContain('appearance="light"')
    expect(main).not.toContain('appearance="dark"')
  })
})
