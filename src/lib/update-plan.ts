import type { Account, HartaData } from '../data/types'
import { parseAmount } from './amounts'
import { isPerformanceAccount } from './performance'

export interface BalanceUpdate {
  accountId: string
  month: string
  amount: number
  contribution?: number
  withdrawal?: number
}

export function balanceUpdatesToSave(
  data: HartaData,
  month: string,
  accounts: Account[],
  edits: Record<string, string>,
  contributions: Record<string, string>,
  withdrawals: Record<string, string> = {},
): BalanceUpdate[] {
  const updates: BalanceUpdate[] = []
  for (const account of accounts) {
    const rawBalance = edits[account.id]
    const rawContribution = isPerformanceAccount(account) ? contributions[account.id] : undefined
    const rawWithdrawal = isPerformanceAccount(account) ? withdrawals[account.id] : undefined
    if (rawBalance === undefined && rawContribution === undefined && rawWithdrawal === undefined) continue

    if (rawBalance !== undefined && parseAmount(rawBalance) === null) continue
    const saved = data.balances.find((b) => b.accountId === account.id && b.month === month)
    let amount: number
    if (rawBalance === undefined) {
      if (saved === undefined) continue
      amount = saved.amount
    } else {
      const parsed = parseAmount(rawBalance)
      if (parsed === null) continue
      amount = parsed
    }

    let contribution: number | undefined
    if (isPerformanceAccount(account)) {
      if (rawContribution === undefined) {
        contribution = saved?.contribution ?? 0
      } else if (rawContribution.trim() === '') {
        contribution = 0
      } else {
        const parsed = parseAmount(rawContribution)
        if (parsed === null) continue
        contribution = parsed
      }
    }

    let withdrawal: number | undefined
    if (isPerformanceAccount(account)) {
      if (rawWithdrawal === undefined) {
        withdrawal = saved?.withdrawal ?? 0
      } else if (rawWithdrawal.trim() === '') {
        withdrawal = 0
      } else {
        const parsed = parseAmount(rawWithdrawal)
        if (parsed === null) continue
        withdrawal = parsed
      }
    }

    updates.push({
      accountId: account.id,
      month,
      amount,
      ...(contribution !== undefined ? { contribution } : {}),
      ...(withdrawal !== undefined ? { withdrawal } : {}),
    })
  }
  return updates
}
