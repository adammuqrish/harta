import { useEffect, useState } from 'react'
import { Badge, Flex, Link as RadixLink, Text } from '@radix-ui/themes'
import { RefreshCw } from 'lucide-react'
import { KIND_LABEL, PLATFORMS, PRODUCTS } from '../data/products'
import { API_BASE, useHarta } from '../data/store'
import { accountValue, latestMonth } from '../lib/networth'
import { formatRM } from '../lib/money'
import { Card, PageTitle, Button } from '../components/ui'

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
  const [activePlatform, setActivePlatform] = useState(PLATFORMS[0])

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
      <PageTitle title="Produk" note="Senarai produk pelaburan dan harga terkini." />
      <div className="mb-2 flex justify-end">
        <Button tone="secondary" onClick={refresh} disabled={refreshing}>
          <RefreshCw size={16} /> {refreshing ? 'Mengambil...' : 'Ambil harga'}
        </Button>
      </div>

      <Text as="p" size="2" color="gray">
        Apa yang setiap platform awak jual, setakat 13 November 2026. Senarai berubah; app mereka
        ialah sumber terakhir.
      </Text>

      <div className="mb-3 flex flex-wrap gap-2">
        {PLATFORMS.map((platform) => (
          <button
            key={platform}
            type="button"
            aria-pressed={platform === activePlatform}
            onClick={() => setActivePlatform(platform)}
            className={`min-h-11 rounded-[var(--radius-btn)] border px-3 text-xs ${
              platform === activePlatform
                ? 'border-[var(--accent)] bg-[var(--accent)]/10 text-[var(--accent)]'
                : 'border-[var(--line)] text-[var(--muted)] hover:bg-[var(--panel-raised)]'
            }`}
          >
            {platform}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
        {PRODUCTS.filter((product) => product.platform === activePlatform).map((product) => {
            const account = product.accountId
              ? data.accounts.find((a) => a.id === product.accountId)
              : undefined
            const price = product.fundCode ? prices.find((p) => p.code === product.fundCode) : undefined
            const stale = price !== undefined && daysSince(price.date) > 4

            return (
              <Card key={product.id}>
                <Flex justify="between" align="baseline" gap="2">
                  <Text size="3" weight="bold">
                    {product.name}
                  </Text>
                  <Badge color="gray" variant="soft">
                    {KIND_LABEL[product.kind]}
                  </Badge>
                </Flex>
                <Text as="p" size="2" color="gray" m="0">
                  {product.manager}
                </Text>
                <Text as="p" size="2" color="gray" m="0">
                  Risiko {product.risk} · {product.shariah ? 'Patuh syariah' : 'Konvensional'}
                  {product.min !== null ? ` · dari RM${product.min}` : ''}
                </Text>
                {account !== undefined && month !== null && (
                  <Text as="p" size="2" color="jade" m="0">
                    Awak pegang: {formatRM(accountValue(data, account, month))}
                  </Text>
                )}

                {price !== undefined && (
                  <Text as="p" size="2" color={stale ? 'red' : undefined} m="0" className="amt">
                    {price.yieldPct !== null
                      ? `Hasil ${price.yieldPct.toFixed(2)}% setahun`
                      : `NAV ${price.nav.toFixed(4)}`}
                    {price.changePct !== null ? ` · ${price.changePct.toFixed(4)}% sehari` : ''}
                    <Text size="1" color="gray">
                      {' '}
                      · harga {price.date}
                    </Text>
                    {stale ? ' · dah lama, mungkin laman sumber berubah' : ''}
                  </Text>
                )}

                <Text as="p" size="2" color="gray">
                  {product.note}
                </Text>
                <RadixLink href={product.source} target="_blank" rel="noreferrer" size="2">
                  Sumber rasmi
                </RadixLink>
              </Card>
            )
          })}
      </div>
    </>
  )
}


