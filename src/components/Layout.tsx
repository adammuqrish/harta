import { useEffect } from 'react'
import { Link, Outlet, useLocation } from 'react-router-dom'
import { Badge, Box, Callout, Flex, TabNav, Text } from '@radix-ui/themes'
import { fetchGold, isStale } from '../lib/gold'
import { useHarta } from '../data/store'

const TABS = [
  { to: '/', label: 'Utama' },
  { to: '/update', label: 'Isi' },
  { to: '/duit', label: 'Duit' },
  { to: '/accounts', label: 'Akaun' },
  { to: '/rancang', label: 'Rancang' },
  { to: '/settings', label: 'Tetapan' },
]

export default function Layout() {
  const { data, dispatch, saveError, lastSavedAt } = useHarta()
  const { pathname } = useLocation()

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
    <Box className="page">
      <Flex justify="between" align="center" mb="4">
        <Text size="4" weight="bold">
          Harta
        </Text>
        <Flex gap="3" align="center">
          {lastSavedAt !== null && !saveError && (
            <Badge color="jade" variant="soft" size="1">
              Disimpan
            </Badge>
          )}
          <Text size="1" color="gray">
            AD
          </Text>
        </Flex>
      </Flex>

      {saveError && (
        <Callout.Root color="amber" mb="3">
          <Callout.Text>
            Data terakhir tak dapat disimpan ke database. Pastikan MySQL dan API masih hidup.
          </Callout.Text>
        </Callout.Root>
      )}

      <Outlet />

      <TabNav.Root className="bottom-nav" size="1" justify="center">
        {TABS.map((tab) => (
          <TabNav.Link key={tab.to} asChild active={pathname === tab.to}>
            <Link to={tab.to}>{tab.label}</Link>
          </TabNav.Link>
        ))}
      </TabNav.Root>
    </Box>
  )
}
