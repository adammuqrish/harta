import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Badge,
  Button,
  Flex,
  Heading,
  Link as RadixLink,
  Progress,
  Text,
  TextField,
} from '@radix-ui/themes'
import { useHarta } from '../data/store'
import { firstMonth, latestMonth, networthAt, networthSeries } from '../lib/networth'
import { formatMonth, monthRange } from '../lib/months'
import { formatRM } from '../lib/money'
import { parseAmount } from '../lib/amounts'
import { monthlyGrowth, monthsToTarget, goalProgress, projectedMonth } from '../lib/goals'
import { fireNumber, liquidTotal, runwayMonths } from '../lib/runway'
import { haulStatus, nisab, zakatBase, zakatDue } from '../lib/zakat'
import { checkup } from '../lib/checkup'
import { performanceForMonth } from '../lib/performance'
import SectionLabel from '../components/SectionLabel'
import { Plus } from 'lucide-react'
import { PageTitle, Card, Divider } from '../components/ui'

function Row({ label, value }: { label: string; value: string }) {
  return (
    <Flex justify="between" py="2">
      <Text size="2" color="gray">
        {label}
      </Text>
      <Text size="2" className="amt">
        {value}
      </Text>
    </Flex>
  )
}

export default function Plan() {
  const { data, dispatch } = useHarta()
  const month = latestMonth(data)
  const [spendDraft, setSpendDraft] = useState<string | null>(null)
  const [goalOpen, setGoalOpen] = useState(false)
  const [goalName, setGoalName] = useState('')
  const [goalTarget, setGoalTarget] = useState('')
  const [goalDate, setGoalDate] = useState('')

  if (month === null) {
    return (
      <Flex direction="column" align="center" gap="2" p="6">
        <Text color="gray">Isi baki bulan ini dahulu.</Text>
        <Link to="/update">Kemas kini baki</Link>
      </Flex>
    )
  }

  const worth = networthAt(data, month)
  const performance = performanceForMonth(data, month)
  const gold = data.settings.goldPerGram
  const nisabValue = gold === null ? null : nisab(gold)
  const base = zakatBase(data, month)
  const due = nisabValue === null ? null : zakatDue(base, nisabValue)
  const haul = data.settings.haulStart
    ? haulStatus(data, data.settings.haulStart, nisabValue ?? 0, new Date())
    : null

  const liquid = liquidTotal(data, month)
  const spend = data.settings.monthlySpend
  const months = runwayMonths(liquid, spend)

  const first = firstMonth(data) ?? month
  const series = networthSeries(data, monthRange(first, month))
  const growth = monthlyGrowth(series) ?? 0

  function saveSpend() {
    if (spendDraft === null) return
    if (spendDraft.trim() !== '' && parseAmount(spendDraft) === null) {
      setSpendDraft(null)
      return
    }
    dispatch({ type: 'updateSettings', patch: { monthlySpend: parseAmount(spendDraft) ?? 0 } })
    setSpendDraft(null)
  }

  function addGoal() {
    const target = parseAmount(goalTarget)
    if (!goalName.trim() || target === null) return
    dispatch({
      type: 'addGoal',
      goal: {
        id: crypto.randomUUID(),
        name: goalName.trim(),
        target,
        targetDate: goalDate === '' ? null : goalDate,
      },
    })
    setGoalName('')
    setGoalTarget('')
    setGoalDate('')
    setGoalOpen(false)
  }

  const fire = fireNumber(spend)
  const fireMonths = monthsToTarget(worth, fire, growth)

  return (
    <>
      <PageTitle title="Rancang" note="Zakat, duit tahan dan matlamat." />

      {performance.rows.length > 0 && (
        <Card className="mb-4">
          <SectionLabel>Prestasi pelaburan</SectionLabel>
          <Text size="2" color="gray">
            Jumlah untung {formatMonth(month)}
          </Text>
          <Heading size="6" className="num" mt="1">
            {formatRM(performance.gain)}
          </Heading>
          <Text as="p" size="2" color="gray" data-money>
            Naik {formatRM(performance.change)} · Modal {formatRM(performance.contribution)}
          </Text>
          {performance.rows.map((row) => (
            <div key={row.accountId}>
              <Flex justify="between" align="baseline" mt="3">
                <Text size="3">{row.name}</Text>
                <Text size="3" className="amt">
                  {formatRM(row.gain)}
                </Text>
              </Flex>
              <Text as="p" size="1" color="gray" mb="0" data-money>
                Naik {formatRM(row.change)} · Modal {formatRM(row.contribution)}
              </Text>
            </div>
          ))}
          <Text as="p" size="1" color="gray" mb="0">
            Untung = naik baki tolak modal ditambah.
          </Text>
        </Card>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
      <Card className="mb-4">
        <SectionLabel>Semakan</SectionLabel>
        {checkup(data, month, spend).map((finding) => (
          <Flex key={finding.id} direction="column" mt="2">
            <Text
              size="2"
              weight="bold"
              color={finding.level === 'warning' ? 'red' : finding.level === 'ok' ? 'jade' : undefined}
            >
              {finding.title}
            </Text>
            <Text size="2" color="gray">
              {finding.detail}
            </Text>
          </Flex>
        ))}
        <Text as="p" size="1" color="gray" mb="0">
          Pemerhatian dari nombor awak sendiri, bukan nasihat pelaburan.
        </Text>
      </Card>

      <Card className="mb-4">
        <SectionLabel>Kalkulator zakat</SectionLabel>
        {nisabValue === null ? (
          <Text as="p" size="2" color="gray">
            Harga emas belum ada.{' '}
            <RadixLink asChild>
              <Link to="/settings">Ambil dalam Tetapan</Link>
            </RadixLink>
            .
          </Text>
        ) : (
          <>
            <Heading size="5" className="num" mt="1">
              {due === null || due === 0 ? 'Belum wajib' : formatRM(due)}
            </Heading>
            <Row label="Nisab (85g emas)" value={formatRM(nisabValue)} />
            <Row label="Harta layak zakat" value={formatRM(base)} />
            <Row label="Kadar" value="2.5%" />

            <Text as="label" size="1" color="gray" style={{ display: 'block', marginTop: 14 }}>
              Tarikh mula haul
              <TextField.Root
                type="date"
                value={data.settings.haulStart ?? ''}
                onChange={(e) =>
                  dispatch({
                    type: 'updateSettings',
                    patch: { haulStart: e.target.value === '' ? null : e.target.value },
                  })
                }
                style={{ marginTop: 8 }}
              />
            </Text>
            {haul !== null && (
              <Text as="p" size="2" color={haul.eligible ? 'jade' : 'gray'} mb="0" className="mt-2">
                {haul.eligible
                  ? `Haul cukup: ${haul.days} hari, ${haul.monthsChecked} bulan semuanya atas nisab.`
                  : `${haul.days} hari sejak mula. ${haul.days < 365 ? 'Haul belum cukup setahun.' : `${haul.failingMonths.length} bulan di bawah nisab.`}`}
              </Text>
            )}
            <Text as="p" size="1" color="gray" mb="0">
              Nisab guna harga emas hari ini untuk semua bulan. Anggaran, bukan fatwa.
            </Text>
          </>
        )}
      </Card>
      </div>

      <Card className="mb-4">
        <SectionLabel>Berapa lama duit tahan</SectionLabel>
        <Heading size="5" className="num" mt="1">
          {months === null ? 'Isi belanja' : `${months.toFixed(1)} bulan`}
        </Heading>
        <Text as="p" size="2" color="gray" mt="0">
          Duit boleh cair {formatRM(liquid)} dibahagi belanja bulanan.
        </Text>

        <Text as="label" size="1" color="gray" style={{ display: 'block' }}>
          Belanja bulanan
          <TextField.Root
            type="number"
            min="0"
            placeholder="0.00"
            value={spendDraft ?? (spend === 0 ? '' : String(spend))}
            onChange={(e) => setSpendDraft(e.target.value)}
            onBlur={saveSpend}
            style={{ marginTop: 8 }}
          />
        </Text>

        <Divider />
        <Row label="Bebas kewangan (25 kali belanja setahun)" value={formatRM(fire)} />
        <Row label="Kekayaan sekarang" value={formatRM(worth)} />
        {spend > 0 && (
          <Text as="p" size="2" color="gray" mb="0">
            {fireMonths === 0
              ? 'Dah lepas nombor bebas kewangan.'
              : fireMonths === null
                ? 'Takkan sampai pada kadar sekarang.'
                : `Anggaran sampai ${formatMonth(projectedMonth(month, fireMonths))} (${fireMonths} bulan) pada purata ${formatRM(growth)} sebulan.`}
          </Text>
        )}
        <Text as="p" size="1" color="gray" mb="0">
          Belanja kosong bermakna app tak boleh kira.
        </Text>
      </Card>

      <Card>
        <Flex justify="between" align="center">
          <SectionLabel>Matlamat</SectionLabel>
          <Button variant="ghost" size="1" onClick={() => setGoalOpen(!goalOpen)}>
            <Flex gap="2" align="center">
              <Plus size={16} />
              {goalOpen ? 'Tutup' : 'Tambah'}
            </Flex>
          </Button>
        </Flex>

        {goalOpen && (
          <Flex direction="column" gap="3" mt="3">
            <Text as="label" size="1" color="gray">
              Nama
              <TextField.Root
                value={goalName}
                onChange={(e) => setGoalName(e.target.value)}
                placeholder="RM 100,000"
                style={{ marginTop: 8 }}
              />
            </Text>
            <Text as="label" size="1" color="gray">
              Sasaran (RM)
              <TextField.Root
                type="number"
                min="0"
                value={goalTarget}
                onChange={(e) => setGoalTarget(e.target.value)}
                placeholder="100000"
                style={{ marginTop: 8 }}
              />
            </Text>
            <Text as="label" size="1" color="gray">
              Tarikh sasaran (pilihan)
              <TextField.Root
                type="date"
                value={goalDate}
                onChange={(e) => setGoalDate(e.target.value)}
                style={{ marginTop: 8 }}
              />
            </Text>
            <Button onClick={addGoal} disabled={!goalName.trim()}>
              Simpan matlamat
            </Button>
          </Flex>
        )}

        {data.goals.length === 0 && !goalOpen && (
          <Text as="p" size="2" color="gray" mb="0">
            Belum ada matlamat.
          </Text>
        )}

        {data.goals.map((goal) => {
          const left = monthsToTarget(worth, goal.target, growth)
          return (
            <Flex key={goal.id} direction="column" gap="2" mt="3">
              <Flex justify="between">
                <Text size="2">{goal.name}</Text>
                <Text size="2" className="amt">
                  {formatRM(worth)} / {formatRM(goal.target)}
                </Text>
              </Flex>
              <Progress value={Math.round(goalProgress(worth, goal.target) * 100)} />
              <Flex justify="between" align="center" gap="2">
                <Text size="2" color="gray">
                  {left === 0
                    ? 'Dah sampai.'
                    : left === null
                      ? 'Takkan sampai pada kadar sekarang.'
                      : `Anggaran sampai ${formatMonth(projectedMonth(month, left))} (${left} bulan) pada purata ${formatRM(growth)} sebulan.`}
                </Text>
                <Button
                  variant="ghost"
                  size="1"
                  onClick={() => dispatch({ type: 'removeGoal', id: goal.id })}
                >
                  Buang
                </Button>
              </Flex>
            </Flex>
          )
        })}
      </Card>

      <Flex justify="center" mt="4">
        <Badge color="gray" variant="soft">
          Bukan nasihat pelaburan
        </Badge>
      </Flex>
    </>
  )
}




