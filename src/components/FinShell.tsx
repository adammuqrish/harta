import { useEffect, useState } from 'react'
import { Dialog } from './dialog'
import QuickRecord from './QuickRecord'
import BackupBanner from './BackupBanner'
import { Link, Outlet, useLocation } from 'react-router-dom'
import {
  ChevronDown,
  ChevronLeft,
  Eye,
  Goal,
  LayoutDashboard,
  Menu,
  Plus,
  Receipt,
  Settings,
  TrendingUp,
} from 'lucide-react'
import { useHarta } from '../data/store'
import { formatMonth, monthOf } from '../lib/months'
import { lastUpdated } from '../lib/networth'
import { fetchGold, isStale } from '../lib/gold'
import { Button, Money, Screen } from './ui'

const MENU = [
  { label: 'Papan Pemuka', to: '/', icon: LayoutDashboard, sub: [] as { label: string; to: string }[] },
  {
    label: 'Belanja & Bajet',
    to: '/duit',
    icon: Receipt,
    sub: [{ label: 'Bajet & bil', to: '/bajet' }],
  },
  {
    label: 'Pelaburan',
    to: '/bucket',
    icon: TrendingUp,
    sub: [
      { label: 'Baki bulanan', to: '/update' },
      { label: 'Urus akaun', to: '/accounts' },
      { label: 'Produk', to: '/produk' },
    ],
  },
  { label: 'Matlamat Kewangan', to: '/rancang', icon: Goal, sub: [] },
  { label: 'Tetapan', to: '/settings', icon: Settings, sub: [] },
]

const STORE_KEY = 'harta-open-groups'
type MenuItem = (typeof MENU)[number]

function initialGroups(): Record<string, boolean> {
  try {
    const saved = sessionStorage.getItem(STORE_KEY)
    if (saved !== null) return JSON.parse(saved) as Record<string, boolean>
  } catch {
    // ignore storage failures
  }
  return Object.fromEntries(MENU.filter((item) => item.sub.length > 0).map((item) => [item.label, true]))
}

function isActive(pathname: string, item: MenuItem): boolean {
  return pathname === item.to || item.sub.some((sub) => pathname === sub.to)
}

function SidebarHeader({
  collapsed,
  mobile,
  onToggle,
}: {
  collapsed: boolean
  mobile: boolean
  onToggle: () => void
}) {
  return (
    <div className="mb-6 flex items-center justify-between">
      {mobile || !collapsed ? <span className="text-lg font-bold">Harta</span> : null}
      <button
        type="button"
        aria-label={mobile ? 'Tutup menu' : collapsed ? 'Buka sidebar' : 'Tutup sidebar'}
        aria-expanded={mobile ? true : !collapsed}
        onClick={onToggle}
        className="flex min-h-11 min-w-11 items-center justify-center rounded hover:bg-[var(--panel-raised)]"
      >
        <ChevronLeft size={18} className={collapsed && !mobile ? 'rotate-180' : ''} />
      </button>
    </div>
  )
}

function MenuLinks({ showLabels, onNavigate }: { showLabels: boolean; onNavigate?: () => void }) {
  const { pathname } = useLocation()
  const [openGroups, setOpenGroups] = useState(initialGroups)

  useEffect(() => {
    try {
      sessionStorage.setItem(STORE_KEY, JSON.stringify(openGroups))
    } catch {
      // ignore storage failures
    }
  }, [openGroups])

  return (
    <nav
      className="flex flex-col gap-1"
      onClick={(event) => {
        if (onNavigate && (event.target as Element).closest('a')) onNavigate()
      }}
    >
      {MENU.map((item) => {
        const Icon = item.icon
        const active = isActive(pathname, item)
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
                aria-label={item.label}
                className={`flex min-h-11 flex-1 items-center gap-2 rounded px-2 py-2 text-sm ${
                  active ? 'text-[var(--accent)]' : 'text-[var(--text)] hover:bg-[var(--panel-raised)]'
                }`}
              >
                <Icon size={18} className="shrink-0" />
                {showLabels && <span>{item.label}</span>}
              </Link>
              {showLabels && item.sub.length > 0 && (
                <button
                  type="button"
                  aria-label={`${open ? 'Tutup' : 'Buka'} submenu ${item.label}`}
                  aria-expanded={open}
                  onClick={() => setOpenGroups((current) => ({ ...current, [item.label]: !open }))}
                  className="flex min-h-11 min-w-11 items-center justify-center text-[var(--muted)] hover:text-[var(--accent)]"
                >
                  <ChevronDown size={14} className={open ? '' : '-rotate-90'} />
                </button>
              )}
            </div>
            {showLabels && item.sub.length > 0 && open && (
              <div className="ml-8 flex flex-col">
                {item.sub.map((sub) => (
                  <Link
                    key={sub.to}
                    to={sub.to}
                    className={`inline-flex min-h-11 items-center py-1 text-xs ${
                      pathname === sub.to ? 'text-[var(--accent)]' : 'text-[var(--muted)] hover:text-[var(--accent)]'
                    }`}
                  >
                    {sub.label}
                  </Link>
                ))}
              </div>
            )}
          </div>
        )
      })}
    </nav>
  )
}

export default function FinShell() {
  const { data, dispatch, saveError, conflict, pending, reload } = useHarta()
  const { pathname } = useLocation()
  const [collapsed, setCollapsed] = useState(false)
  const [drawerPath, setDrawerPath] = useState<string | null>(null)
  const mobileOpen = drawerPath === pathname
  const [privateMode, setPrivateMode] = useState(false)
  const [quickOpen, setQuickOpen] = useState(false)

  useEffect(() => {
    if (!isStale(data.settings.goldFetchedAt, new Date())) return
    fetchGold()
      .then(({ goldPerGram, fetchedAt }) =>
        dispatch({ type: 'updateSettings', patch: { goldPerGram, goldFetchedAt: fetchedAt } }),
      )
      .catch(() => {})
  }, [])

  useEffect(() => {
    const closeOnDesktop = () => {
      if (window.innerWidth >= 768) setDrawerPath(null)
    }
    window.addEventListener('resize', closeOnDesktop)
    return () => window.removeEventListener('resize', closeOnDesktop)
  }, [])

  const gold = data.settings.goldPerGram
  const month = pathname === '/' ? formatMonth(lastUpdated(data) ?? monthOf(new Date())) : ''

  return (
    <Screen>
      <div className={`flex min-h-screen ${privateMode ? 'money-blur' : ''}`}>
        <aside
          className={`hidden shrink-0 flex-col overflow-y-auto border-r border-[var(--line)] bg-[var(--panel)] p-3 md:flex ${
            collapsed ? 'md:w-16' : 'md:w-60'
          }`}
        >
          <SidebarHeader collapsed={collapsed} mobile={false} onToggle={() => setCollapsed((value) => !value)} />
          <MenuLinks showLabels={!collapsed} />
        </aside>

        <div className="min-w-0 flex-1">
          <header className="sticky top-0 z-10 flex flex-wrap items-center gap-3 border-b border-[var(--line)] bg-[var(--panel)] px-4 py-3 sm:px-5">
            <Dialog.Root open={mobileOpen} onOpenChange={(open) => setDrawerPath(open ? pathname : null)}>
              <Dialog.Trigger asChild>
                <button
                  type="button"
                  aria-label="Buka menu"
                  className="flex min-h-11 min-w-11 items-center justify-center rounded hover:bg-[var(--panel-raised)] md:hidden"
                >
                  <Menu size={18} />
                </button>
              </Dialog.Trigger>
              <Dialog.Content
                asChild
                aria-label="Menu navigasi"
                className="mobile-nav-drawer !fixed inset-y-0 left-0 z-40 flex flex-col overflow-y-auto border-r border-[var(--line)] md:hidden"
              >
                <aside>
                  <Dialog.Title className="sr-only">Menu navigasi</Dialog.Title>
                  <SidebarHeader collapsed={false} mobile onToggle={() => setDrawerPath(null)} />
                  <MenuLinks showLabels onNavigate={() => setDrawerPath(null)} />
                </aside>
              </Dialog.Content>
            </Dialog.Root>
            <span className="font-semibold">{pathname === '/' ? 'Papan Pemuka' : 'Harta'}</span>
            {month && <span className="ui-badge inline-flex border border-[var(--line)] text-[var(--muted)]">{month}</span>}
            <div aria-live="polite">
              {(pending || (!saveError && !conflict)) && (
                <span className="ui-badge inline-flex border border-[var(--line)] text-[var(--muted)]">
                  {pending ? 'Menyimpan...' : 'Disimpan'}
                </span>
              )}
            </div>
            <div className="ml-auto flex min-w-0 max-w-full flex-wrap items-center justify-end gap-2">
              <span data-money className="ui-badge hidden border border-amber-500/30 bg-amber-500/10 text-amber-300 md:inline-flex">
                Gold 999: <Money value={gold} />/g
              </span>
              <button
                type="button"
                aria-label={privateMode ? 'Tunjuk angka' : 'Sembunyikan angka'}
                onClick={() => setPrivateMode((value) => !value)}
                className="flex min-h-11 min-w-11 items-center justify-center rounded border border-[var(--line)] hover:bg-[var(--panel-raised)]"
              >
                <Eye size={16} />
              </button>
              <Button onClick={() => setQuickOpen(true)} size="sm" ariaLabel="Rekod Pantas" className="min-w-11">
                <Plus size={14} /> <span className="hidden md:inline">Rekod Pantas</span>
              </Button>
            </div>
          </header>

          <main className="p-4 sm:p-5">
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
            <BackupBanner />
            <Outlet />
          </main>
        </div>
      </div>
      <QuickRecord open={quickOpen} onClose={() => setQuickOpen(false)} />
    </Screen>
  )
}
