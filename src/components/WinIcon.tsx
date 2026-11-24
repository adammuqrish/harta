import { ICON_PATHS } from '../data/win-icons'
import type { IconName } from '../data/win-icons'

export default function WinIcon({ name, size }: { name: IconName; size?: number }) {
  const path = ICON_PATHS[name]
  const gradientId = `win-gloss-${name}`
  return (
    <svg
      width={size ?? 18}
      height={size ?? 18}
      viewBox="0 0 24 24"
      className="win-icon"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#d9f0ff" />
          <stop offset="48%" stopColor="#6db0dd" />
          <stop offset="100%" stopColor="#3c7fb1" />
        </linearGradient>
      </defs>
      <path d={path} fill={`url(#${gradientId})`} stroke="#245a85" strokeWidth="0.8" />
      <path
        className="highlight"
        d={path}
        fill="none"
        stroke="#ffffff"
        strokeOpacity="0.75"
        strokeWidth="0.7"
        transform="translate(0 -0.6)"
      />
    </svg>
  )
}
