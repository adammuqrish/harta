import { Link } from 'react-router-dom'
import { useHarta } from '../data/store'
import { CATEGORIES, CATEGORY_LABEL } from '../data/labels'
import {
  accountValue,
  categoryTotals,
  firstMonth,
  latestMonth,
  monthOverMonth,
  networthAt,
  networthSeries,
} from '../lib/networth'
import { formatMonth, lastNMonths } from '../lib/months'
import { formatRM } from '../lib/money'
import { haulStatus, nisab, zakatBase, zakatDue } from '../lib/zakat'
import NetworthChart from '../components/NetworthChart'
import BackupBanner from '../components/BackupBanner'

export default function Dashboard() {
  const { data } = useHarta()
  const month = latestMonth(data)

  if (month === null) {
    return (
      <div className="card empty">
        <h1>Belum ada data</h1>
        <p className="muted">Tambah akaun, kemudian isi baki bulan ini.</p>
        <div className="inline" style={{ justifyContent: 'center' }}>
          <Link to="/accounts">Tambah akaun</Link>
          <Link to="/update">Isi Cepat</Link>
        </div>
      </div>
    )
  }

  const change = monthOverMonth(data, month)
  const totals = categoryTotals(data, month)
  const first = firstMonth(data) ?? month
  const months = lastNMonths(month, 12).filter((m) => m >= first)
  const shown = data.accounts.filter((a) => a.archivedAt === null || month < a.archivedAt)

  const gold = data.settings.goldPerGram
  const haul =
    gold !== null && data.settings.haulStart !== null
      ? haulStatus(data, data.settings.haulStart, nisab(gold), new Date())
      : null

  return (
    <>
      <BackupBanner />

      <div className="hero">
        <div className="micro">Jumlah kekayaan</div>
        <div className="num">{formatRM(networthAt(data, month))}</div>
        <div className="inline" style={{ marginTop: 8, gap: 10 }}>
          <span className="muted">Data {formatMonth(month)}</span>
          {change !== null && (
            <span className={`pill ${change >= 0 ? 'up' : 'down'}`} style={{ marginTop: 0 }}>
              {change >= 0 ? '▲' : '▼'} {formatRM(change)} bulan ini
            </span>
          )}
        </div>
        <NetworthChart months={months} values={networthSeries(data, months)} />
        {months.length < 2 && (
          <p className="muted" style={{ margin: '10px 0 0' }}>
            Graf akan muncul selepas dua bulan data.
          </p>
        )}
      </div>

      {haul !== null && haul.eligible && gold !== null && (
        <div className="banner">
          Haul zakat dah cukup setahun. Anggaran zakat:{' '}
          <strong>{formatRM(zakatDue(zakatBase(data, month), nisab(gold)))}</strong>.{' '}
          <Link to="/rancang">Lihat kiraan</Link>.
        </div>
      )}

      <div className="tiles">
        {CATEGORIES.map((category) => (
          <Link className="tile" to="/accounts" key={category}>
            <span>{CATEGORY_LABEL[category]}</span>
            <b>{formatRM(totals[category])}</b>
          </Link>
        ))}
      </div>
      {CATEGORIES.map((category) => {
        const accounts = shown.filter((a) => a.category === category)
        if (accounts.length === 0) return null
        return (
          <div key={category}>
            <div className="section-title">{CATEGORY_LABEL[category]}</div>
            {accounts.map((account) => (
              <div className="li" key={account.id}>
                <span className={`dot ${account.category}`} />
                <span className="name">{account.name}</span>
                <span className="amt">{formatRM(accountValue(data, account, month))}</span>
              </div>
            ))}
          </div>
        )
      })}
    </>
  )
}
