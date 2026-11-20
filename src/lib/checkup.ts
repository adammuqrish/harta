import type { HartaData } from '../data/types'
import { accountValue } from './networth'
import { liquidTotal, runwayMonths } from './runway'
import { formatRM } from './money'

export type CheckLevel = 'ok' | 'info' | 'warning'

export interface Finding {
  id: string
  level: CheckLevel
  title: string
  detail: string
}

// Plain observations a person can verify themselves. Not advice, and no product names.
export function checkup(data: HartaData, month: string, monthlySpend: number): Finding[] {
  const active = data.accounts.filter((a) => a.archivedAt === null || month < a.archivedAt)
  if (active.length === 0) {
    return [{ id: 'empty', level: 'info', title: 'Belum ada data', detail: 'Tambah akaun dahulu.' }]
  }

  const findings: Finding[] = []
  const assets = active.filter((a) => a.category !== 'debt')
  const assetTotal = assets.reduce((sum, a) => sum + accountValue(data, a, month), 0)
  const debt = active
    .filter((a) => a.category === 'debt')
    .reduce((sum, a) => sum + accountValue(data, a, month), 0)
  const liquid = liquidTotal(data, month)

  if (assetTotal > 0 && assets.length > 1) {
    const biggest = assets.reduce((top, a) =>
      accountValue(data, a, month) > accountValue(data, top, month) ? a : top,
    )
    const share = accountValue(data, biggest, month) / assetTotal
    if (share > 0.5) {
      findings.push({
        id: 'concentration',
        level: 'warning',
        title: 'Tumpuan tinggi',
        detail: `${Math.round(share * 100)}% aset awak dalam ${biggest.name}. Kalau produk itu bermasalah, sebahagian besar kekayaan ikut terjejas.`,
      })
    }
  }

  if (monthlySpend > 0) {
    const months = runwayMonths(liquid, monthlySpend)
    if (months !== null && months < 6) {
      findings.push({
        id: 'runway',
        level: 'warning',
        title: 'Duit tahan kurang 6 bulan',
        detail: `Duit boleh cair awak tahan ${months.toFixed(1)} bulan pada belanja sekarang.`,
      })
    }
  }

  if (debt > 0 && liquid > 0 && debt > liquid) {
    findings.push({
      id: 'debt',
      level: 'warning',
      title: 'Hutang lebih besar daripada duit boleh cair',
      detail: `Hutang ${formatRM(debt)} berbanding duit boleh cair ${formatRM(liquid)}.`,
    })
  }

  const kinds = new Set(
    assets.filter((a) => accountValue(data, a, month) > 0).map((a) => a.category),
  )
  if (kinds.size < 3) {
    findings.push({
      id: 'variety',
      level: 'info',
      title: 'Jenis aset sedikit',
      detail: `Aset awak duduk dalam ${kinds.size} jenis. Harta tak cadang apa-apa; ini cuma kiraan.`,
    })
  }

  if (!findings.some((f) => f.level === 'warning')) {
    findings.push({
      id: 'healthy',
      level: 'ok',
      title: 'Asas nampak kukuh',
      detail: 'Tiada tumpuan besar, duit tahan lebih 6 bulan, dan hutang tak melebihi duit boleh cair.',
    })
  }

  return findings
}
