import { describe, expect, it } from 'vitest'
import { EMPTY_DATA } from './types'
import { parseStored } from './parseStored'
import { SEED, startingData } from './seed'

describe('seed', () => {
  it('starts a fresh browser with the owner accounts', () => {
    const data = startingData(parseStored(null))
    expect(data.accounts).toHaveLength(7)
    expect(data.balances).toHaveLength(7)
    expect(SEED.accounts.map((a) => a.name)).toContain('ASB')
  })

  it('keeps data that is already there', () => {
    const withAccount = {
      ...EMPTY_DATA,
      accounts: [
        { id: 'x', name: 'Bank', category: 'cash' as const, liquid: true, zakat: true, archivedAt: null },
      ],
    }
    const result = startingData({ data: withAccount, failed: false })
    expect(result.accounts).toHaveLength(1)
    expect(result.accounts[0].name).toBe('Bank')
  })

  it('never seeds over unreadable data', () => {
    expect(startingData({ data: EMPTY_DATA, failed: true }).accounts).toHaveLength(0)
  })
})
