import dayjs from 'dayjs'
import type { Transaction } from '../data/types'

export interface Anchor {
  accountId: string
  month: string
  amount: number
}

export interface AccountLike {
  id: string
  category: string
}

export function monthEnd(month: string): string {
  return dayjs(`${month}-01`).endOf('month').format('YYYY-MM-DD')
}

function latestAnchor(anchors: Anchor[], accountId: string, month: string): Anchor | null {
  let best: Anchor | null = null
  for (const anchor of anchors) {
    if (anchor.accountId !== accountId || anchor.month > month) continue
    if (best === null || anchor.month > best.month) best = anchor
  }
  return best
}

function effect(transaction: Transaction, accountId: string): number {
  if (transaction.kind === 'income' && transaction.accountId === accountId) return transaction.amount
  if (transaction.kind === 'expense' && transaction.accountId === accountId) return -transaction.amount
  if (transaction.kind === 'transfer') {
    if (transaction.accountId === accountId) return -transaction.amount
    if (transaction.toAccountId === accountId) return transaction.amount
  }
  return 0
}

// A typed monthly balance is the truth for its month; movements after it fill the gap
// until the next typed balance replaces them.
export function accountBalanceAt(
  anchors: Anchor[],
  transactions: Transaction[],
  accountId: string,
  date: string,
): number {
  const month = date.slice(0, 7)
  const anchor = latestAnchor(anchors, accountId, month)
  const since = anchor === null ? '' : monthEnd(anchor.month)
  let balance = anchor === null ? 0 : anchor.amount

  for (const transaction of transactions) {
    if (transaction.date <= since) continue
    if (transaction.date > date) continue
    balance += effect(transaction, accountId)
  }

  return balance
}

export function accountFlow(
  transactions: Transaction[],
  accountId: string,
  start: string,
  end: string,
): { masuk: number; keluar: number } {
  let masuk = 0
  let keluar = 0
  for (const transaction of transactions) {
    if (transaction.date < start || transaction.date > end) continue
    const change = effect(transaction, accountId)
    if (change > 0) masuk += change
    if (change < 0) keluar += -change
  }
  return { masuk, keluar }
}

export function netWorthAt(  accounts: AccountLike[],
  anchors: Anchor[],
  transactions: Transaction[],
  date: string,
): number {
  let total = 0
  for (const account of accounts) {
    const balance = accountBalanceAt(anchors, transactions, account.id, date)
    total += account.category === 'debt' ? -balance : balance
  }
  return total
}
