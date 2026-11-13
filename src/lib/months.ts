import dayjs from 'dayjs'
import 'dayjs/locale/ms'

dayjs.locale('ms')

function monthStart(month: string): dayjs.Dayjs {
  return dayjs(`${month}-01`)
}

export function monthOf(d: Date): string {
  return dayjs(d).format('YYYY-MM')
}

export function dateOf(d: Date): string {
  return dayjs(d).format('YYYY-MM-DD')
}

export function prevMonth(month: string): string {
  return monthStart(month).subtract(1, 'month').format('YYYY-MM')
}

export function addMonths(month: string, count: number): string {
  return monthStart(month).add(count, 'month').format('YYYY-MM')
}

export function lastNMonths(end: string, n: number): string[] {
  return Array.from({ length: n }, (_, i) =>
    monthStart(end)
      .subtract(n - 1 - i, 'month')
      .format('YYYY-MM'),
  )
}

export function monthRange(start: string, end: string): string[] {
  const months: string[] = []
  let cursor = start
  while (cursor <= end) {
    months.push(cursor)
    cursor = addMonths(cursor, 1)
  }
  return months
}

export function formatMonth(month: string): string {
  return monthStart(month).format('MMMM YYYY')
}
