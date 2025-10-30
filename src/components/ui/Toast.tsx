/**
 * Toast Component
 *
 * Individual toast notification with:
 * - Success, error, warning, and info variants
 * - Auto-dismiss with progress indicator
 * - Manual dismiss button
 * - Optional action button
 * - Smooth animations
 * - Accessibility support (ARIA live regions)
 */

import type { Toast as ToastType } from '@/lib/feedback/toastManager'
import { dismissToast } from '@/lib/feedback/toastManager'
import { useEffect, useState } from 'react'

interface ToastProps {
  toast: ToastType
}

// Toast type configurations with high contrast support
const toastConfig = {
  success: {
    bgColor: 'bg-green-50 dark:bg-green-900/90 forced-colors:bg-[Canvas]',
    borderColor: 'border-green-400 dark:border-green-500 forced-colors:border-[ButtonText]',
    textColor: 'text-green-800 dark:text-green-100 forced-colors:text-[ButtonText]',
    iconBg: 'bg-green-100 dark:bg-green-800 forced-colors:bg-[ButtonFace]',
  },
  error: {
    bgColor: 'bg-red-50 dark:bg-red-900/90 forced-colors:bg-[Canvas]',
    borderColor: 'border-red-400 dark:border-red-500 forced-colors:border-[ButtonText]',
    textColor: 'text-red-800 dark:text-red-100 forced-colors:text-[ButtonText]',
    iconBg: 'bg-red-100 dark:bg-red-800 forced-colors:bg-[ButtonFace]',
  },
  warning: {
    bgColor: 'bg-yellow-50 dark:bg-yellow-900/90 forced-colors:bg-[Canvas]',
    borderColor: 'border-yellow-400 dark:border-yellow-500 forced-colors:border-[ButtonText]',
    textColor: 'text-yellow-800 dark:text-yellow-100 forced-colors:text-[ButtonText]',
    iconBg: 'bg-yellow-100 dark:bg-yellow-800 forced-colors:bg-[ButtonFace]',
  },
  info: {
    bgColor: 'bg-blue-50 dark:bg-blue-900/90 forced-colors:bg-[Canvas]',
    borderColor: 'border-blue-400 dark:border-blue-500 forced-colors:border-[ButtonText]',
    textColor: 'text-blue-800 dark:text-blue-100 forced-colors:text-[ButtonText]',
    iconBg: 'bg-blue-100 dark:bg-blue-800 forced-colors:bg-[ButtonFace]',
  },
}

// Icons as inline SVG components
const CheckCircleIcon = () => (
  <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
  </svg>
)

const ErrorCircleIcon = () => (
  <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" />
  </svg>
)

const WarningIcon = () => (
  <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
  </svg>
)

const InfoIcon = () => (
  <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
  </svg>
)

const CloseIcon = () => (
  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
  </svg>
)

const iconMap = {
  success: CheckCircleIcon,
  error: ErrorCircleIcon,
  warning: WarningIcon,
  info: InfoIcon,
}

export const Toast = ({ toast }: ToastProps) => {
  const [isExiting, setIsExiting] = useState(false)
  const [progress, setProgress] = useState(100)

  const config = toastConfig[toast.type]
  const Icon = iconMap[toast.type]

  // Handle auto-dismiss progress
  useEffect(() => {
    if (toast.duration && toast.duration > 0) {
      const endTime = toast.createdAt + toast.duration

      const updateProgress = () => {
        const now = Date.now()
        const remaining = endTime - now
        const total = toast.duration!
        const currentProgress = Math.max(0, (remaining / total) * 100)

        setProgress(currentProgress)

        if (currentProgress > 0) {
          requestAnimationFrame(updateProgress)
        }
      }

      requestAnimationFrame(updateProgress)
    }
  }, [toast.duration, toast.createdAt])

  const handleDismiss = () => {
    setIsExiting(true)
    // Wait for exit animation before removing from state
    setTimeout(() => {
      dismissToast(toast.id)
    }, 200)
  }

  const handleAction = () => {
    if (toast.action?.onClick) {
      toast.action.onClick()
      handleDismiss()
    }
  }

  return (
    <div
      role="alert"
      aria-live={toast.type === 'error' ? 'assertive' : 'polite'}
      aria-atomic="true"
      className={`
        pointer-events-auto flex w-full max-w-md flex-col gap-2 rounded-xl border-2 p-4 shadow-xl backdrop-blur-sm
        transition-all duration-200 ease-in-out
        ${config.bgColor} ${config.borderColor}
        ${isExiting ? 'translate-x-full opacity-0' : 'translate-x-0 opacity-100'}
      `}
    >
      <div className="flex items-start gap-3">
        {/* Icon */}
        <div className={`flex-shrink-0 rounded-lg p-1.5 ${config.iconBg} ${config.textColor}`}>
          <Icon />
        </div>

        {/* Content */}
        <div className="flex-1 space-y-1">
          <p className={`text-sm font-semibold ${config.textColor}`}>
            {toast.title}
          </p>
          {toast.message && (
            <p className="text-sm text-neutral-600 dark:text-neutral-300 forced-colors:text-[ButtonText]">
              {toast.message}
            </p>
          )}
        </div>

        {/* Dismiss button */}
        {toast.dismissible && (
          <button
            onClick={handleDismiss}
            className="flex-shrink-0 rounded-lg p-1 text-neutral-500 transition-colors hover:bg-neutral-200/50 hover:text-neutral-700 dark:text-neutral-400 dark:hover:bg-neutral-700/50 dark:hover:text-neutral-200 forced-colors:border forced-colors:border-[ButtonText] forced-colors:text-[ButtonText]"
            aria-label="Dismiss notification"
          >
            <CloseIcon />
          </button>
        )}
      </div>

      {/* Action button */}
      {toast.action && (
        <div className="ml-9">
          <button
            onClick={handleAction}
            className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${config.textColor} hover:bg-neutral-200/50 dark:hover:bg-neutral-700/50 forced-colors:border forced-colors:border-[ButtonText] forced-colors:text-[ButtonText]`}
          >
            {toast.action.label}
          </button>
        </div>
      )}

      {/* Progress bar */}
      {toast.duration && toast.duration > 0 && (
        <div className="ml-9 h-1 overflow-hidden rounded-full bg-neutral-200 dark:bg-neutral-700 forced-colors:bg-[ButtonFace] forced-colors:border forced-colors:border-[ButtonText]">
          <div
            className={`h-full transition-all duration-100 ease-linear ${config.textColor} opacity-60 forced-colors:bg-[Highlight] forced-colors:opacity-100`}
            style={{ width: `${progress}%` }}
          />
        </div>
      )}
    </div>
  )
}
