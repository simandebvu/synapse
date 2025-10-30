/**
 * SuccessCelebration Component
 *
 * A celebratory success message component for significant achievements.
 * Features animated checkmark, confetti-like decoration, and prominent display.
 *
 * Features:
 * - Animated checkmark with drawing effect
 * - Celebration decorations
 * - Optional confetti animation
 * - Customizable message and actions
 * - Auto-dismiss with countdown
 *
 * Usage:
 * ```tsx
 * <SuccessCelebration
 *   title="Transformation Complete!"
 *   message="Your content has been successfully transformed."
 *   stats={[
 *     { label: "Formats generated", value: "3" },
 *     { label: "Processing time", value: "2.4s" }
 *   ]}
 *   onContinue={handleContinue}
 * />
 * ```
 */

import { useState, useEffect, type ReactNode } from 'react'
import { motion, AnimatePresence } from 'framer-motion'

export interface CelebrationStat {
  label: string
  value: string
  icon?: ReactNode
}

interface SuccessCelebrationProps {
  title: string
  message?: string
  stats?: CelebrationStat[]
  primaryAction?: {
    label: string
    onClick: () => void
  }
  secondaryAction?: {
    label: string
    onClick: () => void
  }
  onDismiss?: () => void
  autoDismiss?: boolean
  autoDismissDelay?: number
  showConfetti?: boolean
}

// Animated checkmark SVG
const AnimatedCheckmark = () => (
  <svg className="h-16 w-16 animate-fade-in" viewBox="0 0 52 52" fill="none">
    <circle
      cx="26"
      cy="26"
      r="25"
      stroke="currentColor"
      strokeWidth="2"
      fill="none"
      className="animate-draw-circle"
    />
    <path
      d="M14 27l8 8 16-16"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      fill="none"
      className="animate-draw-check"
    />
  </svg>
)

export const SuccessCelebration = ({
  title,
  message,
  stats,
  primaryAction,
  secondaryAction,
  onDismiss,
  autoDismiss = false,
  autoDismissDelay = 5000,
  showConfetti = true,
}: SuccessCelebrationProps) => {
  const [isVisible, setIsVisible] = useState(true)
  const [countdown, setCountdown] = useState(autoDismissDelay / 1000)

  useEffect(() => {
    if (autoDismiss) {
      const dismissTimer = setTimeout(() => {
        setIsVisible(false)
        onDismiss?.()
      }, autoDismissDelay)

      const countdownInterval = setInterval(() => {
        setCountdown((prev) => Math.max(0, prev - 1))
      }, 1000)

      return () => {
        clearTimeout(dismissTimer)
        clearInterval(countdownInterval)
      }
    }
  }, [autoDismiss, autoDismissDelay, onDismiss])

  const handleDismiss = () => {
    setIsVisible(false)
    onDismiss?.()
  }

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.4 }}
          className="relative overflow-hidden rounded-3xl border-2 border-accessibility-success bg-gradient-to-br from-white via-accessibility-success/5 to-accessibility-success/10 p-8 shadow-brand dark:from-neutral-900 dark:via-accessibility-success/10 dark:to-accessibility-success/20"
          role="alert"
          aria-live="assertive"
        >
          {/* Decorative background */}
          {showConfetti && (
            <div className="pointer-events-none absolute inset-0 overflow-hidden">
              <div className="absolute left-1/4 top-1/4 h-32 w-32 rounded-full bg-accessibility-success/10 blur-3xl animate-pulse" />
              <div className="absolute right-1/4 bottom-1/4 h-24 w-24 rounded-full bg-synapse-500/10 blur-3xl animate-pulse" />
            </div>
          )}

          {/* Content */}
          <div className="relative z-10 flex flex-col items-center gap-6 text-center">
            {/* Animated checkmark */}
            <div className="text-accessibility-success animate-scale-in">
              <AnimatedCheckmark />
            </div>

            {/* Title and message */}
            <div className="space-y-2 animate-fade-in">
              <h3 className="text-2xl font-bold text-accessibility-success dark:text-accessibility-success">
                {title}
              </h3>
              {message && (
                <p className="text-sm text-neutral-600 dark:text-neutral-300">
                  {message}
                </p>
              )}
            </div>

            {/* Stats */}
            {stats && stats.length > 0 && (
              <dl className="grid w-full max-w-md gap-3 sm:grid-cols-2 animate-fade-in">
                {stats.map((stat) => (
                  <div
                    key={stat.label}
                    className="rounded-2xl border border-accessibility-success/30 bg-white/80 px-4 py-3 shadow-soft dark:border-accessibility-success/20 dark:bg-neutral-800/60"
                  >
                    <dt className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
                      {stat.icon && <span>{stat.icon}</span>}
                      {stat.label}
                    </dt>
                    <dd className="mt-1 text-xl font-bold text-neutral-900 dark:text-neutral-100">
                      {stat.value}
                    </dd>
                  </div>
                ))}
              </dl>
            )}

            {/* Actions */}
            <div className="flex w-full max-w-md flex-wrap items-center justify-center gap-3 animate-fade-in">
              {primaryAction && (
                <button
                  type="button"
                  onClick={primaryAction.onClick}
                  className="flex-1 min-w-[140px] rounded-xl bg-accessibility-success px-6 py-3 text-sm font-semibold text-white shadow-brand transition hover:-translate-y-0.5 hover:bg-green-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-accessibility-success"
                >
                  {primaryAction.label}
                </button>
              )}

              {secondaryAction && (
                <button
                  type="button"
                  onClick={secondaryAction.onClick}
                  className="flex-1 min-w-[140px] rounded-xl border border-neutral-300 bg-white px-6 py-3 text-sm font-semibold text-neutral-700 shadow-soft transition hover:-translate-y-0.5 hover:bg-neutral-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-neutral-500 dark:border-neutral-600 dark:bg-neutral-800 dark:text-neutral-200 dark:hover:bg-neutral-700"
                >
                  {secondaryAction.label}
                </button>
              )}
            </div>

            {/* Auto-dismiss countdown */}
            {autoDismiss && countdown > 0 && (
              <p className="text-xs text-neutral-500 dark:text-neutral-400 animate-fade-in">
                Auto-closing in {countdown}s
              </p>
            )}

            {/* Close button */}
            {onDismiss && (
              <button
                type="button"
                onClick={handleDismiss}
                className="absolute right-4 top-4 rounded-lg p-2 text-neutral-400 transition hover:bg-neutral-100 hover:text-neutral-600 dark:hover:bg-neutral-800 dark:hover:text-neutral-300"
                aria-label="Dismiss celebration"
              >
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
