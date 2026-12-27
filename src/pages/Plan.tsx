import { useState } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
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
import { Input, Progress } from '../components/form-controls'

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex min-w-0 flex-wrap items-center justify-between gap-2 py-2">
      <span className="min-w-0 break-words text-sm text-[var(--muted)]">{label}</span>
      <span className="min-w-0 break-words text-sm tabular-nums">{value}</span>
    </div>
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
      <>
        <PageTitle title="Rancang" />
        <div className="flex flex-col items-center gap-2 p-6">
          <span className="text-[var(--muted)]">Isi baki bulan ini dahulu.</span>
          <Link to="/update">Kemas kini baki</Link>
        </div>
      </>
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
          <span className="text-sm font-medium text-[var(--muted)]">Jumlah untung {formatMonth(month)}</span>
          <h2 className="num mt-1 text-2xl font-semibold">{formatRM(performance.gain)}</h2>
          <p className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-[var(--muted)]" data-money>
            <span>Naik {formatRM(performance.change)}</span>
            <span>Modal {formatRM(performance.contribution)}</span>
            <span>Ditarik {formatRM(performance.withdrawal)}</span>
          </p>
          {performance.rows.map((row) => (
            <div key={row.accountId}>
              <div className="mt-3 flex items-baseline justify-between">
                <span className="text-base">{row.name}</span>
                <span className="text-base tabular-nums">{formatRM(row.gain)}</span>
              </div>
              <p className="mb-0 flex flex-wrap gap-x-4 gap-y-1 text-xs text-[var(--muted)]" data-money>
                <span>Naik {formatRM(row.change)}</span>
                <span>Modal {formatRM(row.contribution)}</span>
                <span>Ditarik {formatRM(row.withdrawal)}</span>
              </p>
            </div>
          ))}
          <p className="mb-0 text-xs text-[var(--muted)]">Untung = naik baki tolak modal ditambah tambah wang ditarik.</p>
        </Card>
      )}

      <div className="grid items-start gap-4 lg:grid-cols-2">
      <Card>
        <SectionLabel>Semakan</SectionLabel>
        {checkup(data, month, spend).map((finding) => (
          <div key={finding.id} className="mt-2 flex flex-col">
            <span
              className={`text-sm font-bold ${finding.level === 'warning' ? 'text-[var(--danger)]' : finding.level === 'ok' ? 'text-[var(--accent)]' : ''}`}
            >
              {finding.title}
            </span>
            <span className="text-sm text-[var(--muted)]">{finding.detail}</span>
          </div>
        ))}
        <p className="mb-0 text-xs text-[var(--muted)]">Pemerhatian dari nombor awak sendiri, bukan nasihat pelaburan.</p>
      </Card>

      <Card>
        <SectionLabel>Kalkulator zakat</SectionLabel>
        {nisabValue === null ? (
          <p className="text-sm text-[var(--muted)]">
            Harga emas belum ada.{' '}
            <Link to="/settings" className="text-[var(--accent)]">Ambil dalam Tetapan</Link>
            .
          </p>
        ) : (
          <>
            <h2 className="num mt-1 text-xl font-semibold">{due === null || due === 0 ? 'Belum wajib' : formatRM(due)}</h2>
            <Row label="Nisab (85g emas)" value={formatRM(nisabValue)} />
            <Row label="Harta layak zakat" value={formatRM(base)} />
            <Row label="Kadar" value="2.5%" />

            <label className="mt-4 block text-xs text-[var(--muted)]">
              Tarikh mula haul
              <Input
                type="date"
                value={data.settings.haulStart ?? ''}
                onChange={(e) =>
                  dispatch({
                    type: 'updateSettings',
                    patch: { haulStart: e.target.value === '' ? null : e.target.value },
                  })
                }
                className="mt-2"
              />
            </label>
            {haul !== null && (
              <p className={`mt-2 mb-0 text-sm ${haul.eligible ? 'text-[var(--accent)]' : 'text-[var(--muted)]'}`}>
                {haul.eligible
                  ? `Haul cukup: ${haul.days} hari, ${haul.monthsChecked} bulan semuanya atas nisab.`
                  : `${haul.days} hari sejak mula. ${haul.days < 365 ? 'Haul belum cukup setahun.' : `${haul.failingMonths.length} bulan di bawah nisab.`}`}
              </p>
            )}
            <p className="mt-2 mb-0 text-xs text-[var(--muted)]">Nisab guna harga emas hari ini untuk semua bulan. Anggaran, bukan fatwa.</p>
          </>
        )}
      </Card>

      <Card>
        <SectionLabel>Berapa lama duit tahan</SectionLabel>
        <h2 className="num mt-1 text-xl font-semibold">{months === null ? 'Isi belanja' : `${months.toFixed(1)} bulan`}</h2>
        <p className="mt-0 text-sm text-[var(--muted)]">Duit boleh cair {formatRM(liquid)} dibahagi belanja bulanan.</p>

        <label className="block text-xs text-[var(--muted)]">
          Belanja bulanan
          <Input
            type="text"
            inputMode="decimal"
            placeholder="0.00"
            value={spendDraft ?? (spend === 0 ? '' : String(spend))}
            onChange={(e) => setSpendDraft(e.target.value)}
            onBlur={saveSpend}
            className="mt-2"
          />
        </label>

        <Divider />
        <Row label="Bebas kewangan (25 kali belanja setahun)" value={formatRM(fire)} />
        <Row label="Kekayaan sekarang" value={formatRM(worth)} />
        {spend > 0 && (
          <p className="mb-0 text-sm text-[var(--muted)]">
            {fireMonths === 0
              ? 'Dah lepas nombor bebas kewangan.'
              : fireMonths === null
                ? 'Takkan sampai pada kadar sekarang.'
                : `Anggaran sampai ${formatMonth(projectedMonth(month, fireMonths))} (${fireMonths} bulan) pada purata ${formatRM(growth)} sebulan.`}
          </p>
        )}
        <p className="mb-0 text-xs text-[var(--muted)]">Belanja kosong bermakna app tak boleh kira.</p>
      </Card>

      <Card>
        <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
          <SectionLabel>Matlamat</SectionLabel>
          <button type="button" className="ui-button ui-button-secondary" onClick={() => setGoalOpen(!goalOpen)}>
            <span className="flex items-center gap-2">
              <Plus size={16} />
              {goalOpen ? 'Tutup' : 'Tambah'}
            </span>
          </button>
        </div>

        {goalOpen && (
          <div className="mt-3 flex flex-col gap-3">
            <label className="text-xs text-[var(--muted)]">
              Nama
              <Input
                value={goalName}
                onChange={(e) => setGoalName(e.target.value)}
                placeholder="RM 100,000"
                className="mt-2"
              />
            </label>
            <label className="text-xs text-[var(--muted)]">
              Sasaran (RM)
              <Input
                type="text"
                inputMode="decimal"
                value={goalTarget}
                onChange={(e) => setGoalTarget(e.target.value)}
                placeholder="100000"
                className="mt-2"
              />
            </label>
            <label className="text-xs text-[var(--muted)]">
              Tarikh sasaran (pilihan)
              <Input
                type="date"
                value={goalDate}
                onChange={(e) => setGoalDate(e.target.value)}
                className="mt-2"
              />
            </label>
            <button type="button" className="ui-button ui-button-primary" onClick={addGoal} disabled={!goalName.trim()}>
              Simpan matlamat
            </button>
          </div>
        )}

        {data.goals.length === 0 && !goalOpen && (
          <p className="mb-0 text-sm text-[var(--muted)]">Belum ada matlamat.</p>
        )}

        {data.goals.map((goal) => {
          const left = monthsToTarget(worth, goal.target, growth)
          return (
            <div key={goal.id} className="mt-3 flex flex-col gap-2">
              <div className="flex min-w-0 flex-wrap justify-between gap-2">
                <span className="min-w-0 break-words text-sm">{goal.name}</span>
                <span className="min-w-0 break-words text-sm tabular-nums">{formatRM(worth)} / {formatRM(goal.target)}</span>
              </div>
              <Progress value={Math.round(goalProgress(worth, goal.target) * 100)} />
              <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
                <span className="min-w-0 break-words text-sm text-[var(--muted)]">
                  {left === 0
                    ? 'Dah sampai.'
                    : left === null
                      ? 'Takkan sampai pada kadar sekarang.'
                      : `Anggaran sampai ${formatMonth(projectedMonth(month, left))} (${left} bulan) pada purata ${formatRM(growth)} sebulan.`}
                </span>
                <button
                  type="button"
                  className="ui-button ui-button-secondary"
                  onClick={() => {
                    dispatch({ type: 'removeGoal', id: goal.id })
                    toast('Matlamat dibuang', {
                      action: { label: 'Batal', onClick: () => dispatch({ type: 'addGoal', goal }) },
                      duration: 15000,
                    })
                  }}
                >
                  Buang
                </button>
              </div>
            </div>
          )
        })}
      </Card>
      </div>

      <p className="mt-4 text-center text-xs text-[var(--muted)]">Bukan nasihat pelaburan</p>
    </>
  )
}
