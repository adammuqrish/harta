import { useEffect, useRef, useState } from 'react'
import { Area, AreaChart, Tooltip, XAxis, YAxis } from 'recharts'
import { formatMonth } from '../lib/months'
import { formatRM } from '../lib/money'

// SVG presentation attributes cannot read CSS variables, so the accent is written out
const LINE = '#34D399'
const FILL = 'rgba(52, 211, 153, 0.18)'
const HEIGHT = 90

export default function NetworthChart({ months, values }: { months: string[]; values: number[] }) {
  const box = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(0)

  useEffect(() => {
    const element = box.current
    if (element === null) return
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width))
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  // one month has no shape to draw
  if (months.length < 2) return null

  const data = months.map((month, index) => ({ month, value: values[index] }))

  return (
    <div ref={box} className="mt-3 w-full" style={{ height: HEIGHT }}>
      {width > 0 && (
        <AreaChart width={width} height={HEIGHT} data={data} margin={{ top: 6, right: 0, bottom: 0, left: 0 }}>
          <XAxis dataKey="month" hide />
          <YAxis hide domain={['dataMin', 'dataMax']} />
          <Tooltip
            contentStyle={{
              background: 'var(--panel)',
              border: '1px solid var(--line)',
              borderRadius: 10,
              fontSize: 12,
            }}
            labelStyle={{ color: 'var(--muted)' }}
            itemStyle={{ color: 'var(--text)' }}
            labelFormatter={(label) => formatMonth(String(label))}
            formatter={(value) => [formatRM(Number(value)), 'Kekayaan']}
          />
          <Area type="monotone" dataKey="value" stroke={LINE} strokeWidth={2} fill={FILL} />
        </AreaChart>
      )}
    </div>
  )
}
