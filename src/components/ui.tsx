import { forwardRef, useRef } from 'react'
import type { ButtonHTMLAttributes, InputHTMLAttributes, KeyboardEvent, ReactNode, Ref } from 'react'
import { ChevronLeft, ChevronRight, Search } from 'lucide-react'
import { formatRM } from '../lib/money'
import { addMonths, prevMonth } from '../lib/months'

export function Screen({ children }: { children: ReactNode }) {
  return <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">{children}</div>
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <section
      className={`ui-card bg-[var(--panel)] p-4 ${className}`}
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

export function Alert({
  tone,
  role,
  className = '',
  children,
}: {
  tone: 'warning' | 'danger' | 'success' | 'info'
  role?: 'alert' | 'status'
  className?: string
  children: ReactNode
}) {
  const toneClass =
    tone === 'warning'
      ? 'border-[var(--warning)] bg-[var(--warning-soft)]'
      : tone === 'danger'
        ? 'border-[var(--error)] bg-[var(--error-soft)]'
        : tone === 'success'
          ? 'border-[var(--success)] bg-[var(--success-soft)]'
          : 'border-[var(--info)] bg-[var(--info-soft)]'
  return (
    <div
      role={role ?? (tone === 'danger' ? 'alert' : 'status')}
      className={`rounded-[var(--radius-btn)] border p-3 text-sm text-[var(--text)] ${toneClass} ${className}`.trim()}
    >
      {children}
    </div>
  )
}

export const IconButton = forwardRef<
  HTMLButtonElement,
  { 'aria-label': string } & Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'aria-label'>
>(function IconButton(
  { 'aria-label': ariaLabel, onClick, disabled = false, className = '', children, ...props },
  ref: Ref<HTMLButtonElement>,
) {
  return (
    <button
      ref={ref}
      type="button"
      aria-label={ariaLabel}
      onClick={onClick}
      disabled={disabled}
      className={`ui-icon-button ${className}`.trim()}
      {...props}
    >
      {children}
    </button>
  )
})

export function SearchInput({
  iconSize = 16,
  iconClassName = '',
  wrapperClassName = '',
  ...props
}: InputHTMLAttributes<HTMLInputElement> & {
  iconSize?: number
  iconClassName?: string
  wrapperClassName?: string
}) {
  return (
    <div className={`ui-search ${wrapperClassName}`.trim()}>
      <Search size={iconSize} aria-hidden="true" className={iconClassName} />
      <input {...props} />
    </div>
  )
}

export function Tabs<T extends string>({
  items,
  value,
  onValueChange,
  'aria-label': ariaLabel,
  prefix,
  panelId,
  variant = 'buttons',
  className = '',
  buttonClassName = '',
  activeClassName = 'bg-white/10 text-[var(--text)]',
  inactiveClassName = 'text-[var(--muted)] hover:bg-white/5 hover:text-[var(--text)]',
}: {
  items: readonly { value: T; label: string }[]
  value: T
  onValueChange: (value: T) => void
  'aria-label': string
  prefix: string
  panelId?: string
  variant?: 'buttons' | 'slider'
  className?: string
  buttonClassName?: string
  activeClassName?: string
  inactiveClassName?: string
}) {
  const refs = useRef<(HTMLButtonElement | null)[]>([])

  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    let next: number | null = null
    if (event.key === 'ArrowRight') next = (index + 1) % items.length
    else if (event.key === 'ArrowLeft') next = (index - 1 + items.length) % items.length
    else if (event.key === 'Home') next = 0
    else if (event.key === 'End') next = items.length - 1
    if (next === null) return
    event.preventDefault()
    onValueChange(items[next].value)
    refs.current[next]?.focus()
  }

  const activeIndex = items.findIndex((item) => item.value === value)
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={variant === 'slider' ? `relative flex min-w-0 ${className}`.trim() : `flex flex-wrap gap-2 ${className}`.trim()}
    >
      {variant === 'slider' && (
        <span aria-hidden="true" className="range-indicator" style={{ transform: `translateX(${Math.max(0, activeIndex) * 44}px)` }} />
      )}
      {items.map((item, index) => {
        const selected = item.value === value
        const styleClass =
          variant === 'slider'
            ? `relative z-10 min-w-11 w-11 rounded px-2 py-1 text-xs ${selected ? 'text-[var(--accent)]' : 'text-[var(--muted)] hover:text-[var(--text)]'}`
            : `${buttonClassName} ${selected ? activeClassName : inactiveClassName}`
        return (
          <button
            key={item.value}
            ref={(node) => { refs.current[index] = node }}
            type="button"
            role="tab"
            id={`${prefix}-tab-${index}`}
            aria-controls={panelId}
            aria-selected={selected}
            tabIndex={selected ? 0 : -1}
            onKeyDown={(event) => onKeyDown(event, index)}
            onClick={() => onValueChange(item.value)}
            className={styleClass}
          >
            {item.label}
          </button>
        )
      })}
    </div>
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
      ? 'bg-[var(--success-soft)] text-[var(--success)]'
      : tone === 'danger'
        ? 'bg-[var(--error-soft)] text-[var(--error)]'
        : tone === 'warning'
          ? 'bg-[var(--warning-soft)] text-[var(--warning)]'
          : tone === 'info'
            ? 'bg-[var(--info-soft)] text-[var(--info)]'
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

export function Bar({ value, max, label }: { value: number; max: number; label?: string }) {
  const pct = max > 0 ? (value / max) * 100 : 0
  const clamped = Math.min(100, Math.max(0, pct))
  const tone = pct > 100 ? 'var(--danger)' : pct > 70 ? 'var(--warning)' : 'var(--accent)'
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={clamped}
      className="h-2 overflow-hidden rounded bg-[var(--panel-raised)]"
    >
      <div className="h-full rounded" style={{ width: `${clamped}%`, background: tone }} />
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
