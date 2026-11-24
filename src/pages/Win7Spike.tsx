import { useEffect, useRef, useState } from 'react'
import type { CSSProperties, PointerEvent as ReactPointerEvent } from 'react'
import { Link } from 'react-router-dom'
import { useHarta } from '../data/store'
import { CATEGORIES, CATEGORY_LABEL } from '../data/labels'
import { accountValue, lastUpdated, monthOverMonth, networthAt } from '../lib/networth'
import { formatMonth } from '../lib/months'
import { formatRM } from '../lib/money'
import '../styles-win7.css'

const MODULES = [
  { to: '/', label: 'Wang Saya' },
  { to: '/update', label: 'Kemas kini baki' },
  { to: '/duit', label: 'Belanja' },
  { to: '/bajet', label: 'Bajet & bil' },
  { to: '/bucket', label: 'Bucket' },
]

const SYSTEM = [
  { to: '/accounts', label: 'Urus akaun' },
  { to: '/settings', label: 'Tetapan' },
  { to: '/lagi', label: 'Semua menu' },
]

export default function Win7Spike() {
  const { data } = useHarta()
  const [visible, setVisible] = useState(true)
  const [maximized, setMaximized] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [pos, setPos] = useState({ x: 40, y: 28 })
  const [size, setSize] = useState({ w: 760, h: 620 })
  const [now, setNow] = useState(new Date())
  const drag = useRef({ active: false, x: 0, y: 0, left: 0, top: 0 })
  const resize = useRef({ active: false, x: 0, y: 0, w: 0, h: 0 })

  useEffect(() => {
    const tick = () => setNow(new Date())
    tick()
    const timer = window.setInterval(tick, 1000)
    return () => window.clearInterval(timer)
  }, [])

  function onTitleDown(event: ReactPointerEvent<HTMLDivElement>) {
    if (maximized) return
    if ((event.target as HTMLElement).closest('button') !== null) return
    drag.current = {
      active: true,
      x: event.clientX,
      y: event.clientY,
      left: pos.x,
      top: pos.y,
    }
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  function onTitleMove(event: ReactPointerEvent<HTMLDivElement>) {
    if (!drag.current.active) return
    const nextX = drag.current.left + event.clientX - drag.current.x
    const nextY = drag.current.top + event.clientY - drag.current.y
    setPos({
      x: Math.max(0, Math.min(nextX, window.innerWidth - 140)),
      y: Math.max(0, Math.min(nextY, window.innerHeight - 80)),
    })
  }

  function onTitleUp() {
    drag.current.active = false
  }

  function onResizeDown(event: ReactPointerEvent<HTMLDivElement>) {
    if (maximized) return
    resize.current = { active: true, x: event.clientX, y: event.clientY, w: size.w, h: size.h }
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  function onResizeMove(event: ReactPointerEvent<HTMLDivElement>) {
    if (!resize.current.active) return
    setSize({
      w: Math.max(360, Math.min(resize.current.w + event.clientX - resize.current.x, window.innerWidth - 20)),
      h: Math.max(280, Math.min(resize.current.h + event.clientY - resize.current.y, window.innerHeight - 60)),
    })
  }

  function onResizeUp() {
    resize.current.active = false
  }

  const month = lastUpdated(data)
  const change = month === null ? null : monthOverMonth(data, month)
  const accounts = month === null ? [] : data.accounts.filter((a) => a.archivedAt === null || month < a.archivedAt)
  const filtered = accounts.filter((a) => a.name.toLowerCase().includes(query.toLowerCase()))

  const clock = now.toLocaleTimeString('ms-MY', { hour: '2-digit', minute: '2-digit' })
  const date = now.toLocaleDateString('ms-MY', { day: '2-digit', month: 'short', year: 'numeric' })

  return (
    <div className="w7-root">
      {visible && (
        <div
          className={`w7-window${maximized ? ' w7-max' : ''}`}
          style={
            {
              '--w7-x': `${pos.x}px`,
              '--w7-y': `${pos.y}px`,
              '--w7-w': `${size.w}px`,
              '--w7-h': `${size.h}px`,
            } as CSSProperties
          }
          role="dialog"
          aria-label="Wang Saya, prototaip Windows 7"
        >
          <div
            className="w7-title"
            onPointerDown={onTitleDown}
            onPointerMove={onTitleMove}
            onPointerUp={onTitleUp}
            onPointerCancel={onTitleUp}
          >
            <div className="w7-title-icon" aria-hidden="true" />
            <span className="w7-title-name">Wang Saya</span>
            <span className="w7-tag">Prototaip</span>
            <div className="w7-controls">
              <button
                type="button"
                className="w7-control"
                aria-label="Minimumkan"
                title="Minimumkan"
                onClick={() => setVisible(false)}
              >
                _
              </button>
              <button
                type="button"
                className="w7-control"
                aria-label="Maksimumkan"
                title="Maksimumkan"
                onClick={() => setMaximized((value) => !value)}
              >
                □
              </button>
              <button
                type="button"
                className="w7-control w7-close"
                aria-label="Tutup"
                title="Tutup"
                onClick={() => setVisible(false)}
              >
                X
              </button>
            </div>
          </div>

          <div className="w7-address">
            <Link className="w7-crumb" to="/" onClick={() => setVisible(false)}>
              Harta
            </Link>
            <span className="w7-sep">{'>'}</span>
            <span className="w7-crumb">Wang Saya</span>
            <input
              className="w7-search"
              aria-label="Cari akaun"
              placeholder="Cari akaun..."
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </div>

          <div className="w7-content">
            <div className="w7-month">{month === null ? '' : formatMonth(month)}</div>
            <h1 className="w7-title-main">Wang saya</h1>
            <div className="w7-rule" aria-hidden="true" />

            {month === null ? (
              <p>
                Belum ada baki. <Link to="/update">Taip baki pertama anda</Link>.
              </p>
            ) : (
              <>
                <div className="w7-total">
                  <div className="w7-label">Jumlah wang saya</div>
                  <div className="w7-amount">{formatRM(networthAt(data, month))}</div>
                  {change !== null && (
                    <div className="w7-change">
                      {change >= 0 ? 'Naik' : 'Turun'} {formatRM(change)} dari bulan lepas
                    </div>
                  )}
                </div>

                <div style={{ margin: '14px 0' }}>
                  <Link className="w7-btn" to="/update" onClick={() => setVisible(false)}>
                    Kemas kini baki
                  </Link>
                </div>

                {CATEGORIES.map((category) => {
                  const rows = filtered.filter((a) => a.category === category)
                  if (rows.length === 0) return null
                  return (
                    <div key={category}>
                      <div className="w7-group-name">{CATEGORY_LABEL[category]}</div>
                      <div>
                        {rows.map((account) => (
                          <div className="w7-row" key={account.id}>
                            <span>{account.name}</span>
                            <span className="w7-num">{formatRM(accountValue(data, account, month))}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )
                })}
              </>
            )}
          </div>

          {!maximized && (
            <div
              className="w7-resize"
              aria-hidden="true"
              onPointerDown={onResizeDown}
              onPointerMove={onResizeMove}
              onPointerUp={onResizeUp}
              onPointerCancel={onResizeUp}
            />
          )}
        </div>
      )}

      {menuOpen && (
        <div className="w7-menu" role="menu" aria-label="Start Menu">
          <div className="w7-menu-left">
            <div className="w7-menu-head">Program</div>
            {MODULES.map((item) => (
              <Link className="w7-menu-item" to={item.to} key={item.to} onClick={() => setMenuOpen(false)}>
                {item.label}
              </Link>
            ))}
          </div>
          <div className="w7-menu-right">
            <div className="w7-user">
              <span className="w7-user-badge">AD</span>
              <span>Akaun saya</span>
            </div>
            <div className="w7-menu-head">Sistem</div>
            {SYSTEM.map((item) => (
              <Link className="w7-menu-item" to={item.to} key={item.to} onClick={() => setMenuOpen(false)}>
                {item.label}
              </Link>
            ))}
          </div>
        </div>
      )}

      <div className="w7-taskbar">
        <button
          type="button"
          className="w7-orb"
          aria-label="Buka Start Menu"
          title="Start"
          onClick={() => setMenuOpen((value) => !value)}
        />
        <button
          type="button"
          className="w7-task"
          onClick={() => setVisible(true)}
          title="Buka semula Wang Saya"
        >
          Wang Saya
        </button>
        {MODULES.slice(1, 4).map((item) => (
          <Link className="w7-task" to={item.to} key={item.to} title={item.label}>
            {item.label}
          </Link>
        ))}
        <div className="w7-tray">
          <span>{clock}</span>
          <span>{date}</span>
          <button
            type="button"
            className="w7-sliver"
            aria-label="Tunjuk desktop"
            title="Tunjuk desktop"
            onClick={() => setVisible(false)}
          />
        </div>
      </div>
    </div>
  )
}
