import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useHarta } from '../data/store'
import type { Account, HartaData } from '../data/types'
import { parseAmount } from '../lib/amounts'
import { accountValue } from '../lib/networth'
import { formatMonth, monthOf, prevMonth } from '../lib/months'
import { formatRM } from '../lib/money'

function prefill(data: HartaData, account: Account, month: string): string {
  const exact = data.balances.find((b) => b.accountId === account.id && b.month === month)
  if (exact) return String(exact.amount)
  const previous = prevMonth(month)
  const hasHistory = data.balances.some((b) => b.accountId === account.id && b.month <= previous)
  return hasHistory ? String(accountValue(data, account, previous)) : ''
}

export default function Update() {
  const { data, dispatch } = useHarta()
  const [month, setMonth] = useState(monthOf(new Date()))
  const [edits, setEdits] = useState<Record<string, string>>({})
  const [saved, setSaved] = useState<string | null>(null)

  const active = data.accounts.filter((a) => a.archivedAt === null)

  function changeMonth(next: string) {
    setMonth(next)
    setEdits({})
    setSaved(null)
  }

  function valueOf(account: Account): string {
    const edit = edits[account.id]
    return edit !== undefined ? edit : prefill(data, account, month)
  }

  function save() {
    if (!/^\d{4}-\d{2}$/.test(month)) return
    for (const account of active) {
      const amount = parseAmount(valueOf(account))
      if (amount === null) continue
      dispatch({ type: 'setBalance', accountId: account.id, month, amount })
    }
    setEdits({})
    setSaved(`Disimpan untuk ${formatMonth(month)}.`)
  }

  if (active.length === 0) {
    return (
      <div className="card empty">
        <p className="muted">Tambah akaun dahulu.</p>
        <Link to="/accounts">Pergi ke Akaun</Link>
      </div>
    )
  }

  return (
    <>
      <h1>Isi Cepat</h1>
      <label className="label" style={{ marginBottom: 14 }}>
        Bulan
        <input type="month" value={month} onChange={(e) => changeMonth(e.target.value)} />
      </label>

      <div className="card" style={{ padding: '6px 16px' }}>
        {active.map((account) => (
          <div className="li" key={account.id}>
            <span className={`dot ${account.category}`} />
            <span className="name">{account.name}</span>
            <span className="muted" style={{ fontSize: '0.72rem', minWidth: 62 }}>
              {accountValue(data, account, prevMonth(month)) > 0
                ? formatRM(accountValue(data, account, prevMonth(month)))
                : ''}
            </span>
            <input
              type="number"
              min="0"
              inputMode="decimal"
              value={valueOf(account)}
              onChange={(e) => setEdits({ ...edits, [account.id]: e.target.value })}
              placeholder="0.00"
            />
          </div>
        ))}
      </div>

      <div className="inline">
        <button className="btn-primary" onClick={save} disabled={!month}>
          Simpan
        </button>
        {saved && <span className="muted">{saved}</span>}
      </div>

      <p className="muted" style={{ marginTop: 12 }}>
        Nombor kecil di kiri ialah baki bulan lepas. Medan kosong bermaksud baki itu dikekalkan.
      </p>
    </>
  )
}
