import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useHarta } from '../data/store'
import type { Account, HartaData } from '../data/types'
import { parseAmount } from '../lib/amounts'
import { accountValue } from '../lib/networth'
import { formatMonth, monthOf, prevMonth } from '../lib/months'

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
      <div className="card">
        <p className="muted">Tambah akaun dahulu.</p>
        <Link to="/accounts">Pergi ke Akaun</Link>
      </div>
    )
  }

  return (
    <div className="stack">
      <div className="card">
        <h2>Isi Cepat</h2>
        <label className="label">
          Bulan
          <input type="month" value={month} onChange={(e) => changeMonth(e.target.value)} />
        </label>
        <p className="muted">
          Baki bulan lepas dah terisi. Tukar yang berubah sahaja. Medan kosong bermaksud baki
          bulan lepas dikekalkan.
        </p>
      </div>

      <div className="card">
        {active.map((account) => (
          <div className="row" key={account.id}>
            <div>{account.name}</div>
            <input
              type="number"
              min="0"
              inputMode="decimal"
              value={valueOf(account)}
              onChange={(e) => setEdits({ ...edits, [account.id]: e.target.value })}
              placeholder="baki bulan lepas"
            />
          </div>
        ))}
        <div className="inline" style={{ marginTop: 16 }}>
          <button className="btn-primary" onClick={save} disabled={!month}>
            Simpan
          </button>
          {saved && <span className="muted">{saved}</span>}
        </div>
      </div>
    </div>
  )
}
