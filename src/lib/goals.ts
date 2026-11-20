import { addMonths } from './months'

export function monthlyGrowth(values: number[]): number | null {
  if (values.length < 2) return null
  const recent = values.slice(-6)
  let total = 0
  for (let i = 1; i < recent.length; i += 1) total += recent[i] - recent[i - 1]
  return total / (recent.length - 1)
}

export function monthsToTarget(current: number, target: number, growth: number): number | null {
  if (current >= target) return 0
  if (growth <= 0) return null
  return Math.ceil((target - current) / growth)
}

export function goalProgress(current: number, target: number): number {
  if (target <= 0) return 0
  return Math.max(0, Math.min(1, current / target))
}

export function projectedMonth(from: string, months: number): string {
  return addMonths(from, months)
}
