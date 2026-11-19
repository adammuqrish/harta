import { afterEach, describe, expect, it, vi } from 'vitest'
import { useHarta } from './store'
import { EMPTY_DATA } from './types'

describe('store reload', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('fills in a missing bill transaction when data loads', async () => {
    const payload = {
      ...EMPTY_DATA,
      bills: [{ id: 'b1', name: 'Internet', amount: 120, dueDay: 5 }],
      billPayments: [{ billId: 'b1', month: '2026-11' }],
    }
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({ ok: true, json: async () => payload }),
    )
    await useHarta.getState().reload()
    expect(useHarta.getState().data.transactions.map((t) => t.id)).toEqual(['bill-b1-2026-11'])
  })
})
