/**
 * useToast Hook
 *
 * React hook for subscribing to toast notifications and triggering toasts.
 *
 * Usage:
 * ```tsx
 * const { toasts, showSuccess, showError } = useToast()
 *
 * // Show success toast
 * showSuccess('File saved!', { message: 'Your changes have been saved successfully' })
 *
 * // Show error toast
 * showError('Upload failed', {
 *   message: 'Please try again',
 *   action: { label: 'Retry', onClick: () => retryUpload() }
 * })
 * ```
 */

import {
  dismissAllToasts,
  dismissToast,
  showErrorToast,
  showInfoToast,
  showSuccessToast,
  showToast,
  showWarningToast,
  subscribeToToasts,
  type Toast,
  type ToastOptions,
} from '@/lib/feedback/toastManager'
import { useEffect, useState } from 'react'

export interface UseToastReturn {
  toasts: Toast[]
  showToast: (title: string, options?: ToastOptions) => string
  showSuccess: (title: string, options?: Omit<ToastOptions, 'type'>) => string
  showError: (title: string, options?: Omit<ToastOptions, 'type'>) => string
  showWarning: (title: string, options?: Omit<ToastOptions, 'type'>) => string
  showInfo: (title: string, options?: Omit<ToastOptions, 'type'>) => string
  dismiss: (id: string) => void
  dismissAll: () => void
}

/**
 * Hook to manage toast notifications
 *
 * Subscribes to the toast state and provides convenience methods for
 * showing and dismissing toasts.
 */
export const useToast = (): UseToastReturn => {
  const [toasts, setToasts] = useState<Toast[]>([])

  useEffect(() => {
    // Subscribe to toast state changes
    const unsubscribe = subscribeToToasts((updatedToasts) => {
      setToasts(updatedToasts)
    })

    // Cleanup subscription on unmount
    return unsubscribe
  }, [])

  return {
    toasts,
    showToast,
    showSuccess: showSuccessToast,
    showError: showErrorToast,
    showWarning: showWarningToast,
    showInfo: showInfoToast,
    dismiss: dismissToast,
    dismissAll: dismissAllToasts,
  }
}
