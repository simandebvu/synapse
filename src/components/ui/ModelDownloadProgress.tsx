/**
 * Model Download Progress Component
 * Visual indicator for AI model download progress
 */

import { DetailedProgressBar } from './ProgressBar'
import { InlineSpinner } from './LoadingSpinner'

export interface ModelDownloadProgressProps {
  /**
   * Number of bytes downloaded
   */
  loaded: number

  /**
   * Total number of bytes to download
   */
  total: number

  /**
   * Current status message
   * @default 'Downloading model...'
   */
  status?: string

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
   * Show animated progress
   * @default true
   */
  animated?: boolean

  /**
   * Additional className
   */
  className?: string
}

/**
 * Format bytes to human-readable string
 * @param bytes - Number of bytes
 * @returns Formatted string (e.g., "1.5 MB", "2.3 GB")
 */
const formatBytes = (bytes: number): string => {
  if (bytes === 0) return '0 B'

  const sizes = ['B', 'KB', 'MB', 'GB', 'TB']
  const i = Math.floor(Math.log(bytes) / Math.log(1024))
  const value = bytes / Math.pow(1024, i)

  // Show 1 decimal place for values >= 10, 2 decimal places for values < 10
  const decimals = value >= 10 ? 1 : 2

  return `${value.toFixed(decimals)} ${sizes[i]}`
}

/**
 * ModelDownloadProgress - Shows download progress for AI models
 *
 * @example
 * ```tsx
 * <ModelDownloadProgress
 *   loaded={1500000}
 *   total={5000000}
 *   status="Downloading model..."
 * />
 * ```
 */
export const ModelDownloadProgress = ({
  loaded,
  total,
  status = 'Downloading model...',
  size = 'md',
  variant = 'primary',
  animated = true,
  className = '',
}: ModelDownloadProgressProps) => {
  const loadedFormatted = formatBytes(loaded)
  const totalFormatted = formatBytes(total)

  return (
    <div className={`w-full ${className}`}>
      <DetailedProgressBar
        value={loaded}
        max={total}
        size={size}
        variant={variant}
        currentLabel={loadedFormatted}
        totalLabel={totalFormatted}
        subtitle={status}
        animated={animated}
      />
    </div>
  )
}

/**
 * Compact download progress indicator with just percentage
 */
export interface CompactDownloadProgressProps {
  /**
   * Number of bytes downloaded
   */
  loaded: number

  /**
   * Total number of bytes to download
   */
  total: number

  /**
   * Show inline spinner
   * @default true
   */
  showSpinner?: boolean

  /**
   * Additional className
   */
  className?: string
}

export const CompactDownloadProgress = ({
  loaded,
  total,
  showSpinner = true,
  className = '',
}: CompactDownloadProgressProps) => {
  const percentage = total > 0 ? Math.min(100, Math.max(0, (loaded / total) * 100)) : 0

  return (
    <div className={`flex items-center gap-2 text-sm text-neutral-700 ${className}`}>
      {showSpinner && <InlineSpinner size="sm" variant="primary" />}
      <span>Downloading model... {Math.round(percentage)}%</span>
    </div>
  )
}

/**
 * Download status messages helper
 */
export const DownloadStatus = {
  CHECKING: 'Checking model availability...',
  DOWNLOADING: 'Downloading model...',
  INITIALIZING: 'Download complete, initializing...',
  READY: 'Model ready',
  FAILED: 'Download failed',
} as const

export type DownloadStatusType = (typeof DownloadStatus)[keyof typeof DownloadStatus]
