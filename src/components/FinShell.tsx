import { useEffect, useState } from 'react'
import QuickRecord from './QuickRecord'
import { Link, Outlet, useLocation } from 'react-router-dom'
import {
  ChevronDown,
  ChevronLeft,
  Eye,
  Goal,
  LayoutDashboard,
  Plus,
  Receipt,
  TrendingUp,
  Wrench,
} from 'lucide-react'
import { useHarta } from '../data/store'
import { formatMonth, monthOf } from '../lib/months'
import { lastUpdated } from '../lib/networth'
import { fetchGold, isStale } from '../lib/gold'
import { Button, Money, Screen } from './ui'

const MENU = [
  { label: 'Dashboard', to: '/', icon: LayoutDashboard, sub: [] as { label: string; to: string }[] },
  {
    label: 'Expenses & Budget',
    to: '/duit',
    icon: Receipt,
    sub: [{ label: 'Bajet & bil', to: '/bajet' }],
  },
  {
    label: 'Investments',
    to: '/bucket',
    icon: TrendingUp,
    sub: [
      { label: 'Baki bulanan', to: '/update' },
      { label: 'Urus akaun', to: '/accounts' },
      { label: 'Produk', to: '/produk' },
    ],
  },
  { label: 'Financial Goals', to: '/rancang', icon: Goal, sub: [] },
  { label: 'Utilities', to: '/lagi', icon: Wrench, sub: [{ label: 'Tetapan', to: '/settings' }] },
]

const STORE_KEY = 'harta-open-groups'

function initialGroups(): Record<string, boolean> {
  try {
    const saved = sessionStorage.getItem(STORE_KEY)
    if (saved !== null) return JSON.parse(saved) as Record<string, boolean>
  } catch {
    // ignore storage failures
  }
  return Object.fromEntries(MENU.filter((m) => m.sub.length > 0).map((m) => [m.label, true]))
}

export default function FinShell() {
  const { data, dispatch, saveError, conflict, reload } = useHarta()
  const { pathname } = useLocation()
  const [collapsed, setCollapsed] = useState(false)
  const [privateMode, setPrivateMode] = useState(false)
  const [quickOpen, setQuickOpen] = useState(false)
  const [openGroups, setOpenGroups] = useState(initialGroups)

  useEffect(() => {
    if (!isStale(data.settings.goldFetchedAt, new Date())) return
    fetchGold()
      .then(({ goldPerGram, fetchedAt }) =>
        dispatch({ type: 'updateSettings', patch: { goldPerGram, goldFetchedAt: fetchedAt } }),
      )
      .catch(() => {})
  }, [])

  useEffect(() => {
    try {
      sessionStorage.setItem(STORE_KEY, JSON.stringify(openGroups))
    } catch {
      // ignore storage failures
    }
  }, [openGroups])

  const gold = data.settings.goldPerGram
  const month = pathname === '/' ? formatMonth(lastUpdated(data) ?? monthOf(new Date())) : ''

  function isActive(item: (typeof MENU)[number]): boolean {
    return pathname === item.to || item.sub.some((s) => pathname === s.to)
  }

  return (
    <Screen>
      <div className={`flex min-h-screen ${privateMode ? 'money-blur' : ''}`}>
        <aside className={`${collapsed ? 'w-16' : 'w-60'} shrink-0 border-r border-[var(--line)] bg-[var(--panel)] p-3`}>
          <div className="mb-6 flex items-center justify-between">
            {!collapsed && <span className="text-lg font-bold">Harta</span>}
            <button
              type="button"
              aria-label={collapsed ? 'Buka sidebar' : 'Tutup sidebar'}
              onClick={() => setCollapsed((v) => !v)}
              className="rounded p-1 hover:bg-[var(--panel-raised)]"
            >
              <ChevronLeft size={18} className={collapsed ? 'rotate-180' : ''} />
            </button>
          </div>
          <nav className="flex flex-col gap-1">
            {MENU.map((item) => {
              const Icon = item.icon
              const active = isActive(item)
              const open = openGroups[item.label] ?? true
              return (
                <div key={item.label}>
                  <div
                    className={`flex items-center rounded ${
                      active ? 'border-l-2 border-[var(--accent)] bg-[var(--accent)]/10 text-[var(--accent)]' : ''
                    }`}
                  >
                    <Link
                      to={item.to}
                      className={`flex flex-1 items-center gap-2 rounded px-2 py-2 text-sm ${
                        active ? 'text-[var(--accent)]' : 'text-[var(--text)] hover:bg-[var(--panel-raised)]'
                      }`}
                    >
                      <Icon size={18} className="shrink-0" />
                      {!collapsed && <span>{item.label}</span>}
                    </Link>
                    {!collapsed && item.sub.length > 0 && (
                      <button
                        type="button"
                        aria-label={`${open ? 'Tutup' : 'Buka'} submenu ${item.label}`}
                        onClick={() => setOpenGroups((v) => ({ ...v, [item.label]: !open }))}
                        className="px-2 py-2 text-[var(--muted)] hover:text-[var(--accent)]"
                      >
                        <ChevronDown size={14} className={open ? '' : '-rotate-90'} />
                      </button>
                    )}
                  </div>
                  {!collapsed && item.sub.length > 0 && open && (
                    <div className="ml-8 flex flex-col">
                      {item.sub.map((s) => (
                        <Link
                          key={s.to}
                          to={s.to}
                          className={`py-1 text-xs ${
                            pathname === s.to ? 'text-[var(--accent)]' : 'text-[var(--muted)] hover:text-[var(--accent)]'
                          }`}
                        >
                          {s.label}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              )
            })}
          </nav>
        </aside>

        <div className="min-w-0 flex-1">
          <header className="sticky top-0 z-10 flex items-center gap-3 border-b border-[var(--line)] bg-[var(--panel)] px-5 py-3">
            <span className="font-semibold">{pathname === '/' ? 'Dashboard' : 'Harta'}</span>
            {month && <span className="rounded border border-[var(--line)] px-2 py-1 text-xs text-[var(--muted)]">{month}</span>}
            <div className="ml-auto flex items-center gap-2">
              <span data-money className="rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-xs text-amber-300">
                Gold 999: <Money value={gold} />/g
              </span>
              <button
                type="button"
                aria-label={privateMode ? 'Tunjuk angka' : 'Sembunyikan angka'}
                onClick={() => setPrivateMode((v) => !v)}
                className="rounded border border-[var(--line)] p-2 hover:bg-[var(--panel-raised)]"
              >
                <Eye size={16} />
              </button>
              <Button onClick={() => setQuickOpen(true)} size="sm">
                <Plus size={14} /> Quick Record
              </Button>
            </div>
          </header>

          <main className="p-5">
            {saveError && (
              <div className="mb-3 rounded border border-amber-500/40 bg-amber-500/10 p-3 text-sm text-amber-200">
                Data terakhir tak dapat disimpan. Sambungan ke penyimpanan terganggu.
              </div>
            )}
            {conflict && (
              <div className="mb-3 rounded border border-rose-500/40 bg-rose-500/10 p-3 text-sm text-rose-200">
                Data ini telah diubah di tempat lain. Perubahan terakhir awak tak disimpan.
                <button type="button" onClick={() => void reload()} className="ml-2 underline">
                  Muat semula
                </button>
              </div>
            )}
            <Outlet />
          </main>
        </div>
      </div>
      <QuickRecord open={quickOpen} onClose={() => setQuickOpen(false)} />
    </Screen>
  )
}
