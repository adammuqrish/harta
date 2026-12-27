export function parseAmount(raw: string): number | null {
  let cleaned = raw.trim().replace(/^([+-])?\s*RM\s*/i, '$1')
  cleaned = cleaned.replace(/[,\s]/g, '')
  if (!/^[+-]?\d+(\.\d+)?$/.test(cleaned)) return null
  const value = Number(cleaned)
  if (!Number.isFinite(value)) return null
  return Math.abs(value)
}
