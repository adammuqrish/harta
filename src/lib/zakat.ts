import type { HartaData } from '../data/types'
import { accountValue, latestMonth, networthAt } from './networth'
import { monthRange } from './months'

export function nisab(goldPerGram: number): number {
  return 85 * goldPerGram
}

export function zakatBase(data: HartaData, month: string): number {
  let base = 0
  for (const account of data.accounts) {
    if (!account.zakat) continue
    const value = accountValue(data, account, month)
    base += account.category === 'debt' ? -value : value
  }
  return base
}

export function zakatDue(base: number, nisabValue: number): number {
  return nisabValue > 0 && base >= nisabValue ? base * 0.025 : 0
}

export interface HaulStatus {
  days: number
  monthsChecked: number
  failingMonths: string[]
  eligible: boolean
}

// Every month is compared against today's nisab, because past gold prices are not stored.
export function haulStatus(
  data: HartaData,
  haulStart: string,
  nisabValue: number,
  today: Date,
): HaulStatus {
  const days = Math.floor((today.getTime() - new Date(haulStart).getTime()) / 86_400_000)
  const startMonth = haulStart.slice(0, 7)
  const endMonth = latestMonth(data) ?? startMonth
  const months = monthRange(startMonth, endMonth)
  const failingMonths = months.filter((month) => networthAt(data, month) < nisabValue)

  return {
    days,
    monthsChecked: months.length,
    failingMonths,
    eligible: days >= 365 && months.length > 0 && failingMonths.length === 0,
  }
}
