import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from '@/App'
import { injectChromeAiOriginTrial } from '@/lib/chrome-ai/origin-trial'
import { registerGlobalErrorHandlers } from '@/lib/errors/register-global-handlers'
import './index.css'

const registerServiceWorker = () => {
  if (!('serviceWorker' in navigator) || !import.meta.env.PROD) {
    return
  }

  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/service-worker.js').catch((error) => {
      console.error('Service worker registration failed', error)
    })
  })
}

injectChromeAiOriginTrial()
registerGlobalErrorHandlers()
registerServiceWorker()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
