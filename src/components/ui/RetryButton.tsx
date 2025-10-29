/**
 * RetryButton Component
 *
 * A button component for retry actions with:
 * - Visual retry count indicator
 * - Loading state during retry
 * - Disabled state when max retries reached
 * - Accessible labels
 * - Consistent styling with design system
 */

interface RetryButtonProps {
  onRetry: () => void | Promise<void>
  currentAttempt?: number
  maxAttempts?: number
  isRetrying?: boolean
  disabled?: boolean
  variant?: 'primary' | 'secondary'
  size?: 'small' | 'medium' | 'large'
  className?: string
}

// Retry icon SVG
const RetryIcon = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
    />
  </svg>
)

// Loading spinner icon
const SpinnerIcon = ({ className }: { className?: string }) => (
  <svg className={`animate-spin ${className}`} fill="none" viewBox="0 0 24 24">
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
)

export const RetryButton = ({
  onRetry,
  currentAttempt = 0,
  maxAttempts = 3,
  isRetrying = false,
  disabled = false,
  variant = 'secondary',
  size = 'medium',
  className = '',
}: RetryButtonProps) => {
  const isMaxRetriesReached = currentAttempt >= maxAttempts
  const isDisabled = disabled || isRetrying || isMaxRetriesReached

  // Size variants
  const sizeClasses = {
    small: 'px-3 py-1.5 text-sm',
    medium: 'px-4 py-2 text-sm',
    large: 'px-6 py-3 text-base',
  }

  // Icon sizes
  const iconSizes = {
    small: 'h-4 w-4',
    medium: 'h-4 w-4',
    large: 'h-5 w-5',
  }

  // Variant styles
  const variantClasses =
    variant === 'primary'
      ? 'bg-synapse-primary text-white hover:bg-synapse-primary-dark disabled:bg-neutral-300 disabled:text-neutral-500'
      : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200 dark:bg-neutral-800 dark:text-neutral-200 dark:hover:bg-neutral-700 disabled:opacity-50'

  const handleClick = async () => {
    if (!isDisabled) {
      await onRetry()
    }
  }

  return (
    <button
      onClick={handleClick}
      disabled={isDisabled}
      className={`
        inline-flex items-center gap-2 rounded-lg font-medium
        transition-colors duration-200
        focus:outline-none focus:ring-2 focus:ring-synapse-primary focus:ring-offset-2
        disabled:cursor-not-allowed
        ${sizeClasses[size]}
        ${variantClasses}
        ${className}
      `}
      aria-label={
        isMaxRetriesReached
          ? 'Maximum retry attempts reached'
          : isRetrying
            ? 'Retrying...'
            : `Retry operation (attempt ${currentAttempt + 1} of ${maxAttempts})`
      }
    >
      {/* Icon */}
      {isRetrying ? (
        <SpinnerIcon className={iconSizes[size]} />
      ) : (
        <RetryIcon className={iconSizes[size]} />
      )}

      {/* Button text */}
      <span>
        {isRetrying
          ? 'Retrying...'
          : isMaxRetriesReached
            ? 'Max Retries Reached'
            : 'Retry'}
      </span>

      {/* Attempt counter */}
      {!isMaxRetriesReached && maxAttempts > 1 && (
        <span className="text-xs opacity-70">
          ({currentAttempt}/{maxAttempts})
        </span>
      )}
    </button>
  )
}
