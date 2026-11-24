import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { Theme } from '@radix-ui/themes'
import { Toaster } from 'sonner'
import '@radix-ui/themes/styles.css'
import './styles.css'
import './index.css'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Theme appearance="light" accentColor="blue" grayColor="slate" radius="medium" panelBackground="solid" scaling="110%">
      <BrowserRouter>
        <App />
      </BrowserRouter>
      <Toaster theme="light" position="bottom-center" />
    </Theme>
  </StrictMode>,
)
