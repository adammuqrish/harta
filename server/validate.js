const CATEGORIES = ['retirement', 'fund', 'cash', 'debt']
const MONTH = /^\d{4}-\d{2}$/

// The API is the trust boundary for the database, so it checks the payload itself
// instead of trusting the browser. Returns an error message, or null when valid.
export function validatePayload(value) {
  if (typeof value !== 'object' || value === null) return 'Data mesti objek.'
  if (value.version !== 1) return 'Versi data tak dikenali.'
  if (!Array.isArray(value.accounts)) return 'Senarai akaun diperlukan.'
  if (!Array.isArray(value.balances)) return 'Senarai baki diperlukan.'

  const ids = new Set()
  for (const account of value.accounts) {
    if (typeof account !== 'object' || account === null) return 'Akaun mesti objek.'
    if (typeof account.id !== 'string' || account.id === '') return 'Akaun perlu id.'
    if (typeof account.name !== 'string' || account.name.trim() === '') return 'Akaun perlu nama.'
    if (!CATEGORIES.includes(account.category)) return 'Kategori akaun tak sah.'
    if (typeof account.liquid !== 'boolean') return 'Tanda boleh cair mesti boolean.'
    if (typeof account.zakat !== 'boolean') return 'Tanda zakat mesti boolean.'
    if (account.archivedAt !== null && !MONTH.test(account.archivedAt ?? '')) {
      return 'Bulan arkib tak sah.'
    }
    if (ids.has(account.id)) return 'Id akaun berulang.'
    ids.add(account.id)
  }

  const seen = new Set()
  for (const balance of value.balances) {
    if (typeof balance !== 'object' || balance === null) return 'Baki mesti objek.'
    if (!ids.has(balance.accountId)) return 'Baki merujuk akaun yang tiada.'
    if (typeof balance.month !== 'string' || !MONTH.test(balance.month)) {
      return 'Bulan baki tak sah.'
    }
    if (!Number.isFinite(balance.amount)) return 'Jumlah baki mesti nombor.'
    const key = `${balance.accountId}:${balance.month}`
    if (seen.has(key)) return 'Baki berganda untuk akaun dan bulan yang sama.'
    seen.add(key)
  }

  return null
}
