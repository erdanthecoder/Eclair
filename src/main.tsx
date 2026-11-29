import { BASE } from './lib/base'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './index.css'
import App from './App'
import { AuthProvider } from './lib/auth'
import { ToastProvider } from './components/Toast'

import { applyMode, watchSystemMode } from './lib/modes'
import { FocusProvider } from './lib/focus'

applyMode()
watchSystemMode()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter basename={BASE.replace(/\/$/, '')}>
      <ToastProvider>
        <AuthProvider>
          <FocusProvider>
            <App />
          </FocusProvider>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  </StrictMode>,
)
