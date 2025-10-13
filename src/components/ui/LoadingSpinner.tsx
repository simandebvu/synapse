/**
 * Loading Spinner Component
 * Provides visual feedback for loading states
 */

export interface LoadingSpinnerProps {
  /**
   * Size of the spinner
   * @default 'md'
   */
  size?: 'sm' | 'md' | 'lg' | 'xl'

  /**
   * Color variant
   * @default 'primary'
   */
  variant?: 'primary' | 'neutral' | 'white'

  /**
   * Optional label to show below spinner
   */
  label?: string

  /**
   * Center spinner in container
   * @default false
   */
  center?: boolean

  /**
   * Show as inline element
   * @default false
   */
  inline?: boolean
}

const sizeClasses = {
  sm: 'h-4 w-4 border-2',
  md: 'h-6 w-6 border-2',
  lg: 'h-8 w-8 border-3',
  xl: 'h-12 w-12 border-4',
}

const variantClasses = {
  primary: 'border-primary-200 border-t-primary-600',
  neutral: 'border-neutral-200 border-t-neutral-600',
  white: 'border-white/20 border-t-white',
}

const labelSizeClasses = {
  sm: 'text-xs',
  md: 'text-sm',
  lg: 'text-base',
  xl: 'text-lg',
}

export const LoadingSpinner = ({
  size = 'md',
  variant = 'primary',
  label,
  center = false,
  inline = false,
}: LoadingSpinnerProps) => {
  const spinnerElement = (
    <>
      <div
        className={`animate-spin rounded-full ${sizeClasses[size]} ${variantClasses[variant]}`}
        role="status"
        aria-label="Loading"
      />
      {label && (
        <p
          className={`mt-2 font-medium text-neutral-700 ${labelSizeClasses[size]}`}
          aria-live="polite"
        >
          {label}
        </p>
      )}
    </>
  )

  if (inline) {
    return <span className="inline-flex items-center gap-2">{spinnerElement}</span>
  }

  if (center) {
    return (
      <div className="flex min-h-[200px] flex-col items-center justify-center">{spinnerElement}</div>
    )
  }

  return <div className="flex flex-col items-center">{spinnerElement}</div>
}

/**
 * Inline loading spinner for use within text or buttons
 */
export const InlineSpinner = ({
  size = 'sm',
  variant = 'primary',
}: Pick<LoadingSpinnerProps, 'size' | 'variant'>) => {
  return (
    <span className="inline-block">
      <div
        className={`animate-spin rounded-full ${sizeClasses[size]} ${variantClasses[variant]}`}
        role="status"
        aria-label="Loading"
      />
    </span>
  )
}

/**
 * Full page loading overlay
 */
export const LoadingOverlay = ({
  label,
  transparent = false,
}: {
  label?: string
  transparent?: boolean
}) => {
  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center ${
        transparent ? 'bg-black/20' : 'bg-white/90'
      }`}
    >
      <div className="rounded-lg bg-white p-8 shadow-lg">
        <LoadingSpinner size="xl" label={label} />
      </div>
    </div>
  )
}

/**
 * Pulsing dot indicator for streaming content
 */
export const PulsingDot = ({ variant = 'primary' }: { variant?: 'primary' | 'neutral' }) => {
  const colorClass = variant === 'primary' ? 'bg-primary-600' : 'bg-neutral-600'

  return (
    <span className="inline-flex items-center gap-1">
      <span className={`h-1.5 w-1.5 animate-pulse rounded-full ${colorClass}`} />
      <span className={`h-1.5 w-1.5 animate-pulse rounded-full ${colorClass} [animation-delay:0.2s]`} />
      <span className={`h-1.5 w-1.5 animate-pulse rounded-full ${colorClass} [animation-delay:0.4s]`} />
    </span>
  )
}
