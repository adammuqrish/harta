import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { RefreshCw } from 'lucide-react'
import { KIND_LABEL, PLATFORMS, PRODUCTS } from '../data/products'
import { API_BASE, useHarta } from '../data/store'
import { accountValue, latestMonth } from '../lib/networth'
import { formatRM } from '../lib/money'
import { Alert, Card, PageTitle, Button, Tabs } from '../components/ui'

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
  const [priceLoading, setPriceLoading] = useState(true)
  const [priceError, setPriceError] = useState(false)
  const [searchParams, setSearchParams] = useSearchParams()
  const askedPlatform = searchParams.get('platform')
  const activePlatform = askedPlatform !== null && PLATFORMS.includes(askedPlatform) ? askedPlatform : PLATFORMS[0]

  function setPlatform(next: string) {
    setSearchParams((current) => {
      const params = new URLSearchParams(current)
      if (next === PLATFORMS[0]) params.delete('platform')
      else params.set('platform', next)
      return params
    })
  }

  async function loadPrices() {
    try {
      const response = await fetch(`${API_BASE}/api/funds`)
      if (!response.ok) throw new Error('read failed')
      setPrices((await response.json()) as FundPrice[])
      setPriceError(false)
    } catch {
      setPriceError(true)
    } finally {
      setPriceLoading(false)
    }
  }

  useEffect(() => {
    void loadPrices()
  }, [])

  async function refresh() {
    setRefreshing(true)
    setPriceError(false)
    try {
      const response = await fetch(`${API_BASE}/api/funds/refresh`, { method: 'POST' })
      if (!response.ok) throw new Error('refresh failed')
      const body = (await response.json()) as { prices: FundPrice[] }
      setPrices(body.prices)
    } catch {
      setPriceError(true)
    } finally {
      setRefreshing(false)
    }
  }

  return (
    <>
      <PageTitle title="Produk" />
      <div className="mb-2 flex justify-end">
        <Button tone="secondary" onClick={refresh} disabled={refreshing || priceLoading}>
          <RefreshCw size={16} /> {refreshing ? 'Mengambil...' : 'Ambil harga'}
        </Button>
      </div>

      {priceLoading || refreshing ? (
        <p role="status" className="text-sm text-[var(--muted)]">Memuatkan harga...</p>
      ) : priceError ? (
        <Alert tone="danger" role="alert">Harga tak dapat dimuat. Tekan Ambil harga untuk cuba lagi.</Alert>
      ) : prices.length === 0 ? (
        <p className="text-sm text-[var(--muted)]">Belum ada harga. Tekan Ambil harga.</p>
      ) : null}

      <p className="text-sm text-[var(--muted)]">
        Apa yang setiap platform awak jual, setakat 13 November 2026. Senarai berubah; app mereka
        ialah sumber terakhir.
      </p>

      <Tabs
        aria-label="Platform produk"
        prefix="products-platform"
        panelId="products-grid"
        items={PLATFORMS.map((platform) => ({ value: platform, label: platform }))}
        value={activePlatform}
        onValueChange={setPlatform}
        buttonClassName="ui-button"
      />

      <div id="products-grid" role="tabpanel" aria-labelledby={`products-platform-tab-${PLATFORMS.indexOf(activePlatform)}`} className="mt-3 grid grid-cols-1 items-start gap-3 md:grid-cols-2 lg:grid-cols-3">
        {PRODUCTS.filter((product) => product.platform === activePlatform).map((product) => {
            const account = product.accountId
              ? data.accounts.find((a) => a.id === product.accountId)
              : undefined
            const price = product.fundCode ? prices.find((p) => p.code === product.fundCode) : undefined
            const stale = price !== undefined && daysSince(price.date) > 4

            return (
              <Card key={product.id} className="min-w-0 break-words">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="min-w-0 break-words text-base font-bold">
                    {product.name}
                  </span>
                  <span className="min-w-0 break-words text-xs text-[var(--muted)]">
                    {KIND_LABEL[product.kind]}
                  </span>
                </div>
                <p className="m-0 text-sm text-[var(--muted)]">
                  {product.manager}
                </p>
                <div className="flex flex-wrap gap-x-3 gap-y-1 text-sm text-[var(--muted)]">
                  <span>Risiko {product.risk}</span>
                  <span>{product.shariah ? 'Patuh syariah' : 'Konvensional'}</span>
                  {product.min !== null && <span>dari RM{product.min}</span>}
                </div>
                {account !== undefined && month !== null && (
                  <p className="m-0 text-sm text-[var(--accent)]">
                    Awak pegang: {formatRM(accountValue(data, account, month))}
                  </p>
                )}

                {price !== undefined && (
                  <div className={`amt flex flex-wrap gap-x-3 gap-y-1 text-sm ${stale ? 'text-[var(--danger)]' : 'text-[var(--text)]'}`}>
                    <span>
                      {price.yieldPct !== null
                        ? `Hasil ${price.yieldPct.toFixed(2)}% setahun`
                        : `NAV ${price.nav.toFixed(4)}`}
                    </span>
                    {price.changePct !== null && <span>{price.changePct.toFixed(4)}% sehari</span>}
                    <span className="text-xs text-[var(--muted)]">harga {price.date}</span>
                    {stale && <span className="text-xs">dah lama, mungkin laman sumber berubah</span>}
                  </div>
                )}

                <p className="m-0 break-words text-sm text-[var(--muted)]">
                  {product.note}
                </p>
                <a href={product.source} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center text-sm text-[var(--accent)] hover:underline">
                  Sumber rasmi
                </a>
              </Card>
            )
          })}
      </div>
    </>
  )
}
