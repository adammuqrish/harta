import type { HartaData } from './types'
import type { StoredResult } from './parseStored'

// Starting point for a browser with no data yet: the owner's accounts at Nov 2026.
export const SEED: HartaData = {
  version: 1,
  settings: {
    goldPerGram: null,
    goldFetchedAt: null,
    monthlySpend: 0,
    haulStart: null,
    lastExportAt: null,
  },
  accounts: [
    { id: 'kwsp', name: 'KWSP Konvensional', category: 'retirement', liquid: false, zakat: true, archivedAt: null },
    { id: 'asb', name: 'ASB', category: 'fund', liquid: false, zakat: true, archivedAt: null },
    { id: 'versa-cash-i', name: 'Versa Cash-i', category: 'cash', liquid: true, zakat: true, archivedAt: null },
    { id: 'ptptn-simpanan', name: 'PTPTN Simpanan', category: 'cash', liquid: false, zakat: true, archivedAt: null },
    { id: 'shopeepay-money', name: 'ShopeePay Money+', category: 'cash', liquid: true, zakat: true, archivedAt: null },
    { id: 'tng-go', name: 'TNG GO+', category: 'cash', liquid: true, zakat: true, archivedAt: null },
    { id: 'ptptn-pinjaman', name: 'PTPTN Pinjaman', category: 'debt', liquid: false, zakat: false, archivedAt: null },
  ],
  balances: [
    { accountId: 'kwsp', month: '2026-11', amount: 3162.1 },
    { accountId: 'asb', month: '2026-11', amount: 1753.29 },
    { accountId: 'versa-cash-i', month: '2026-11', amount: 10465.79 },
    { accountId: 'ptptn-simpanan', month: '2026-11', amount: 812.35 },
    { accountId: 'shopeepay-money', month: '2026-11', amount: 350.29 },
    { accountId: 'tng-go', month: '2026-11', amount: 329.21 },
    { accountId: 'ptptn-pinjaman', month: '2026-11', amount: 7493.9 },
  ],
  goals: [],
}

export function startingData(stored: StoredResult): HartaData {
  if (stored.failed) return stored.data
  return stored.data.accounts.length === 0 ? SEED : stored.data
}
