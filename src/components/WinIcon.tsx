import { ICON_PATHS } from '../data/win-icons'
import type { IconName } from '../data/win-icons'

export default function WinIcon({ name, size }: { name: IconName; size?: number }) {
  return (
    <svg
      width={size ?? 18}
      height={size ?? 18}
      viewBox="0 0 24 24"
      className="win-icon"
      aria-hidden="true"
      focusable="false"
    >
      <path d={ICON_PATHS[name]} />
    </svg>
  )
}
