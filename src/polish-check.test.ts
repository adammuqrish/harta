import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

describe('ui polish', () => {
  it('has no yellow callout left', () => {
    const css = readFileSync(new URL('./styles.css', import.meta.url), 'utf8')
    expect(css).toContain('.rt-CalloutRoot')
    expect(css.toLowerCase()).not.toContain('#fff9db')
  })

  it('has glossy small buttons', () => {
    const css = readFileSync(new URL('./styles.css', import.meta.url), 'utf8')
    expect(css).toContain('.w7-mini')
    expect(css).toContain('#707070')
  })

  it('makes the bottom bar a glossy blue Aero strip', () => {
    const css = readFileSync(new URL('./styles.css', import.meta.url), 'utf8')
    expect(css).toContain('.bottom-nav')
    expect(css).toMatch(/\.bottom-nav[\s\S]*#3c7fb1/i)
  })

  it('gives icons a gloss gradient', () => {
    const icon = readFileSync(new URL('./components/WinIcon.tsx', import.meta.url), 'utf8')
    expect(icon).toContain('linearGradient')
    expect(icon).toContain('highlight')
  })

  it('uses the supplied wallpaper and keeps tab labels readable', () => {
    const css = readFileSync(new URL('./styles.css', import.meta.url), 'utf8')
    expect(css).toContain('windows-xp.webp')
    expect(css.toLowerCase()).toContain('rgba(255, 255, 255')
  })
})
