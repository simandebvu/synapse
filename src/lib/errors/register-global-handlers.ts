import { reportError } from '@/lib/errors/report-error'

let handlersRegistered = false

export const registerGlobalErrorHandlers = () => {
  if (handlersRegistered || typeof window === 'undefined') {
    return
  }

  window.addEventListener('error', (event) => {
    reportError({
      error: event.error ?? event.message,
      context: { filename: event.filename, lineno: event.lineno, colno: event.colno },
      source: 'window.error',
    })
  })

  window.addEventListener('unhandledrejection', (event) => {
    reportError({
      error: event.reason,
      source: 'window.unhandledrejection',
    })
  })

  handlersRegistered = true
}
