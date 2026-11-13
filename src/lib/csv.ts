import type { HartaData } from '../data/types'
import { CATEGORY_LABEL } from '../data/labels'

function escape(value: string): string {
  return /[",\n]/.test(value) ? `"${value.replaceAll('"', '""')}"` : value
}

// One row per balance, oldest month first: the shape Excel users expect.
export function balancesCsv(data: HartaData): string {
  const byId = new Map(data.accounts.map((account) => [account.id, account]))
  const rows = [...data.balances]
    .filter((balance) => byId.has(balance.accountId))
    .sort((a, b) => (a.month === b.month ? a.accountId.localeCompare(b.accountId) : a.month < b.month ? -1 : 1))
    .map((balance) => {
      const account = byId.get(balance.accountId)!
      const amount = account.category === 'debt' ? -balance.amount : balance.amount
      return [
        balance.month,
        escape(account.name),
        CATEGORY_LABEL[account.category],
        amount.toFixed(2),
      ].join(',')
    })

  return ['bulan,akaun,kategori,jumlah', ...rows].join('\n') + '\n'
}
