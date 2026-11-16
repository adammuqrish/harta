import { Callout, Card, Flex, Heading, Link as RadixLink, Text } from '@radix-ui/themes'
import { Link } from 'react-router-dom'
import { useHarta } from '../data/store'
import { CATEGORIES, CATEGORY_LABEL } from '../data/labels'
import {
  accountValue,
  firstMonth,
  lastUpdated,
  monthOverMonth,
  networthAt,
  networthSeries,
} from '../lib/networth'
import { formatMonth, lastNMonths } from '../lib/months'
import { formatRM } from '../lib/money'
import { haulStatus, nisab, zakatBase, zakatDue } from '../lib/zakat'
import NetworthChart from '../components/NetworthChart'
import BackupBanner from '../components/BackupBanner'
import Dot from '../components/Dot'

export default function Dashboard() {
  const { data } = useHarta()
  const month = lastUpdated(data)

  if (month === null) {
    return (
      <Callout.Root size="3">
        <Callout.Text>
          Belum ada baki. <Link to="/update">Taip baki pertama anda</Link>.
        </Callout.Text>
      </Callout.Root>
    )
  }

  const change = monthOverMonth(data, month)
  const first = firstMonth(data) ?? month
  const months = lastNMonths(month, 12).filter((m) => m >= first)
  const shown = data.accounts.filter((a) => a.archivedAt === null || month < a.archivedAt)

  const gold = data.settings.goldPerGram
  const debt = data.accounts
    .filter((a) => a.category === 'debt' && (a.archivedAt === null || month < a.archivedAt))
    .reduce((sum, a) => sum + accountValue(data, a, month), 0)
  const haul =
    gold !== null && data.settings.haulStart !== null
      ? haulStatus(data, data.settings.haulStart, nisab(gold), new Date())
      : null

  return (
    <>
      <BackupBanner />

      {haul !== null && haul.eligible && gold !== null && (
        <Callout.Root color="jade" size="2" mb="3">
          <Callout.Text>
            Haul zakat dah cukup setahun. Anggaran zakat:{' '}
            <strong>{formatRM(zakatDue(zakatBase(data, month), nisab(gold)))}</strong>.{' '}
            <Link to="/rancang">Lihat kiraan</Link>.
          </Callout.Text>
        </Callout.Root>
      )}

      <Heading as="h1" size="7" mb="1">
        Wang saya sekarang
      </Heading>
      <Text as="p" size="2" color="gray" mb="3">
        Ikut baki yang awak taip setiap bulan. Belanja tidak mengubahnya.
      </Text>

      <Card size="4" className="hero">
        <Text
          size="1"
          color="gray"
          weight="medium"
          style={{ letterSpacing: '0.14em', textTransform: 'uppercase' }}
        >
          Jumlah
        </Text>
        <Heading size="9" className="num" mt="1">
          {formatRM(networthAt(data, month))}
        </Heading>
        <Flex gap="3" align="center" mt="2" wrap="wrap">
          <Text size="2" color="gray">
            Dikemas kini {formatMonth(month)}
          </Text>
          {change !== null && (
            <Text size="2" color={change >= 0 ? 'jade' : 'red'}>
              {change >= 0 ? '▲' : '▼'} {formatRM(change)} dari bulan lepas
            </Text>
          )}
        </Flex>
        <NetworthChart months={months} values={networthSeries(data, months)} />
        {debt > 0 && (
          <Text as="p" size="2" color="gray" mb="0" mt="2">
            Jumlah ini sudah tolak hutang {formatRM(debt)}.
          </Text>
        )}
      </Card>

      <Link to="/update" style={{ textDecoration: 'none' }}>
        <Flex
          mt="3"
          mb="4"
          align="center"
          justify="center"
          style={{
            minHeight: 56,
            borderRadius: 'var(--radius-4)',
            background: 'var(--jade-9)',
            color: '#08130d',
            fontWeight: 600,
            fontSize: '1.05rem',
          }}
        >
          Kemas kini baki
        </Flex>
      </Link>

      <div className="category-grid">
        {CATEGORIES.map((category) => {
          const accounts = shown.filter((a) => a.category === category)
          if (accounts.length === 0) return null
          return (
            <div key={category}>
              <Text
                as="p"
                size="1"
                color="gray"
                weight="medium"
                mt="4"
                mb="1"
                className="section-label"
                style={{ textTransform: 'uppercase', letterSpacing: '0.08em' }}
              >
                {CATEGORY_LABEL[category]}
              </Text>
              <Card size="1">
                {accounts.map((account, index) => (
                  <div key={account.id}>
                    {index > 0 && <div style={{ borderTop: '1px solid var(--gray-a5)' }} />}
                    <Flex justify="between" align="center" py="3">
                      <Flex gap="2" align="center">
                        <Dot category={account.category} />
                        <Text size="3">{account.name}</Text>
                      </Flex>
                      <Text size="3" className="amt">
                        {formatRM(accountValue(data, account, month))}
                      </Text>
                    </Flex>
                  </div>
                ))}
              </Card>
            </div>
          )
        })}
      </div>

      <Flex justify="center" mt="4">
        <RadixLink asChild size="2">
          <Link to="/accounts">Urus akaun</Link>
        </RadixLink>
      </Flex>
    </>
  )
}
