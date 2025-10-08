type ErrorSeverity = 'info' | 'warning' | 'error'

export type ErrorReport = {
  error: unknown
  context?: Record<string, unknown>
  severity?: ErrorSeverity
  source?: string
}

type ErrorListener = (report: ErrorReport) => void

const listeners = new Set<ErrorListener>()

export const subscribeToErrors = (listener: ErrorListener) => {
  listeners.add(listener)

  return () => {
    listeners.delete(listener)
  }
}

export const reportError = (report: ErrorReport) => {
  const payload: ErrorReport = {
    severity: 'error',
    source: 'unknown',
    ...report,
  }

  if (payload.severity === 'error') {
    console.error('[synapse:error]', payload)
  } else if (payload.severity === 'warning') {
    console.warn('[synapse:warn]', payload)
  } else {
    console.info('[synapse:info]', payload)
  }

  listeners.forEach((listener) => listener(payload))
}
