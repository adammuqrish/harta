import { useEffect } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import { fetchGold, isStale } from '../lib/gold'
import { useHarta } from '../data/store'

export default function Layout() {
  const { data, dispatch, saveError } = useHarta()

  useEffect(() => {
    if (!isStale(data.settings.goldFetchedAt, new Date())) return
    fetchGold()
      .then(({ goldPerGram, fetchedAt }) =>
        dispatch({ type: 'updateSettings', patch: { goldPerGram, goldFetchedAt: fetchedAt } }),
      )
      // gold price is a nicety; a failed fetch must never block the app
      .catch(() => {})
  }, [])

  return (
    <div className="app">
      <div className="topbar">
        <span className="logo">Harta</span>
        <span className="avatar">AD</span>
      </div>

      {saveError && (
        <div className="banner">
          Data terakhir tak dapat disimpan ke database. Pastikan MySQL dan API masih hidup.
        </div>
      )}

      <Outlet />

      <nav className="tabs">
        <NavLink to="/" end>
          Utama
        </NavLink>
        <NavLink to="/update">Isi</NavLink>
        <NavLink to="/duit">Duit</NavLink>
        <NavLink to="/accounts">Akaun</NavLink>
        <NavLink to="/rancang">Rancang</NavLink>
        <NavLink to="/settings">Tetapan</NavLink>
      </nav>
    </div>
  )
}
