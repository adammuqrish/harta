import type { ReactNode } from 'react'

// one repeated motif: a short accent rule before a quiet section name
export default function SectionLabel({ children }: { children: ReactNode }) {
  return (
    <div className="flex items-center gap-2">
      <div className="rule-sm" aria-hidden="true" />
      <span className="text-sm font-medium text-[var(--muted)]">{children}</span>
    </div>
  )
}
