import { useEffect, useState } from 'react'

export type ProcessingStatus =
  | 'idle'
  | 'validating'
  | 'initializing'
  | 'processing'
  | 'success'
  | 'error'

interface StatusIndicatorProps {
  status: ProcessingStatus
  message?: string
  elapsedTime?: number
}

export const StatusIndicator = ({ status, message, elapsedTime }: StatusIndicatorProps) => {
  const [dots, setDots] = useState('')

  // Animate dots for loading states
  useEffect(() => {
    if (status === 'validating' || status === 'initializing' || status === 'processing') {
      const interval = setInterval(() => {
        setDots((prev) => {
          if (prev.length >= 3) return ''
          return prev + '.'
        })
      }, 500)

      return () => clearInterval(interval)
    }
  }, [status])

  const statusConfig = {
    idle: {
      icon: null,
      color: 'text-neutral-600',
      bgColor: 'bg-neutral-100',
      text: 'Ready to process',
    },
    validating: {
      icon: 'spinner',
      color: 'text-primary-600',
      bgColor: 'bg-primary-50',
      text: `Validating${dots}`,
    },
    initializing: {
      icon: 'spinner',
      color: 'text-primary-600',
      bgColor: 'bg-primary-50',
      text: `Initializing AI${dots}`,
    },
    processing: {
      icon: 'spinner',
      color: 'text-primary-600',
      bgColor: 'bg-primary-50',
      text: `Processing${dots}`,
    },
    success: {
      icon: 'check',
      color: 'text-green-600',
      bgColor: 'bg-green-50',
      text: 'Processing complete',
    },
    error: {
      icon: 'error',
      color: 'text-red-600',
      bgColor: 'bg-red-50',
      text: 'Processing failed',
    },
  }

  const config = statusConfig[status]
  const displayMessage = message || config.text

  if (status === 'idle') {
    return null
  }

  return (
    <div
      className={`flex items-center gap-3 rounded-xl border border-neutral-200 px-4 py-3 ${config.bgColor}`}
      role="status"
      aria-live="polite"
      aria-atomic="true"
    >
      {/* Icon */}
      {config.icon === 'spinner' && (
        <svg
          className={`h-5 w-5 animate-spin ${config.color}`}
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <circle
            className="opacity-25"
            cx="12"
            cy="12"
            r="10"
            stroke="currentColor"
            strokeWidth="4"
          />
          <path
            className="opacity-75"
            fill="currentColor"
            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
          />
        </svg>
      )}

      {config.icon === 'check' && (
        <svg
          className={`h-5 w-5 ${config.color}`}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
          />
        </svg>
      )}

      {config.icon === 'error' && (
        <svg
          className={`h-5 w-5 ${config.color}`}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z"
          />
        </svg>
      )}

      {/* Status text */}
      <div className="flex flex-1 items-center justify-between gap-4">
        <span className={`text-sm font-medium ${config.color}`}>{displayMessage}</span>

        {/* Elapsed time */}
        {elapsedTime !== undefined && elapsedTime > 0 && (
          <span className="text-xs text-neutral-500">
            {elapsedTime < 1000
              ? `${elapsedTime}ms`
              : `${(elapsedTime / 1000).toFixed(1)}s`}
          </span>
        )}
      </div>
    </div>
  )
}
