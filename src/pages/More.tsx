import { Card, Flex, Heading, Link as RadixLink, Text } from '@radix-ui/themes'
import { Link } from 'react-router-dom'

const LINKS = [
  { to: '/bucket', label: 'Bucket', note: 'Perbelanjaan, simpanan, pelaburan dan pot' },
  { to: '/bajet', label: 'Bajet & bil', note: 'Had belanja, bil bulanan, pelepasan cukai' },
  { to: '/rancang', label: 'Zakat & matlamat', note: 'Nisab emas, duit tahan berapa lama, sasaran' },
  { to: '/accounts', label: 'Urus akaun', note: 'Tambah, ubah atau arkib akaun' },
  { to: '/produk', label: 'Produk pelaburan', note: 'Apa yang setiap platform jual' },
  { to: '/settings', label: 'Tetapan', note: 'Harga emas, salinan data' },
]

export default function More() {
  return (
    <>
      <Heading as="h1" size="7" mb="2" className="page-title">
        Lagi
      </Heading>
      <div className="rule" aria-hidden="true" style={{ marginBottom: 16 }} />

      {LINKS.map((link) => (
        <Card key={link.to} size="2" mb="3">
          <RadixLink asChild size="4" weight="medium">
            <Link to={link.to}>{link.label}</Link>
          </RadixLink>
          <Text as="p" size="2" color="gray" m="0">
            {link.note}
          </Text>
        </Card>
      ))}

      <Flex justify="center" mt="4">
        <Text size="1" color="gray">
          Harta ialah alat rekod peribadi, bukan nasihat kewangan
        </Text>
      </Flex>
    </>
  )
}
