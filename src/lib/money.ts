const nf = new Intl.NumberFormat('en-MY', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

export function formatRM(n: number): string {
  const digits = nf.format(Math.abs(n))
  return n < 0 ? `\u2212RM ${digits}` : `RM ${digits}`
}
