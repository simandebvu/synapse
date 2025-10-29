/**
 * ErrorToastIntegration Component
 *
 * Integrates the error reporting system with toast notifications.
 * Subscribes to errors and automatically shows toast notifications for them.
 *
 * This component should be rendered once at the app level (in App.tsx).
 */

import { showErrorToast, showInfoToast, showWarningToast } from '@/lib/feedback/toastManager'
import { subscribeToErrors, type ErrorReport } from '@/lib/errors/report-error'
import { getErrorMessage } from '@/lib/chrome-ai/errors/errorGuards'
import { useEffect } from 'react'

/**
 * Get a user-friendly error message from an error object
 */
const getUserFriendlyMessage = (error: unknown): { title: string; message?: string } => {
  // Try to get error message using the existing error messages utility
  const errorMessage = getErrorMessage(error)

  if (errorMessage && errorMessage !== 'An unexpected error occurred') {
    return {
      title: 'Operation Failed',
      message: errorMessage,
    }
  }

  // Fallback to extracting message from error object
  if (error instanceof Error) {
    return {
      title: error.name || 'Error',
      message: error.message,
    }
  }

  if (typeof error === 'string') {
    return {
      title: 'Error',
      message: error,
    }
  }

  return {
    title: 'An unexpected error occurred',
    message: 'Please try again or contact support if the problem persists.',
  }
}

export const ErrorToastIntegration = () => {
  useEffect(() => {
    const unsubscribe = subscribeToErrors((report: ErrorReport) => {
      const { error, severity } = report

      // Get user-friendly error message
      const { title, message } = getUserFriendlyMessage(error)

      // Show appropriate toast based on severity
      switch (severity) {
        case 'error':
          showErrorToast(title, {
            message,
            duration: 7000, // Longer duration for errors
          })
          break

        case 'warning':
          showWarningToast(title, {
            message,
            duration: 6000,
          })
          break

        case 'info':
          showInfoToast(title, {
            message,
            duration: 5000,
          })
          break
      }
    })

    return unsubscribe
  }, [])

  // This component doesn't render anything
  return null
}
