const nf = new Intl.NumberFormat('en-MY', { maximumFractionDigits: 0 })

export function formatRM(n: number): string {
  const rounded = Math.round(n)
  const digits = nf.format(Math.abs(rounded))
  return rounded < 0 ? `\u2212RM ${digits}` : `RM ${digits}`
}
