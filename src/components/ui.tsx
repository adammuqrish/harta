import type { ReactNode } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { formatRM } from '../lib/money'
import { addMonths, prevMonth } from '../lib/months'

export function Screen({ children }: { children: ReactNode }) {
  return <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">{children}</div>
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <section
      className={`ui-card border border-[var(--line)] bg-[var(--panel)] p-4 shadow-sm ${className}`}
    >
      {children}
    </section>
  )
}

export function PageTitle({ title, note }: { title: string; note?: string }) {
  return (
    <div className="mb-4">
      <h1 className="text-2xl font-semibold text-[var(--text)]">{title}</h1>
      {note && <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">{note}</p>}
    </div>
  )
}

export function Button({
  children,
  onClick,
  disabled = false,
  size = 'md',
  tone = 'primary',
  ariaLabel,
  className = '',
}: {
  children: ReactNode
  onClick?: () => void
  disabled?: boolean
  size?: 'sm' | 'md' | 'lg'
  tone?: 'primary' | 'secondary' | 'danger'
  ariaLabel?: string
  className?: string
}) {
  const sizeClass = size === 'sm' ? 'ui-button-sm' : ''
  const toneClass =
    tone === 'primary'
      ? 'ui-button-primary'
      : tone === 'danger'
        ? 'ui-button-danger'
        : 'ui-button-secondary'
  return (
    <button
      type="button"
      aria-label={ariaLabel}
      onClick={onClick}
      disabled={disabled}
      className={`ui-button transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50 ${sizeClass} ${toneClass} ${className}`}
    >
      {children}
    </button>
  )
}

export function MonthStep({ month, onChange }: { month: string; onChange: (month: string) => void }) {
  return (
    <>
      <Button tone="secondary" ariaLabel="Bulan sebelum" className="w-[var(--control-height)] shrink-0 px-0" onClick={() => onChange(prevMonth(month))}>
        <ChevronLeft size={16} />
      </Button>
      <Button tone="secondary" ariaLabel="Bulan seterusnya" className="w-[var(--control-height)] shrink-0 px-0" onClick={() => onChange(addMonths(month, 1))}>
        <ChevronRight size={16} />
      </Button>
    </>
  )
}

export function Badge({
  children,
  tone = 'neutral',
  className = '',
}: {
  children: ReactNode
  tone?: 'success' | 'danger' | 'warning' | 'info' | 'neutral'
  className?: string
}) {
  const toneClass =
    tone === 'success'
      ? 'bg-emerald-500/15 text-emerald-300'
      : tone === 'danger'
        ? 'bg-rose-500/15 text-rose-300'
        : tone === 'warning'
          ? 'bg-amber-500/15 text-amber-300'
          : tone === 'info'
            ? 'bg-blue-500/15 text-blue-300'
            : 'bg-white/5 text-[var(--muted)]'
  return <span className={`inline-flex ui-badge ${toneClass} ${className}`}>{children}</span>
}

export function Money({ value, className = '' }: { value: number | null | undefined; className?: string }) {
  return (
    <span data-money className={`tabular-nums ${className}`}>
      {value === null || value === undefined ? 'Belum ada data' : formatRM(value)}
    </span>
  )
}

export function Divider() {
  return <div className="my-3 h-px bg-[var(--line)]" />
}

export function Bar({ value, max }: { value: number; max: number }) {
  const pct = max > 0 ? (value / max) * 100 : 0
  const tone = pct > 100 ? 'var(--danger)' : pct > 70 ? 'var(--warning)' : 'var(--accent)'
  return (
    <div className="h-2 overflow-hidden rounded bg-[var(--panel-raised)]">
      <div className="h-full rounded" style={{ width: `${Math.min(100, Math.max(0, pct))}%`, background: tone }} />
    </div>
  )
}

export function Section({
  title,
  action,
  children,
}: {
  title: string
  action?: ReactNode
  children: ReactNode
}) {
  return (
    <div className="mb-4 min-w-0">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-3">
        <h2 className="min-w-0 text-sm font-semibold text-[var(--muted)]">{title}</h2>
        {action}
      </div>
      {children}
    </div>
  )
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="text-sm text-[var(--muted)]">{children}</p>
}
