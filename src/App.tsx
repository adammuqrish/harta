import { useEffect } from 'react'
import { Route, Routes } from 'react-router-dom'
import { Box, Button, Callout, Flex, Text } from '@radix-ui/themes'
import Layout from './components/Layout'
import Dashboard from './pages/Dashboard'
import Update from './pages/Update'
import Accounts from './pages/Accounts'
import Settings from './pages/Settings'
import Plan from './pages/Plan'
import Money from './pages/Money'
import Products from './pages/Products'
import More from './pages/More'
import Budget from './pages/Budget'
import Bucket from './pages/Bucket'
import Win7Spike from './pages/Win7Spike'
import { useHarta } from './data/store'

export default function App() {
  const { status, reload } = useHarta()

  useEffect(() => {
    void useHarta.getState().reload()
  }, [])

  if (status === 'loading') {
    return (
      <Box className="page">
        <Text color="gray">Memuatkan data...</Text>
      </Box>
    )
  }

  if (status === 'error') {
    return (
      <Box className="page">
        <Callout.Root color="red">
          <Callout.Text>
            <Text weight="bold">Tak dapat sambung ke penyimpanan data.</Text>
            <Text as="p" size="2">
              Semak sambungan, kemudian cuba lagi.
            </Text>
            <Flex mt="2">
              <Button onClick={reload}>Cuba lagi</Button>
            </Flex>
          </Callout.Text>
        </Callout.Root>
      </Box>
    )
  }

  return (
    <Routes>
      <Route path="win7" element={<Win7Spike />} />
      <Route element={<Layout />}>
        <Route index element={<Dashboard />} />
        <Route path="update" element={<Update />} />
        <Route path="accounts" element={<Accounts />} />
        <Route path="rancang" element={<Plan />} />
        <Route path="duit" element={<Money />} />
        <Route path="bajet" element={<Budget />} />
        <Route path="bucket" element={<Bucket />} />
        <Route path="lagi" element={<More />} />
        <Route path="produk" element={<Products />} />
        <Route path="settings" element={<Settings />} />
      </Route>
    </Routes>
  )
}
