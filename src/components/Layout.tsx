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
    <div className="wrap">
      <nav>
        <span className="brand">Harta</span>
        <NavLink to="/" end>
          Papan Pemuka
        </NavLink>
        <NavLink to="/update">Isi Cepat</NavLink>
        <NavLink to="/accounts">Akaun</NavLink>
        <NavLink to="/settings">Tetapan</NavLink>
      </nav>
      {saveError && (
        <div className="banner">
          Data terakhir tak dapat disimpan ke database. Jangan tutup app. Kalau berterusan, pastikan
          MySQL dan API masih hidup.
        </div>
      )}
      <Outlet />
    </div>
  )
}
