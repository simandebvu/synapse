/**
 * Progress Bar Component
 * Visual indicator for progress tracking (downloads, processing, etc.)
 */

export interface ProgressBarProps {
  /**
   * Current progress value (0-100)
   */
  value: number

  /**
   * Maximum value
   * @default 100
   */
  max?: number

  /**
   * Size variant
   * @default 'md'
   */
  size?: 'sm' | 'md' | 'lg'

  /**
   * Color variant
   * @default 'primary'
   */
  variant?: 'primary' | 'success' | 'warning' | 'error'

  /**
   * Show percentage label
   * @default false
   */
  showLabel?: boolean

  /**
   * Custom label text (overrides percentage)
   */
  label?: string

  /**
   * Show animated stripes
   * @default false
   */
  animated?: boolean

  /**
   * Additional className for container
   */
  className?: string
}

import { motion } from 'framer-motion'

const sizeClasses = {
  sm: 'h-1',
  md: 'h-2',
  lg: 'h-3',
}

const variantClasses = {
  primary: 'bg-synapse-600',
  success: 'bg-accessibility-success',
  warning: 'bg-accessibility-warning',
  error: 'bg-accessibility-error',
}

const getFillClassName = (
  variant: keyof typeof variantClasses,
  animated: boolean
) => {
  const classes = ['progress-bar-fill', 'h-full', variantClasses[variant]]

  if (animated) {
    classes.push('progress-bar-fill--animated')
  }

  return classes.join(' ')
}

export const ProgressBar = ({
  value,
  max = 100,
  size = 'md',
  variant = 'primary',
  showLabel = false,
  label,
  animated = false,
  className = '',
}: ProgressBarProps) => {
  const percentage = Math.min(100, Math.max(0, (value / max) * 100))
  const displayLabel = label || `${Math.round(percentage)}%`

  return (
    <div className={`w-full ${className}`}>
      {showLabel && (
        <div className="mb-1 flex items-center justify-between text-sm font-medium text-neutral-700">
          <span>{displayLabel}</span>
          <span className="text-neutral-500">{Math.round(percentage)}%</span>
        </div>
      )}
      <div
        className={`w-full overflow-hidden rounded-full bg-neutral-200 ${sizeClasses[size]}`}
        role="progressbar"
        aria-valuenow={value}
        aria-valuemin={0}
        aria-valuemax={max}
        aria-label={label || 'Progress'}
      >
        <motion.div
          className={getFillClassName(variant, animated)}
          initial={{ width: 0 }}
          animate={{ width: `${percentage}%` }}
          transition={{ duration: 0.45, ease: 'easeOut' }}
        />
      </div>
    </div>
  )
}

/**
 * Progress bar with detailed information
 */
export interface DetailedProgressBarProps extends Omit<ProgressBarProps, 'label'> {
  /**
   * Current value with units (e.g., "1.5 MB")
   */
  currentLabel?: string

  /**
   * Total value with units (e.g., "2.0 GB")
   */
  totalLabel?: string

  /**
   * Optional subtitle/description
   */
  subtitle?: string
}

export const DetailedProgressBar = ({
  value,
  max = 100,
  size = 'md',
  variant = 'primary',
  currentLabel,
  totalLabel,
  subtitle,
  animated = false,
  className = '',
}: DetailedProgressBarProps) => {
  const percentage = Math.min(100, Math.max(0, (value / max) * 100))

  return (
    <div className={`w-full ${className}`}>
      <div className="mb-2 flex items-start justify-between">
        <div className="flex-1">
          {subtitle && <p className="text-sm font-medium text-neutral-900">{subtitle}</p>}
          <div className="mt-0.5 flex items-center gap-2 text-xs text-neutral-600">
            {currentLabel && <span>{currentLabel}</span>}
            {currentLabel && totalLabel && <span>/</span>}
            {totalLabel && <span>{totalLabel}</span>}
          </div>
        </div>
        <span className="text-sm font-semibold text-neutral-700">{Math.round(percentage)}%</span>
      </div>
      <div
        className={`w-full overflow-hidden rounded-full bg-neutral-200 ${sizeClasses[size]}`}
        role="progressbar"
        aria-valuenow={value}
        aria-valuemin={0}
        aria-valuemax={max}
      >
        <motion.div
          className={getFillClassName(variant, animated)}
          initial={{ width: 0 }}
          animate={{ width: `${percentage}%` }}
          transition={{ duration: 0.45, ease: 'easeOut' }}
        />
      </div>
    </div>
  )
}

/**
 * Multi-step progress indicator
 */
export interface StepProgressProps {
  /**
   * Current step (0-indexed)
   */
  currentStep: number

  /**
   * Total number of steps
   */
  totalSteps: number

  /**
   * Step labels
   */
  steps?: string[]

  /**
   * Size variant
   * @default 'md'
   */
  size?: 'sm' | 'md' | 'lg'
}

export const StepProgress = ({
  currentStep,
  totalSteps,
  steps,
  size = 'md',
}: StepProgressProps) => {
  const dotSizeClasses = {
    sm: 'h-2 w-2',
    md: 'h-3 w-3',
    lg: 'h-4 w-4',
  }

  const textSizeClasses = {
    sm: 'text-xs',
    md: 'text-sm',
    lg: 'text-base',
  }

  return (
    <div className="w-full">
      <div className="flex items-center justify-between">
        {Array.from({ length: totalSteps }, (_, i) => (
          <div key={i} className="flex flex-1 items-center">
            <div className="flex flex-col items-center">
              <div
                className={`rounded-full ${dotSizeClasses[size]} ${
                  i <= currentStep
                    ? 'bg-primary-600'
                    : 'border-2 border-neutral-300 bg-white'
                }`}
              />
              {steps && steps[i] && (
                <span
                  className={`mt-1 text-center font-medium ${textSizeClasses[size]} ${
                    i <= currentStep ? 'text-primary-600' : 'text-neutral-500'
                  }`}
                >
                  {steps[i]}
                </span>
              )}
            </div>
            {i < totalSteps - 1 && (
              <div
                className={`mx-2 h-0.5 flex-1 ${
                  i < currentStep ? 'bg-primary-600' : 'bg-neutral-300'
                }`}
              />
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

/**
 * Circular progress indicator
 */
export interface CircularProgressProps {
  /**
   * Progress value (0-100)
   */
  value: number

  /**
   * Size in pixels
   * @default 48
   */
  size?: number

  /**
   * Stroke width
   * @default 4
   */
  strokeWidth?: number

  /**
   * Color variant
   * @default 'primary'
   */
  variant?: 'primary' | 'success' | 'warning' | 'error'

  /**
   * Show percentage in center
   * @default true
   */
  showLabel?: boolean

  /**
   * Custom label
   */
  label?: string
}

const circularVariantColors = {
  primary: 'text-primary-600',
  success: 'text-green-600',
  warning: 'text-yellow-600',
  error: 'text-red-600',
}

export const CircularProgress = ({
  value,
  size = 48,
  strokeWidth = 4,
  variant = 'primary',
  showLabel = true,
  label,
}: CircularProgressProps) => {
  const percentage = Math.min(100, Math.max(0, value))
  const radius = (size - strokeWidth) / 2
  const circumference = 2 * Math.PI * radius
  const offset = circumference - (percentage / 100) * circumference

  return (
    <div className="relative inline-flex items-center justify-center">
      <svg width={size} height={size} className="rotate-[-90deg] transform">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="currentColor"
          strokeWidth={strokeWidth}
          fill="none"
          className="text-neutral-200"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="currentColor"
          strokeWidth={strokeWidth}
          fill="none"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          className={`transition-all duration-300 ${circularVariantColors[variant]}`}
        />
      </svg>
      {showLabel && (
        <span
          className="absolute text-center text-xs font-semibold text-neutral-700"
          style={{ fontSize: size / 4 }}
        >
          {label || `${Math.round(percentage)}%`}
        </span>
      )}
    </div>
  )
}
