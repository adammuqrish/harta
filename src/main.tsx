import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { Theme } from '@radix-ui/themes'
import { Toaster } from 'sonner'
import '@radix-ui/themes/styles.css'
import './styles.css'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Theme appearance="dark" accentColor="jade" grayColor="slate" radius="large" panelBackground="translucent" scaling="110%">
      <BrowserRouter>
        <App />
      </BrowserRouter>
      <Toaster theme="dark" position="bottom-center" />
    </Theme>
  </StrictMode>,
)
