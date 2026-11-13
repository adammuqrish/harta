import { formatMonth } from '../lib/months'
import { formatRM } from '../lib/money'

const W = 640
const H = 220
const PAD = 28

export default function NetworthChart({ months, values }: { months: string[]; values: number[] }) {
  if (months.length === 0) return null

  const max = Math.max(...values)
  const min = Math.min(...values)
  const span = max - min
  const flat = span === 0

  const x = (i: number) =>
    months.length === 1 ? W / 2 : PAD + (i * (W - PAD * 2)) / (months.length - 1)
  const y = (value: number) =>
    flat ? H / 2 : H - PAD - ((value - min) / span) * (H - PAD * 2)

  return (
    <div className="card">
      <h2>12 bulan</h2>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label="Graf jumlah kekayaan">
        <line x1={PAD} y1={y(max)} x2={W - PAD} y2={y(max)} stroke="var(--line)" />
        <line x1={PAD} y1={y(min)} x2={W - PAD} y2={y(min)} stroke="var(--line)" />
        <text x={PAD} y={y(max) - 6} fill="var(--muted)" fontSize="11">
          {formatRM(max)}
        </text>
        <text x={PAD} y={y(min) + 16} fill="var(--muted)" fontSize="11">
          {formatRM(min)}
        </text>
        <polyline
          points={values.map((v, i) => `${x(i)},${y(v)}`).join(' ')}
          fill="none"
          stroke="var(--accent)"
          strokeWidth="2"
        />
        {values.map((v, i) => (
          <circle key={months[i]} cx={x(i)} cy={y(v)} r="3" fill="var(--accent)">
            <title>
              {formatMonth(months[i])}: {formatRM(v)}
            </title>
          </circle>
        ))}
      </svg>
    </div>
  )
}
