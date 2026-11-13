import { Badge, Callout, Card, Flex, Grid, Heading, Link as RadixLink, Separator, Text } from '@radix-ui/themes'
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
import Dot from '../components/Dot'

export default function Dashboard() {
  const { data } = useHarta()
  const month = latestMonth(data)

  if (month === null) {
    return (
      <Callout.Root>
        <Callout.Text>
          Belum ada data. <Link to="/accounts">Tambah akaun</Link>, kemudian{' '}
          <Link to="/update">isi baki bulan ini</Link>.
        </Callout.Text>
      </Callout.Root>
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

      {haul !== null && haul.eligible && gold !== null && (
        <Callout.Root color="jade" mb="3">
          <Callout.Text>
            Haul zakat dah cukup setahun. Anggaran zakat:{' '}
            <strong>{formatRM(zakatDue(zakatBase(data, month), nisab(gold)))}</strong>.{' '}
            <Link to="/rancang">Lihat kiraan</Link>.
          </Callout.Text>
        </Callout.Root>
      )}

      <Card size="4" className="hero">
        <Text size="1" color="gray" weight="medium" style={{ letterSpacing: '0.14em', textTransform: 'uppercase' }}>
          Jumlah kekayaan
        </Text>
        <Heading size="8" className="num" mt="1">
          {formatRM(networthAt(data, month))}
        </Heading>
        <Flex gap="3" align="center" mt="2">
          <Text size="2" color="gray">
            Data {formatMonth(month)}
          </Text>
          {change !== null && (
            <Badge color={change >= 0 ? 'jade' : 'red'} variant="soft">
              {change >= 0 ? '▲' : '▼'} {formatRM(change)} bulan ini
            </Badge>
          )}
        </Flex>
        <NetworthChart months={months} values={networthSeries(data, months)} />
        {months.length < 2 && (
          <Text as="p" size="2" color="gray" mb="0">
            Graf akan muncul selepas dua bulan data.
          </Text>
        )}
      </Card>

      <Grid columns={{ initial: '2', sm: '4' }} gap="2" my="3">
        {CATEGORIES.map((category) => (
          <Card key={category} size="1">
            <Link to="/accounts" style={{ textDecoration: 'none', color: 'inherit' }}>
              <Text as="div" size="1" color="gray" style={{ textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                {CATEGORY_LABEL[category]}
              </Text>
              <Text as="div" size="2" weight="medium" className="amt">
                {formatRM(totals[category])}
              </Text>
            </Link>
          </Card>
        ))}
      </Grid>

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
              style={{ textTransform: 'uppercase', letterSpacing: '0.08em' }}
            >
              {CATEGORY_LABEL[category]}
            </Text>
            <Card size="1">
              {accounts.map((account, index) => (
                <div key={account.id}>
                  {index > 0 && <Separator size="4" />}
                  <Flex justify="between" align="center" py="2">
                    <Flex gap="2" align="center">
                      <Dot category={account.category} />
                      <Text size="2">{account.name}</Text>
                    </Flex>
                    <Text size="2" className="amt">
                      {formatRM(accountValue(data, account, month))}
                    </Text>
                  </Flex>
                </div>
              ))}
            </Card>
          </div>
        )
      })}

      <RadixLink asChild size="1" mt="4">
        <Link to="/produk">Lihat produk setiap platform</Link>
      </RadixLink>
    </>
  )
}
