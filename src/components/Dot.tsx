const DOT_COLOR: Record<string, string> = {
  retirement: 'var(--blue-9)',
  fund: 'var(--jade-9)',
  cash: 'var(--amber-9)',
  debt: 'var(--red-9)',
}

export default function Dot({ category }: { category: string }) {
  return (
    <span
      style={{
        width: 8,
        height: 8,
        borderRadius: '50%',
        background: DOT_COLOR[category] ?? 'var(--gray-9)',
        display: 'inline-block',
        flex: 'none',
      }}
    />
  )
}
