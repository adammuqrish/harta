import type { HartaData } from '../data/types'
import { EMPTY_DATA } from '../data/types'
import { looksLikeData } from '../data/validate'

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
  if ((parsed as Record<string, unknown>).version !== 1) {
    throw new Error('Fail ini versi yang tidak disokong.')
  }
  if (!looksLikeData(parsed)) throw new Error(NOT_BACKUP)
  // an older backup may lack settings or the newer lists; fill them so nothing turns undefined
  const data = parsed as Partial<HartaData>
  return {
    ...EMPTY_DATA,
    ...data,
    settings: { ...EMPTY_DATA.settings, ...data.settings },
    // note and relief are optional in the schema, but the Dashboard reads note as a string
    transactions: (data.transactions ?? []).map((t) => ({ ...t, note: t.note ?? '', relief: t.relief ?? null })),
  }
}

export function shouldWarnBackup(lastExportAt: string | null, now: Date): boolean {
  if (lastExportAt === null) return true
  const days = (now.getTime() - new Date(lastExportAt).getTime()) / 86_400_000
  return days > 30
}

export function downloadJson(data: HartaData): void {
  saveBlob(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }), toFileName(new Date()))
}

export function downloadText(text: string, fileName: string): void {
  saveBlob(new Blob([text], { type: 'text/csv;charset=utf-8' }), fileName)
}

function saveBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  link.click()
  // revoking in the same tick can cancel the download in some browsers
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
