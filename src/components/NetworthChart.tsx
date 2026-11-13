import { formatMonth } from '../lib/months'
import { formatRM } from '../lib/money'

const W = 640
const H = 72
const PAD = 6

export default function NetworthChart({ months, values }: { months: string[]; values: number[] }) {
  // one month has no shape to draw; a lone point would render as a full-width triangle
  if (months.length < 2) return null

  const max = Math.max(...values)
  const min = Math.min(...values)
  const span = max - min
  const flat = span === 0

  const x = (i: number) =>
    months.length === 1 ? W / 2 : PAD + (i * (W - PAD * 2)) / (months.length - 1)
  const y = (value: number) =>
    flat ? H / 2 : H - PAD - ((value - min) / span) * (H - PAD * 2)

  const points = values.map((v, i) => `${x(i)},${y(v)}`).join(' ')
  const area = `${points} ${W - PAD},${H} ${PAD},${H}`

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      width="100%"
      height="72"
      preserveAspectRatio="none"
      role="img"
      aria-label="Graf jumlah kekayaan"
      style={{ marginTop: 12, display: 'block' }}
    >
      <polygon points={area} fill="rgba(110,231,168,0.10)" />
      <polyline points={points} fill="none" stroke="var(--accent)" strokeWidth="2" />
      {values.map((v, i) => (
        <circle key={months[i]} cx={x(i)} cy={y(v)} r="3" fill="var(--accent)">
          <title>
            {formatMonth(months[i])}: {formatRM(v)}
          </title>
        </circle>
      ))}
    </svg>
  )
}
