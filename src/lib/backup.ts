import type { HartaData } from '../data/types'

const NOT_BACKUP = 'Fail ini bukan fail sandaran Harta.'

export function toFileName(d: Date): string {
  const year = d.getFullYear()
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `harta-${year}-${month}-${day}.json`
}

export function parseImport(text: string): HartaData {
  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  } catch {
    throw new Error(NOT_BACKUP)
  }
  if (typeof parsed !== 'object' || parsed === null) throw new Error(NOT_BACKUP)
  const value = parsed as Record<string, unknown>
  if (value.version !== 1) throw new Error('Fail ini versi yang tidak disokong.')
  if (
    !Array.isArray(value.accounts) ||
    !Array.isArray(value.balances) ||
    !Array.isArray(value.goals) ||
    typeof value.settings !== 'object' ||
    value.settings === null
  ) {
    throw new Error(NOT_BACKUP)
  }
  return parsed as HartaData
}

export function shouldWarnBackup(lastExportAt: string | null, now: Date): boolean {
  if (lastExportAt === null) return true
  const days = (now.getTime() - new Date(lastExportAt).getTime()) / 86_400_000
  return days > 30
}

export function downloadJson(data: HartaData): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = toFileName(new Date())
  link.click()
  URL.revokeObjectURL(url)
}
