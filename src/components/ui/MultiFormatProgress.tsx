/**
 * MultiFormatProgress Component
 *
 * Displays progress for multiple format transformations.
 * Shows individual format progress, status, and aggregate completion.
 *
 * Features:
 * - Individual format progress bars
 * - Status indicators (pending, processing, complete, error)
 * - Aggregate progress overview
 * - Compact and detailed views
 * - Streaming content preview
 *
 * Usage:
 * ```tsx
 * <MultiFormatProgress
 *   formats={multiFormatProgress}
 *   aggregate={aggregateProgress}
 *   variant="detailed"
 * />
 * ```
 */

import type { FormatType } from '@/lib/chrome-ai/types'
import type { MultiFormatProgress as MultiFormatProgressType, AggregateProgress } from '@/lib/chrome-ai/types/progress'
import { ProgressBar } from './ProgressBar'
import { FORMAT_OPTIONS } from '@/constants/formats'

interface MultiFormatProgressProps {
  /** Map of format progress */
  formats: Map<FormatType, MultiFormatProgressType>

  /** Aggregate progress (optional) */
  aggregate?: AggregateProgress | null

  /** Display variant */
  variant?: 'compact' | 'detailed'

  /** Show partial results for streaming */
  showPartialResults?: boolean

  /** Custom class name */
  className?: string
}

const getStatusColor = (status: MultiFormatProgressType['status']): string => {
  switch (status) {
    case 'pending':
      return 'text-gray-500 bg-gray-100 dark:bg-gray-800'
    case 'processing':
      return 'text-blue-600 bg-blue-50 dark:bg-blue-900/30'
    case 'complete':
      return 'text-green-600 bg-green-50 dark:bg-green-900/30'
    case 'error':
      return 'text-red-600 bg-red-50 dark:bg-red-900/30'
    default:
      return 'text-gray-500 bg-gray-100'
  }
}

const getStatusIcon = (status: MultiFormatProgressType['status']): string => {
  switch (status) {
    case 'pending':
      return '○'
    case 'processing':
      return '◐'
    case 'complete':
      return '●'
    case 'error':
      return '✕'
    default:
      return '○'
  }
}

const getStatusLabel = (status: MultiFormatProgressType['status']): string => {
  switch (status) {
    case 'pending':
      return 'Pending'
    case 'processing':
      return 'Processing'
    case 'complete':
      return 'Complete'
    case 'error':
      return 'Error'
    default:
      return 'Unknown'
  }
}

export const MultiFormatProgress = ({
  formats,
  aggregate,
  variant = 'compact',
  showPartialResults = false,
  className = '',
}: MultiFormatProgressProps) => {
  const formatEntries = Array.from(formats.entries())

  if (formatEntries.length === 0) {
    return null
  }

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Aggregate progress */}
      {aggregate && (
        <div className="rounded-xl border border-neutral-200 bg-white/80 p-4 shadow-soft dark:border-neutral-700 dark:bg-neutral-900/60">
          <div className="mb-2 flex items-center justify-between">
            <h4 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
              Overall Progress
            </h4>
            <span className="text-xs text-neutral-600 dark:text-neutral-400">
              {aggregate.currentFormat
                ? `Format ${Math.min(aggregate.completedCount + 1, aggregate.totalCount)} of ${aggregate.totalCount}`
                : `${aggregate.completedCount} of ${aggregate.totalCount} formats complete`}
            </span>
          </div>
          <ProgressBar
            value={aggregate.overallPercentage}
            variant="primary"
            animated
            showLabel
          />
          {aggregate.currentFormat && (
            <p className="mt-2 text-xs text-neutral-500 dark:text-neutral-400">
              Currently processing: {FORMAT_OPTIONS[aggregate.currentFormat]?.label || aggregate.currentFormat}
            </p>
          )}
        </div>
      )}

      {/* Individual format progress */}
      <div className="space-y-3">
        {formatEntries.map(([format, progress]) => {
          const formatConfig = FORMAT_OPTIONS[format]
          const statusColor = getStatusColor(progress.status)
          const statusIcon = getStatusIcon(progress.status)

          if (variant === 'compact') {
            return (
              <div
                key={format}
                className="flex items-center gap-3 rounded-lg border border-neutral-200 bg-white/60 p-3 dark:border-neutral-700 dark:bg-neutral-900/40"
              >
                <div className={`flex h-6 w-6 items-center justify-center rounded-full text-sm font-bold ${statusColor}`}>
                  {statusIcon}
                </div>
                <div className="flex-1">
                  <div className="mb-1 flex items-center justify-between">
                    <span className="text-sm font-medium text-neutral-900 dark:text-neutral-100">
                      {formatConfig?.label || format}
                    </span>
                    <span className="text-xs text-neutral-600 dark:text-neutral-400">
                      {progress.percentage}%
                    </span>
                  </div>
                  <ProgressBar
                    value={progress.percentage}
                    variant={progress.status === 'complete' ? 'success' : 'primary'}
                    size="sm"
                    animated={progress.status === 'processing'}
                  />
                </div>
              </div>
            )
          }

          // Detailed variant
          return (
            <div
              key={format}
              className="rounded-xl border border-neutral-200 bg-white/80 p-4 shadow-soft dark:border-neutral-700 dark:bg-neutral-900/60"
            >
              <div className="mb-3 flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className={`flex h-8 w-8 items-center justify-center rounded-full text-base font-bold ${statusColor}`}>
                    {statusIcon}
                  </div>
                  <div>
                    <h5 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                      {formatConfig?.label || format}
                    </h5>
                    <p className="text-xs text-neutral-600 dark:text-neutral-400">
                      {getStatusLabel(progress.status)}
                    </p>
                  </div>
                </div>
                <span className="text-sm font-medium text-neutral-700 dark:text-neutral-300">
                  {progress.percentage}%
                </span>
              </div>

              <ProgressBar
                value={progress.percentage}
                variant={progress.status === 'complete' ? 'success' : 'primary'}
                animated={progress.status === 'processing'}
                showLabel={false}
              />

              {/* Show timing if available */}
              {progress.startTime && progress.endTime && (
                <p className="mt-2 text-xs text-neutral-500 dark:text-neutral-400">
                  Completed in {((progress.endTime - progress.startTime) / 1000).toFixed(1)}s
                </p>
              )}

              {/* Show error if present */}
              {progress.error && (
                <p className="mt-2 text-xs text-red-600 dark:text-red-400">
                  Error: {progress.error.message}
                </p>
              )}

              {/* Show partial result preview if streaming and enabled */}
              {showPartialResults && progress.partialResult && progress.status === 'processing' && (
                <div className="mt-3 rounded-lg bg-neutral-50 p-3 dark:bg-neutral-800/50">
                  <p className="line-clamp-3 text-xs text-neutral-700 dark:text-neutral-300">
                    {progress.partialResult}
                  </p>
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
