import type { ReactNode } from 'react'
import { formatRM } from '../lib/money'

export function Panel({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <section className={`rounded-xl border border-slate-200 bg-white p-4 shadow-sm ${className}`}>{children}</section>
}

export function PageHead({ title, note }: { title: string; note?: string }) {
  return (
    <div className="mb-4">
      <h1 className="text-2xl font-semibold text-slate-900">{title}</h1>
      <div className="mt-2 h-0.5 w-11 rounded bg-emerald-500" />
      {note && <p className="mt-2 text-sm text-slate-500">{note}</p>}
    </div>
  )
}

export function FinButton({
  children,
  onClick,
  disabled = false,
  tone = 'primary',
  type = 'button',
  ariaLabel,
  className = '',
}: {
  children: ReactNode
  onClick?: () => void
  disabled?: boolean
  tone?: 'primary' | 'soft' | 'danger'
  type?: 'button' | 'submit'
  ariaLabel?: string
  className?: string
}) {
  const styles =
    tone === 'primary'
      ? 'bg-emerald-500 text-white hover:bg-emerald-600'
      : tone === 'danger'
        ? 'border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100'
        : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
  return (
    <button
      type={type}
      aria-label={ariaLabel}
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-4 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-50 ${styles} ${className}`}
    >
      {children}
    </button>
  )
}

export function Money({ value, className = '' }: { value: number | null | undefined; className?: string }) {
  return (
    <span data-money className={`tabular-nums ${className}`}>
      {value === null || value === undefined ? 'Belum ada data' : formatRM(value)}
    </span>
  )
}

export function Bar({ value, max }: { value: number; max: number }) {
  const pct = max > 0 ? (value / max) * 100 : 0
  const color = pct > 100 ? 'bg-rose-500' : pct > 70 ? 'bg-amber-500' : 'bg-emerald-500'
  return (
    <div className="h-2 overflow-hidden rounded bg-slate-100">
      <div className={`h-full rounded ${color}`} style={{ width: `${Math.min(100, Math.max(0, pct))}%` }} />
    </div>
  )
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="text-sm text-slate-500">{children}</p>
}
