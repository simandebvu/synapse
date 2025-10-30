/**
 * ErrorStateWithRetry Component
 *
 * A reusable component for displaying error states with retry functionality.
 * Combines error display with RetryButton for a consistent error recovery UX.
 *
 * Features:
 * - Error message display
 * - Retry button with attempt tracking
 * - Optional action buttons
 * - Consistent styling
 * - Accessibility support
 *
 * Usage:
 * ```tsx
 * <ErrorStateWithRetry
 *   error={error}
 *   onRetry={handleRetry}
 *   currentAttempt={2}
 *   maxAttempts={3}
 *   isRetrying={isLoading}
 * />
 * ```
 */

import { RetryButton } from '@/components/ui/RetryButton'
import { getErrorMessage } from '@/lib/chrome-ai/errors/errorGuards'

export interface ErrorStateWithRetryProps {
  error: Error | unknown
  onRetry: () => void | Promise<void>
  currentAttempt?: number
  maxAttempts?: number
  isRetrying?: boolean
  title?: string
  showErrorDetails?: boolean
  className?: string
  actions?: React.ReactNode
}

// Error icon SVG
const ErrorIcon = () => (
  <svg className="h-12 w-12" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={1.5}
      d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
    />
  </svg>
)

export const ErrorStateWithRetry = ({
  error,
  onRetry,
  currentAttempt = 0,
  maxAttempts = 3,
  isRetrying = false,
  title = 'Something went wrong',
  showErrorDetails = true,
  className = '',
  actions,
}: ErrorStateWithRetryProps) => {
  // Get user-friendly error message
  const errorMessage = getErrorMessage(error)

  // Get technical error details if available
  const technicalDetails = error instanceof Error ? error.message : String(error)

  return (
    <div
      className={`flex flex-col items-center justify-center gap-6 rounded-2xl border border-red-200 bg-red-50/50 p-8 text-center dark:border-red-800/30 dark:bg-red-900/10 ${className}`}
      role="alert"
      aria-live="assertive"
    >
      {/* Error Icon */}
      <div className="text-red-500 dark:text-red-400">
        <ErrorIcon />
      </div>

      {/* Error Content */}
      <div className="space-y-2">
        <h3 className="text-lg font-semibold text-red-900 dark:text-red-200">{title}</h3>

        {showErrorDetails && (
          <div className="space-y-1">
            <p className="text-sm text-red-700 dark:text-red-300">{errorMessage}</p>

            {/* Technical details (collapsed by default) */}
            {technicalDetails && technicalDetails !== errorMessage && (
              <details className="mt-2">
                <summary className="cursor-pointer text-xs text-red-600 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300">
                  View technical details
                </summary>
                <p className="mt-2 rounded-lg bg-red-100 p-3 text-left text-xs font-mono text-red-800 dark:bg-red-900/30 dark:text-red-200">
                  {technicalDetails}
                </p>
              </details>
            )}
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="flex flex-wrap items-center justify-center gap-3">
        <RetryButton
          onRetry={onRetry}
          currentAttempt={currentAttempt}
          maxAttempts={maxAttempts}
          isRetrying={isRetrying}
          variant="primary"
          size="medium"
        />

        {actions}
      </div>

      {/* Helper text */}
      {currentAttempt >= maxAttempts && (
        <p className="text-xs text-red-600 dark:text-red-400">
          If this problem persists, please try refreshing the page or contact support.
        </p>
      )}
    </div>
  )
}
