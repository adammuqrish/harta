import type { GoldPrice, HartaData } from '../data/types'
import { accountValue, latestMonth } from './networth'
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

// Latest stored price on or before the month end. An earlier month's price is the fallback.
export function goldPriceForMonth(prices: GoldPrice[], month: string): number | null {
  let best: GoldPrice | null = null
  for (const price of prices) {
    if (price.date.slice(0, 7) > month) continue
    if (best === null || price.date > best.date) best = price
  }
  return best === null ? null : best.pricePerGram
}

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
  const failingMonths = months.filter((month) => {
    const price = goldPriceForMonth(data.goldPrices ?? [], month)
    // No stored price for that month yet: keep today's nisab.
    const threshold = price === null ? nisabValue : nisab(price)
    return zakatBase(data, month) < threshold
  })

  return {
    days,
    monthsChecked: months.length,
    failingMonths,
    eligible: days >= 365 && months.length > 0 && failingMonths.length === 0,
  }
}
