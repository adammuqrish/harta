export function seedBlocked({ accounts, transactions }, args) {
  return (accounts > 0 || transactions > 0) && !args.includes('--force')
}
