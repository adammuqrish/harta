import { describe, expect, it } from 'vitest'
import { isOutsideRect } from './dialog'

const rect = { left: 100, right: 300, top: 50, bottom: 250 }

describe('dialog backdrop clicks', () => {
  it('keeps clicks inside the panel open', () => {
    expect(isOutsideRect({ clientX: 110, clientY: 60 }, rect)).toBe(false)
    expect(isOutsideRect({ clientX: 290, clientY: 240 }, rect)).toBe(false)
  })

  it('closes only clicks outside the panel', () => {
    expect(isOutsideRect({ clientX: 99, clientY: 150 }, rect)).toBe(true)
    expect(isOutsideRect({ clientX: 301, clientY: 150 }, rect)).toBe(true)
    expect(isOutsideRect({ clientX: 200, clientY: 49 }, rect)).toBe(true)
    expect(isOutsideRect({ clientX: 200, clientY: 251 }, rect)).toBe(true)
  })
})
