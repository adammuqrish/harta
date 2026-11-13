import dayjs from 'dayjs'

// A pay cycle runs from the salary day of one month to the day before it next month.
// payDay 1 means the plain calendar month.
export function cycleRange(month: string, payDay: number): { start: string; end: string } {
  const day = Math.min(Math.max(payDay, 1), 31)
  const first = dayjs(`${month}-01`)
  const start = first.date(Math.min(day, first.daysInMonth()))
  if (day === 1) {
    return { start: start.format('YYYY-MM-DD'), end: start.endOf('month').format('YYYY-MM-DD') }
  }
  const next = first.add(1, 'month')
  const nextStart = next.date(Math.min(day, next.daysInMonth()))
  return {
    start: start.format('YYYY-MM-DD'),
    end: nextStart.subtract(1, 'day').format('YYYY-MM-DD'),
  }
}

// Which cycle does a date fall into, labelled by the month the salary lands.
export function cycleOf(date: string, payDay: number): string {
  const point = dayjs(date)
  const day = Math.min(Math.max(payDay, 1), 31)
  const first = dayjs(`${point.format('YYYY-MM')}-01`)
  const startThis = first.date(Math.min(day, point.daysInMonth()))
  return point.isBefore(startThis, 'day') ? point.subtract(1, 'month').format('YYYY-MM') : point.format('YYYY-MM')
}
