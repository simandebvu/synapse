import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from '@/App'
import { injectChromeAiOriginTrial } from '@/lib/chrome-ai/origin-trial'
import { registerGlobalErrorHandlers } from '@/lib/errors/register-global-handlers'
import './index.css'

injectChromeAiOriginTrial()
registerGlobalErrorHandlers()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
