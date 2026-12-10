import { existsSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

function src(path: string): string {
  return readFileSync(new URL(path, import.meta.url), 'utf8')
}

describe('dead code removal', () => {
  it('has no unused chart, dot or icon files', () => {
    expect(existsSync(new URL('./components/NetworthChart.tsx', import.meta.url))).toBe(false)
    expect(existsSync(new URL('./components/Dot.tsx', import.meta.url))).toBe(false)
    expect(existsSync(new URL('./data/win-icons.ts', import.meta.url))).toBe(false)
    expect(existsSync(new URL('./assets/windows-xp.webp', import.meta.url))).toBe(false)
    expect(existsSync(new URL('../public/icons.svg', import.meta.url))).toBe(false)
  })

  it('does not export Field from the shared ui module', () => {
    expect(src('./components/ui.tsx')).not.toContain('export function Field')
  })

  it('keeps only the four typed withdrawal helpers', () => {
    const code = src('./lib/withdrawal-suggestion.ts')
    expect(code).not.toContain('function normalize')
    expect(code).not.toContain('...args: unknown[]')
    expect(code.match(/export function/g)).toHaveLength(4)
    expect(code).not.toMatch(/\b(hasDuplicate|hasSameAmount|isDuplicateAmount|duplicateAmountWarning|sameAmountWarning|transferExpenseDuplicateWarning|suggestWithdrawal|withdrawalSuggestion|suggestedWithdrawals|suggestWithdrawals|suggestContribution|contributionSuggestion|suggestedContributions|suggestedWithdrawalFromData|suggestedContributionFromData)\b/)
  })
})
