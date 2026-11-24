import { Link } from 'react-router-dom'
import { PageTitle, Card } from '../components/ui'

const LINKS = [
  { to: '/bucket', label: 'Bucket', note: 'Perbelanjaan, simpanan, pelaburan dan pot' },
  { to: '/bajet', label: 'Bajet & bil', note: 'Had belanja, bil bulanan, pelepasan cukai' },
  { to: '/rancang', label: 'Zakat & matlamat', note: 'Nisab emas, duit tahan, sasaran' },
  { to: '/accounts', label: 'Urus akaun', note: 'Tambah, ubah atau arkib akaun' },
  { to: '/produk', label: 'Produk pelaburan', note: 'Apa yang setiap platform jual' },
  { to: '/settings', label: 'Tetapan', note: 'Harga emas, salinan data' },
]

export default function More() {
  return (
    <>
      <PageTitle title="Lagi" note="Alat dan tetapan lain." />
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {LINKS.map((link) => (
          <Card key={link.to}>
            <Link to={link.to} className="font-semibold text-[var(--accent)] hover:underline">
              {link.label}
            </Link>
            <p className="mt-1 text-sm text-[var(--muted)]">{link.note}</p>
          </Card>
        ))}
      </div>
      <p className="mt-4 text-center text-xs text-[var(--muted)]">
        Harta ialah alat rekod peribadi, bukan nasihat kewangan
      </p>
    </>
  )
}


