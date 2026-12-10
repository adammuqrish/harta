export function seedBlocked(existingAccounts, args) {
  return existingAccounts > 0 && !args.includes('--force')
}
