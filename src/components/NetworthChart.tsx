import { useEffect, useRef, useState } from 'react'
import { Area, AreaChart, Tooltip, XAxis, YAxis } from 'recharts'
import { formatMonth } from '../lib/months'
import { formatRM } from '../lib/money'

// SVG presentation attributes cannot read css variables, so the jade scale is written out
const LINE = '#4cc38a'
const FILL_TOP = 'rgba(76, 195, 138, 0.3)'
const FILL_BOTTOM = 'rgba(76, 195, 138, 0)'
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
    <div ref={box} style={{ height: HEIGHT, width: '100%', marginTop: 12 }}>
      {width > 0 && (
        <AreaChart width={width} height={HEIGHT} data={data} margin={{ top: 6, right: 0, bottom: 0, left: 0 }}>
          <defs>
            <linearGradient id="networth-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={FILL_TOP} />
              <stop offset="100%" stopColor={FILL_BOTTOM} />
            </linearGradient>
          </defs>
          <XAxis dataKey="month" hide />
          <YAxis hide domain={['dataMin', 'dataMax']} />
          <Tooltip
            contentStyle={{
              background: '#1c1d24',
              border: '1px solid #2c2e38',
              borderRadius: 10,
              fontSize: 12,
            }}
            labelFormatter={(label) => formatMonth(String(label))}
            formatter={(value) => [formatRM(Number(value)), 'Kekayaan']}
          />
          <Area type="monotone" dataKey="value" stroke={LINE} strokeWidth={2} fill="url(#networth-fill)" />
        </AreaChart>
      )}
    </div>
  )
}
