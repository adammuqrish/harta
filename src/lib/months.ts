const MONTH_NAMES = [
  'Januari',
  'Februari',
  'Mac',
  'April',
  'Mei',
  'Jun',
  'Julai',
  'Ogos',
  'September',
  'Oktober',
  'November',
  'Disember',
]

export function monthOf(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

export function dateOf(d: Date): string {
  return `${monthOf(d)}-${String(d.getDate()).padStart(2, '0')}`
}

export function prevMonth(month: string): string {
  const [year, m] = month.split('-').map(Number)
  return m === 1 ? `${year - 1}-12` : `${year}-${String(m - 1).padStart(2, '0')}`
}

export function lastNMonths(end: string, n: number): string[] {
  const months = [end]
  while (months.length < n) months.unshift(prevMonth(months[0]))
  return months
}

export function formatMonth(month: string): string {
  const [year, m] = month.split('-').map(Number)
  return `${MONTH_NAMES[m - 1]} ${year}`
}

export function addMonths(month: string, count: number): string {
  const [year, m] = month.split('-').map(Number)
  const total = year * 12 + (m - 1) + count
  const targetYear = Math.floor(total / 12)
  const targetMonth = ((total % 12) + 12) % 12
  return `${targetYear}-${String(targetMonth + 1).padStart(2, '0')}`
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
