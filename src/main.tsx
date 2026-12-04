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
import { GameProvider } from './lib/gamectx'

applyMode()
watchSystemMode()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter basename={BASE.replace(/\/$/, '')}>
      <ToastProvider>
        <AuthProvider>
          <GameProvider>
            <FocusProvider>
              <App />
            </FocusProvider>
          </GameProvider>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  </StrictMode>,
)
