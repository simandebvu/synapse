import { useState, useEffect, type ReactNode } from 'react'
import { motion, AnimatePresence } from 'framer-motion'

export interface SuccessMetric {
  label: string
  value: string
  trend?: 'up' | 'down' | 'neutral'
  icon?: ReactNode
}

interface SuccessMessageProps {
  icon?: ReactNode
  message: string
  description?: string
  metrics?: SuccessMetric[]
  action?: ReactNode
  dismissible?: boolean
  onDismiss?: () => void
  autoDismiss?: boolean
  autoDismissDelay?: number
  variant?: 'default' | 'prominent' | 'subtle'
}

const defaultIcon = (
  <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
  </svg>
)

export const SuccessMessage = ({
  icon,
  message,
  description,
  metrics,
  action,
  dismissible = false,
  onDismiss,
  autoDismiss = false,
  autoDismissDelay = 5000,
  variant = 'default',
}: SuccessMessageProps) => {
  const [isVisible, setIsVisible] = useState(true)

  useEffect(() => {
    if (autoDismiss) {
      const timer = setTimeout(() => {
        setIsVisible(false)
        onDismiss?.()
      }, autoDismissDelay)

      return () => clearTimeout(timer)
    }
  }, [autoDismiss, autoDismissDelay, onDismiss])

  const handleDismiss = () => {
    setIsVisible(false)
    onDismiss?.()
  }

  const variantStyles = {
    default:
      'border-accessibility-success/40 bg-accessibility-success/5 dark:border-accessibility-success/30 dark:bg-accessibility-success/10',
    prominent:
      'border-accessibility-success bg-accessibility-success/10 shadow-brand dark:border-accessibility-success/70 dark:bg-accessibility-success/20',
    subtle:
      'border-accessibility-success/20 bg-accessibility-success/3 dark:border-accessibility-success/20 dark:bg-accessibility-success/5',
  }

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.3 }}
          className={`flex flex-col gap-4 rounded-2xl border p-5 text-sm text-neutral-700 shadow-soft transition dark:text-neutral-200 ${variantStyles[variant]}`}
          role="status"
          aria-live="polite"
        >
          <div className="flex items-start gap-3">
            {/* Icon */}
            <div className="text-accessibility-success animate-fade-in">
              {icon || defaultIcon}
            </div>

            {/* Content */}
            <div className="flex-1 space-y-2">
              <div>
                <p className="text-base font-semibold text-accessibility-success">{message}</p>
                {description && (
                  <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-300">{description}</p>
                )}
              </div>

              {/* Metrics */}
              {metrics && metrics.length > 0 && (
                <dl className="grid gap-3 sm:grid-cols-3">
                  {metrics.map((metric) => (
                    <div
                      key={metric.label}
                      className="rounded-xl border border-accessibility-success/20 bg-white/70 px-3 py-2 text-left shadow-sm dark:border-accessibility-success/10 dark:bg-neutral-900/60"
                    >
                      <dt className="text-xs font-medium uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
                        {metric.icon && <span className="mr-1">{metric.icon}</span>}
                        {metric.label}
                      </dt>
                      <dd className="flex items-baseline gap-1.5 text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                        {metric.value}
                        {metric.trend === 'up' && (
                          <svg className="h-3 w-3 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
                          </svg>
                        )}
                        {metric.trend === 'down' && (
                          <svg className="h-3 w-3 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                          </svg>
                        )}
                      </dd>
                    </div>
                  ))}
                </dl>
              )}
            </div>

            {/* Dismiss button */}
            {dismissible && (
              <button
                type="button"
                onClick={handleDismiss}
                className="rounded-lg p-1 text-neutral-400 transition hover:bg-neutral-100 hover:text-neutral-600 dark:hover:bg-neutral-800 dark:hover:text-neutral-300"
                aria-label="Dismiss success message"
              >
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            )}
          </div>

          {/* Action */}
          {action && <div className="text-right">{action}</div>}
        </motion.div>
      )}
    </AnimatePresence>
  )
}
