import type { HartaData } from '../data/types'
import { accountValue } from './networth'

export function liquidTotal(data: HartaData, month: string): number {
  let total = 0
  for (const account of data.accounts) {
    if (!account.liquid || account.category === 'debt') continue
    total += accountValue(data, account, month)
  }
  return total
}

export function runwayMonths(liquid: number, monthlySpend: number): number | null {
  return monthlySpend > 0 ? liquid / monthlySpend : null
}

export function fireNumber(monthlySpend: number): number {
  return (monthlySpend * 12) / 0.04
}
