import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { formatMonth } from '../lib/months'
import { formatRM } from '../lib/money'

export default function NetworthChart({ months, values }: { months: string[]; values: number[] }) {
  // one month has no shape to draw
  if (months.length < 2) return null

  const data = months.map((month, index) => ({ month, value: values[index] }))

  return (
    <div style={{ height: 90, marginTop: 12 }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 6, right: 0, bottom: 0, left: 0 }}>
          <defs>
            <linearGradient id="networth-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--accent)" stopOpacity={0.3} />
              <stop offset="100%" stopColor="var(--accent)" stopOpacity={0} />
            </linearGradient>
          </defs>
          <XAxis dataKey="month" hide />
          <YAxis hide domain={['dataMin', 'dataMax']} />
          <Tooltip
            contentStyle={{
              background: 'var(--card)',
              border: '1px solid var(--line)',
              borderRadius: 10,
              fontSize: 12,
            }}
            labelFormatter={(label) => formatMonth(String(label))}
            formatter={(value) => [formatRM(Number(value)), 'Kekayaan']}
          />
          <Area
            type="monotone"
            dataKey="value"
            stroke="var(--accent)"
            strokeWidth={2}
            fill="url(#networth-fill)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}
