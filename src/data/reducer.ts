import type { Account, Goal, HartaData, Settings } from './types'

export type Action =
  | { type: 'setBalance'; accountId: string; month: string; amount: number }
  | { type: 'addAccount'; account: Account }
  | { type: 'updateAccount'; account: Account }
  | { type: 'archiveAccount'; id: string; month: string }
  | { type: 'updateSettings'; patch: Partial<Settings> }
  | { type: 'addGoal'; goal: Goal }
  | { type: 'removeGoal'; id: string }
  | { type: 'replaceAll'; data: HartaData }

export function reduceHarta(data: HartaData, action: Action): HartaData {
  switch (action.type) {
    case 'setBalance': {
      const balances = data.balances.filter(
        (b) => !(b.accountId === action.accountId && b.month === action.month),
      )
      return {
        ...data,
        balances: [
          ...balances,
          { accountId: action.accountId, month: action.month, amount: action.amount },
        ],
      }
    }
    case 'addAccount':
      return { ...data, accounts: [...data.accounts, action.account] }
    case 'updateAccount':
      return {
        ...data,
        accounts: data.accounts.map((a) => (a.id === action.account.id ? action.account : a)),
      }
    case 'archiveAccount':
      return {
        ...data,
        accounts: data.accounts.map((a) =>
          a.id === action.id ? { ...a, archivedAt: action.month } : a,
        ),
      }
    case 'updateSettings':
      return { ...data, settings: { ...data.settings, ...action.patch } }
    case 'addGoal':
      return { ...data, goals: [...data.goals, action.goal] }
    case 'removeGoal':
      return { ...data, goals: data.goals.filter((g) => g.id !== action.id) }
    case 'replaceAll':
      return action.data
  }
}
