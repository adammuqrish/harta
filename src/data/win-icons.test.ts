import { describe, expect, it } from 'vitest'
import { ICON_PATHS } from './win-icons'

describe('win icons', () => {
  it('has a path for every required icon', () => {
    const names = ['home', 'edit', 'wallet', 'menu', 'plus', 'refresh', 'save', 'export', 'folder'] as const
    for (const name of names) {
      expect(ICON_PATHS[name]).toBeTruthy()
      expect(ICON_PATHS[name].length).toBeGreaterThan(4)
    }
  })
})
