import { Button, Callout, Card, Flex, Heading, Link as RadixLink, Text } from '@radix-ui/themes'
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

export default function Dashboard() {
  const { data, status, reload } = useHarta()

  if (status === 'loading') {
    return (
      <Text size="3" color="gray">
        Sedang memuat data...
      </Text>
    )
  }

  if (status === 'error') {
    return (
      <Callout.Root color="red">
        <Callout.Text>
          Data tak dapat dimuat.{' '}
          <Button variant="soft" size="1" onClick={() => void reload()}>
            Cuba lagi
          </Button>
        </Callout.Text>
      </Callout.Root>
    )
  }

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

      <Flex direction="column" gap="2" mb="4">
        <Text size="2" color="gray">
          {formatMonth(month)}
        </Text>
        <Heading as="h1" size="8" mb="0">
          Wang saya
        </Heading>
        <div className="rule" aria-hidden="true" />
      </Flex>

      <Card size="4" className="hero">
        <Text size="2" color="gray">
          Jumlah wang saya
        </Text>
        <Heading size="9" className="num total" mt="1">
          {formatRM(networthAt(data, month))}
        </Heading>
        <Flex gap="2" align="center" mt="2" wrap="wrap">
          <Text size="2" color="gray">
            Baki yang awak taip. Belanja tak mengubahnya.
          </Text>
          {change !== null && (
            <Text size="2" color={change >= 0 ? 'jade' : 'red'}>
              {change >= 0 ? 'Naik' : 'Turun'} {formatRM(change)} dari bulan lepas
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

      <Button asChild size="4" mt="3" mb="4" style={{ width: '100%' }}>
        <Link to="/update">Kemas kini baki</Link>
      </Button>

      <div className="category-grid">
        {CATEGORIES.map((category) => {
          const accounts = shown.filter((a) => a.category === category)
          if (accounts.length === 0) return null
          return (
            <div key={category}>
              <Flex align="center" gap="2" mt="4" mb="2" className="section-label">
                <div className="rule-sm" aria-hidden="true" />
                <Text size="2" color="gray" weight="medium">
                  {CATEGORY_LABEL[category]}
                </Text>
              </Flex>
              <Card size="1">
                {accounts.map((account, index) => (
                  <div key={account.id}>
                    {index > 0 && <div style={{ borderTop: '1px solid var(--gray-a5)' }} />}
                    <Flex justify="between" align="center" py="3">
                      <Text size="3">{account.name}</Text>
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

      <Flex justify="center" mt="5">
        <RadixLink asChild size="2">
          <Link to="/accounts">Urus akaun</Link>
        </RadixLink>
      </Flex>
    </>
  )
}
