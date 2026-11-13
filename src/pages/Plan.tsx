import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useHarta } from '../data/store'
import { firstMonth, latestMonth, networthAt, networthSeries } from '../lib/networth'
import { formatMonth, monthRange } from '../lib/months'
import { formatRM } from '../lib/money'
import { parseAmount } from '../lib/amounts'
import { monthlyGrowth, monthsToTarget, goalProgress, projectedMonth } from '../lib/goals'
import { fireNumber, liquidTotal, runwayMonths } from '../lib/runway'
import { haulStatus, nisab, zakatBase, zakatDue } from '../lib/zakat'
import { checkup } from '../lib/checkup'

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
      <div className="card empty">
        <p className="muted">Isi baki bulan ini dahulu.</p>
        <Link to="/update">Isi Cepat</Link>
      </div>
    )
  }

  const worth = networthAt(data, month)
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
    // a half-typed number must not silently become zero spending
    if (spendDraft.trim() !== '' && parseAmount(spendDraft) === null) {
      setSpendDraft(null)
      return
    }
    dispatch({ type: 'updateSettings', patch: { monthlySpend: parseAmount(spendDraft) ?? 0 } })
    setSpendDraft(null)
  }

  function addGoal() {
    const target = parseAmount(goalTarget)
    if (!goalName.trim() || target === null || !goalDate) return
    dispatch({
      type: 'addGoal',
      goal: { id: crypto.randomUUID(), name: goalName.trim(), target, targetDate: goalDate },
    })
    setGoalName('')
    setGoalTarget('')
    setGoalDate('')
    setGoalOpen(false)
  }

  return (
    <>
      <h1>Rancang</h1>

      <div className="card">
        <div className="micro">Semakan</div>
        {checkup(data, month, spend).map((finding) => (
          <div key={finding.id} style={{ marginTop: 10 }}>
            <strong className={finding.level === 'warning' ? 'bad' : finding.level === 'ok' ? 'good' : ''}>
              {finding.title}
            </strong>
            <p className="muted" style={{ margin: '2px 0 0' }}>
              {finding.detail}
            </p>
          </div>
        ))}
        <p className="muted" style={{ marginBottom: 0 }}>
          Pemerhatian dari nombor awak sendiri, bukan nasihat pelaburan.
        </p>
      </div>

      <div className="card">
        <div className="micro">Kalkulator zakat</div>
        {nisabValue === null ? (
          <p className="muted">
            Harga emas belum ada. <Link to="/settings">Ambil dalam Tetapan</Link>.
          </p>
        ) : (
          <>
            <div className="num" style={{ fontSize: '1.5rem' }}>
              {due === null || due === 0 ? 'Belum wajib' : formatRM(due)}
            </div>
            <div className="li">
              <span className="name muted">Nisab (85g emas)</span>
              <span className="amt">{formatRM(nisabValue)}</span>
            </div>
            <div className="li">
              <span className="name muted">Harta layak zakat</span>
              <span className="amt">{formatRM(base)}</span>
            </div>
            <div className="li">
              <span className="name muted">Kadar</span>
              <span className="amt">2.5%</span>
            </div>

            <div style={{ marginTop: 14 }}>
              <div className="micro">Haul</div>
              <label className="label" style={{ marginTop: 6 }}>
                Tarikh mula haul
                <input
                  type="date"
                  value={data.settings.haulStart ?? ''}
                  onChange={(e) =>
                    dispatch({
                      type: 'updateSettings',
                      patch: { haulStart: e.target.value === '' ? null : e.target.value },
                    })
                  }
                />
              </label>
              {haul !== null && (
                <p className={haul.eligible ? 'good' : 'muted'} style={{ marginBottom: 0 }}>
                  {haul.eligible
                    ? `Haul cukup: ${haul.days} hari, ${haul.monthsChecked} bulan semuanya atas nisab.`
                    : `${haul.days} hari sejak mula. ${haul.days < 365 ? 'Haul belum cukup setahun.' : `${haul.failingMonths.length} bulan di bawah nisab.`}`}
                </p>
              )}
            </div>

            <p className="muted" style={{ marginBottom: 0 }}>
              Nisab guna harga emas hari ini untuk semua bulan. Anggaran, bukan fatwa.
            </p>
          </>
        )}
      </div>

      <div className="card">
        <div className="micro">Berapa lama duit tahan</div>
        <div className="num" style={{ fontSize: '1.5rem' }}>
          {months === null ? 'Isi belanja' : `${months.toFixed(1)} bulan`}
        </div>
        <p className="muted" style={{ marginTop: 0 }}>
          Duit boleh cair {formatRM(liquid)} dibahagi belanja bulanan.
        </p>

        <label className="label">
          Belanja bulanan
          <input
            type="number"
            min="0"
            inputMode="decimal"
            placeholder="0.00"
            value={spendDraft ?? (spend === 0 ? '' : String(spend))}
            onChange={(e) => setSpendDraft(e.target.value)}
            onBlur={saveSpend}
          />
        </label>

        <div className="li" style={{ marginTop: 12 }}>
          <span className="name muted">Bebas kewangan (25 kali belanja setahun)</span>
          <span className="amt">{formatRM(fireNumber(spend))}</span>
        </div>
        <div className="li">
          <span className="name muted">Kekayaan sekarang</span>
          <span className="amt">{formatRM(worth)}</span>
        </div>
        {spend > 0 && (
          <p className="muted" style={{ marginBottom: 0 }}>
            {(() => {
              const fireMonths = monthsToTarget(worth, fireNumber(spend), growth)
              if (fireMonths === 0) return 'Dah lepas nombor bebas kewangan.'
              if (fireMonths === null) return 'Takkan sampai pada kadar sekarang.'
              return `Anggaran sampai ${formatMonth(projectedMonth(month, fireMonths))} (${fireMonths} bulan) pada purata ${formatRM(growth)} sebulan.`
            })()}
          </p>
        )}
        <p className="muted" style={{ marginBottom: 0 }}>
          Belanja kosong bermakna app tak boleh kira.
        </p>
      </div>

      <div className="card">
        <div className="inline" style={{ justifyContent: 'space-between' }}>
          <div className="micro">Matlamat</div>
          <button className="btn-ghost" onClick={() => setGoalOpen(!goalOpen)}>
            {goalOpen ? 'Tutup' : 'Tambah'}
          </button>
        </div>

        {goalOpen && (
          <div className="stack" style={{ marginTop: 12 }}>
            <label className="label">
              Nama
              <input value={goalName} onChange={(e) => setGoalName(e.target.value)} placeholder="RM 100,000" />
            </label>
            <label className="label">
              Sasaran (RM)
              <input
                type="number"
                min="0"
                inputMode="decimal"
                value={goalTarget}
                onChange={(e) => setGoalTarget(e.target.value)}
                placeholder="100000"
              />
            </label>
            <label className="label">
              Tarikh sasaran
              <input type="date" value={goalDate} onChange={(e) => setGoalDate(e.target.value)} />
            </label>
            <button className="btn-primary" onClick={addGoal} disabled={!goalName.trim() || !goalDate}>
              Simpan matlamat
            </button>
          </div>
        )}

        {data.goals.length === 0 && !goalOpen && (
          <p className="muted" style={{ marginBottom: 0 }}>
            Belum ada matlamat.
          </p>
        )}

        {data.goals.map((goal) => {
          const left = monthsToTarget(worth, goal.target, growth)
          return (
            <div key={goal.id} style={{ marginTop: 14 }}>
              <div className="li" style={{ paddingTop: 0 }}>
                <span className="name">{goal.name}</span>
                <span className="amt">
                  {formatRM(worth)} / {formatRM(goal.target)}
                </span>
              </div>
              <div className="progress">
                <i style={{ width: `${Math.round(goalProgress(worth, goal.target) * 100)}%` }} />
              </div>
              <p className="muted" style={{ marginTop: 6 }}>
                {left === 0
                  ? 'Dah sampai.'
                  : left === null
                    ? 'Takkan sampai pada kadar sekarang — kekayaan tak sedang naik.'
                    : `Anggaran sampai ${formatMonth(projectedMonth(month, left))} (${left} bulan) pada purata ${formatRM(growth)} sebulan.`}{' '}
                <button className="btn-ghost" onClick={() => dispatch({ type: 'removeGoal', id: goal.id })}>
                  Buang
                </button>
              </p>
            </div>
          )
        })}
      </div>
    </>
  )
}
