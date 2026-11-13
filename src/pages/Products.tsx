import { KIND_LABEL, PLATFORMS, PRODUCTS } from '../data/products'
import { useHarta } from '../data/store'
import { accountValue, latestMonth } from '../lib/networth'
import { formatRM } from '../lib/money'

export default function Products() {
  const { data } = useHarta()
  const month = latestMonth(data)

  return (
    <>
      <h1>Produk</h1>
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
