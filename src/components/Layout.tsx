import { useEffect } from 'react'
import { Link, Outlet, useLocation } from 'react-router-dom'
import { Box, Button, Callout, Flex, TabNav, Text } from '@radix-ui/themes'
import { fetchGold, isStale } from '../lib/gold'
import { useHarta } from '../data/store'

const TABS = [
  { to: '/', label: 'Wang Saya' },
  { to: '/update', label: 'Kemas kini' },
  { to: '/duit', label: 'Belanja' },
  { to: '/lagi', label: 'Lagi' },
]

export default function Layout() {
  const { data, dispatch, saveError, conflict, reload } = useHarta()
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
        <Text size="5" weight="bold">
          Harta
        </Text>
      </Flex>

      {saveError && (
        <Callout.Root color="amber" mb="3">
          <Callout.Text>
            Data terakhir tak dapat disimpan ke database. Pastikan MySQL dan API masih hidup.
          </Callout.Text>
        </Callout.Root>
      )}

      {conflict && (
        <Callout.Root color="red" mb="3">
          <Callout.Text>
            <Text as="p" size="2" m="0">
              Data ini telah diubah di tempat lain. Perubahan terakhir awak tidak disimpan.
            </Text>
            <Flex mt="2">
              <Button size="1" onClick={() => void reload()}>
                Muat semula
              </Button>
            </Flex>
          </Callout.Text>
        </Callout.Root>
      )}

      <Outlet />

      <TabNav.Root className="bottom-nav" size="2" justify="center">
        {TABS.map((tab) => (
          <TabNav.Link
            key={tab.to}
            asChild
            active={
              pathname === tab.to ||
              (tab.to === '/lagi' &&
                ['/accounts', '/produk', '/rancang', '/settings', '/bajet'].includes(pathname))
            }
          >
            <Link to={tab.to}>{tab.label}</Link>
          </TabNav.Link>
        ))}
      </TabNav.Root>
    </Box>
  )
}
