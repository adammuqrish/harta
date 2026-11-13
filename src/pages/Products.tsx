import { useEffect, useState } from 'react'
import { KIND_LABEL, PLATFORMS, PRODUCTS } from '../data/products'
import { API_BASE, useHarta } from '../data/store'
import { accountValue, latestMonth } from '../lib/networth'
import { formatRM } from '../lib/money'

interface FundPrice {
  code: string
  name: string
  nav: number
  date: string
  changePct: number | null
  yieldPct: number | null
  fetchedAt: string
}

function daysSince(date: string): number {
  return Math.floor((Date.now() - new Date(`${date}T00:00:00`).getTime()) / 86_400_000)
}

export default function Products() {
  const { data } = useHarta()
  const month = latestMonth(data)
  const [prices, setPrices] = useState<FundPrice[]>([])
  const [refreshing, setRefreshing] = useState(false)

  async function loadPrices() {
    try {
      const response = await fetch(`${API_BASE}/api/funds`)
      if (response.ok) setPrices((await response.json()) as FundPrice[])
    } catch {
      // prices are a bonus; the catalogue still works without them
    }
  }

  useEffect(() => {
    void loadPrices()
  }, [])

  async function refresh() {
    setRefreshing(true)
    try {
      const response = await fetch(`${API_BASE}/api/funds/refresh`, { method: 'POST' })
      if (response.ok) {
        const body = (await response.json()) as { prices: FundPrice[] }
        setPrices(body.prices)
      }
    } catch {
      // ignore, the date on screen already says how fresh it is
    } finally {
      setRefreshing(false)
    }
  }

  return (
    <>
      <div className="inline" style={{ justifyContent: 'space-between' }}>
        <h1 style={{ margin: 0 }}>Produk</h1>
        <button className="btn-ghost" onClick={refresh} disabled={refreshing}>
          {refreshing ? 'Mengambil...' : 'Ambil harga'}
        </button>
      </div>

      <p className="muted">
        Apa yang setiap platform awak jual, setakat 13 November 2026. Senarai berubah; app mereka
        ialah sumber terakhir.
      </p>

      {PLATFORMS.map((platform) => (
        <div key={platform}>
          <div className="section-title">{platform}</div>
          {PRODUCTS.filter((product) => product.platform === platform).map((product) => {
            const account = product.accountId
              ? data.accounts.find((a) => a.id === product.accountId)
              : undefined
            const price = product.fundCode
              ? prices.find((p) => p.code === product.fundCode)
              : undefined
            const stale = price !== undefined && daysSince(price.date) > 4

            return (
              <div className="card" key={product.id}>
                <div className="inline" style={{ justifyContent: 'space-between' }}>
                  <strong>{product.name}</strong>
                  <span className="micro">{KIND_LABEL[product.kind]}</span>
                </div>
                <div className="muted">{product.manager}</div>
                <div className="muted">
                  Risiko {product.risk} · {product.shariah ? 'Patuh syariah' : 'Konvensional'}
                  {product.min !== null ? ` · dari RM${product.min}` : ''}
                </div>
                {account !== undefined && month !== null && (
                  <div className="good">Awak pegang: {formatRM(accountValue(data, account, month))}</div>
                )}

                {price !== undefined && (
                  <div className={stale ? 'bad' : 'amt'}>
                    {price.yieldPct !== null
                      ? `Hasil ${price.yieldPct.toFixed(2)}% setahun`
                      : `NAV ${price.nav.toFixed(4)}`}
                    {price.changePct !== null ? ` · ${price.changePct.toFixed(4)}% sehari` : ''}
                    <span className="muted"> · harga {price.date}</span>
                    {stale ? ' · dah lama, mungkin laman sumber berubah' : ''}
                  </div>
                )}

                <p className="muted" style={{ marginBottom: 6 }}>
                  {product.note}
                </p>
                <a href={product.source} target="_blank" rel="noreferrer">
                  Sumber rasmi
                </a>
              </div>
            )
          })}
        </div>
      ))}
    </>
  )
}
