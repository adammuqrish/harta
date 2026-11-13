import { Link } from 'react-router-dom'
import { useHarta } from '../data/store'
import { CATEGORIES, CATEGORY_LABEL } from '../data/labels'
import {
  accountValue,
  firstMonth,
  latestMonth,
  monthOverMonth,
  networthAt,
  networthSeries,
} from '../lib/networth'
import { formatMonth, lastNMonths } from '../lib/months'
import { formatRM } from '../lib/money'
import NetworthChart from '../components/NetworthChart'
import BackupBanner from '../components/BackupBanner'

export default function Dashboard() {
  const { data } = useHarta()
  const month = latestMonth(data)

  if (month === null) {
    return (
      <div className="card">
        <h1>Belum ada data</h1>
        <p className="muted">Tambah akaun, kemudian isi baki bulan ini.</p>
        <div className="inline">
          <Link to="/accounts">Tambah akaun</Link>
          <Link to="/update">Isi Cepat</Link>
        </div>
      </div>
    )
  }

  const change = monthOverMonth(data, month)
  const first = firstMonth(data) ?? month
  const months = lastNMonths(month, 12).filter((m) => m >= first)
  const shown = data.accounts.filter((a) => a.archivedAt === null || month < a.archivedAt)

  return (
    <div className="stack">
      <BackupBanner />
      <div className="card">
        <h1>Jumlah kekayaan</h1>
        <div className="big amount">{formatRM(networthAt(data, month))}</div>
        <div className="muted">Data {formatMonth(month)}</div>
        {change !== null && (
          <div className={change >= 0 ? 'good' : 'bad'}>
            {change >= 0 ? '+' : ''}
            {formatRM(change)} berbanding bulan lepas
          </div>
        )}
      </div>

      <NetworthChart months={months} values={networthSeries(data, months)} />

      <div className="card">
        <h2>Akaun</h2>
        {CATEGORIES.map((category) => {
          const accounts = shown.filter((a) => a.category === category)
          if (accounts.length === 0) return null
          return (
            <div key={category}>
              <div className="muted" style={{ marginTop: 12 }}>
                {CATEGORY_LABEL[category]}
              </div>
              {accounts.map((account) => (
                <div className="row" key={account.id}>
                  <div>{account.name}</div>
                  <span className="amount">{formatRM(accountValue(data, account, month))}</span>
                </div>
              ))}
            </div>
          )
        })}
      </div>
    </div>
  )
}
