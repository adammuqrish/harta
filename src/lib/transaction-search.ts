import type { Transaction } from '../data/types'

export function filterTransactions(
  rows: Transaction[],
  query: string,
  nameOf: (id: string | null) => string,
): Transaction[] {
  const q = query.trim().toLowerCase()
  if (q === '') return rows
  return rows.filter((t) =>
    [
      t.note,
      t.category ?? '',
      nameOf(t.accountId),
      nameOf(t.toAccountId),
      String(t.amount),
      t.kind,
    ].some((part) => part.toLowerCase().includes(q)),
  )
}
