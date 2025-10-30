/**
 * Progress Calculator Utilities
 *
 * Utilities for calculating progress across different operation types.
 * Handles chunk-based, streaming, multi-format, and time-based progress calculations.
 */

import type { FormatType } from '@/constants/formats'
import type {
  AggregateProgress,
  ChunkProgress,
  MultiFormatProgress,
  OperationProgress,
  StreamingProgress,
} from '../types/progress'

/**
 * Calculate progress for chunk-based processing
 */
export function calculateChunkProgress(
  currentChunk: number,
  totalChunks: number,
  currentChunkProgress = 0, // Progress within current chunk (0-100)
  chunkSize?: number,
  totalSize?: number
): ChunkProgress {
  // Clamp values
  const safeCurrent = Math.max(1, Math.min(currentChunk, totalChunks))
  const safeChunkProgress = Math.max(0, Math.min(currentChunkProgress, 100))

  // Calculate overall progress
  const completedChunks = safeCurrent - 1
  const currentChunkContribution = safeChunkProgress / 100
  const overallPercentage = Math.round(
    ((completedChunks + currentChunkContribution) / totalChunks) * 100
  )

  return {
    currentChunk: safeCurrent,
    totalChunks,
    chunkPercentage: safeChunkProgress,
    overallPercentage: Math.min(overallPercentage, 100),
    chunkSize,
    totalSize,
  }
}

/**
 * Calculate progress for streaming operations
 *
 * @param bytesReceived - Total bytes received so far
 * @param chunksReceived - Number of chunks received
 * @param startTime - Operation start time (Date.now() timestamp in ms)
 * @param estimatedTotal - Estimated total bytes (optional)
 * @param partialContent - Partial content for preview (optional)
 */
export function calculateStreamingProgress(
  bytesReceived: number,
  chunksReceived: number,
  startTime: number,
  estimatedTotal?: number,
  partialContent?: string
): StreamingProgress {
  // Calculate elapsed time in seconds
  const elapsedMs = Date.now() - startTime
  const elapsedSeconds = elapsedMs / 1000

  // Calculate streaming rate (bytes per second)
  const streamingRate = elapsedSeconds > 0 && bytesReceived > 0
    ? Math.round(bytesReceived / elapsedSeconds)
    : undefined

  return {
    bytesReceived,
    estimatedTotal,
    chunksReceived,
    isComplete: false,
    partialContent,
    streamingRate,
  }
}

/**
 * Calculate aggregate progress across multiple formats
 */
export function aggregateMultiFormatProgress(
  formatProgresses: Map<FormatType, MultiFormatProgress>
): AggregateProgress {
  const entries = Array.from(formatProgresses.entries())
  const totalCount = entries.length

  if (totalCount === 0) {
    return {
      overallPercentage: 0,
      completedCount: 0,
      totalCount: 0,
      formats: formatProgresses,
    }
  }

  // Count completed and calculate total progress
  let completedCount = 0
  let totalPercentage = 0
  let currentFormat: FormatType | undefined

  for (const [format, progress] of entries) {
    if (progress.status === 'complete') {
      completedCount++
      totalPercentage += 100
    } else if (progress.status === 'processing') {
      if (!currentFormat) {
        currentFormat = format
      }
      const contribution = progress.percentage > 0 ? progress.percentage : 50
      totalPercentage += contribution
    } else if (progress.status === 'error') {
      // Count errors as complete for progress calculation
      completedCount++
      totalPercentage += 100
    }
    // pending contributes 0
  }

  const overallPercentage = Math.round(totalPercentage / totalCount)

  return {
    overallPercentage: Math.min(overallPercentage, 100),
    completedCount,
    totalCount,
    currentFormat,
    formats: formatProgresses,
  }
}

/**
 * Create an operation progress object
 */
export function createOperationProgress(
  stage: OperationProgress['stage'],
  current: number,
  total: number,
  message?: string,
  metadata?: Record<string, unknown>
): OperationProgress {
  const percentage = total > 0 ? Math.round((current / total) * 100) : 0

  return {
    stage,
    percentage: Math.min(percentage, 100),
    current,
    total,
    message,
    metadata,
  }
}

/**
 * Update progress with time estimation
 */
export function addTimeEstimation(
  progress: OperationProgress,
  startTime: number,
  estimateFromPercentage = true
): OperationProgress {
  if (progress.percentage === 0 || progress.percentage === 100) {
    return { ...progress, estimatedTimeRemaining: 0 }
  }

  const elapsed = Date.now() - startTime

  if (!estimateFromPercentage) {
    return progress
  }

  // Estimate based on percentage completed
  const estimatedTotal = (elapsed / progress.percentage) * 100
  const estimatedRemaining = estimatedTotal - elapsed

  return {
    ...progress,
    estimatedTimeRemaining: Math.max(0, Math.round(estimatedRemaining)),
  }
}

/**
 * Merge chunk progress into operation progress
 */
export function mergeChunkProgress(
  operationProgress: OperationProgress,
  chunkProgress: ChunkProgress
): OperationProgress {
  return {
    ...operationProgress,
    percentage: chunkProgress.overallPercentage,
    current: chunkProgress.currentChunk,
    total: chunkProgress.totalChunks,
    message: `Processing chunk ${chunkProgress.currentChunk} of ${chunkProgress.totalChunks}`,
    metadata: {
      ...operationProgress.metadata,
      chunkProgress,
    },
  }
}

/**
 * Calculate progress for weighted stages
 * Useful when different stages have different durations
 */
export function calculateWeightedProgress(
  stages: Array<{ name: string; weight: number; progress: number }>
): number {
  const totalWeight = stages.reduce((sum, stage) => sum + stage.weight, 0)

  if (totalWeight === 0) return 0

  const weightedProgress = stages.reduce((sum, stage) => {
    return sum + (stage.progress * stage.weight)
  }, 0)

  return Math.round(weightedProgress / totalWeight)
}

/**
 * Throttle progress updates to avoid excessive re-renders
 */
export function createProgressThrottle(throttleMs = 100) {
  let lastUpdate = 0
  let lastProgress: OperationProgress | null = null

  return function shouldUpdate(progress: OperationProgress): boolean {
    const now = Date.now()

    // Always update on stage changes or completion
    if (
      progress.stage === 'complete' ||
      progress.stage !== lastProgress?.stage ||
      progress.percentage === 100
    ) {
      lastUpdate = now
      lastProgress = progress
      return true
    }

    // Throttle intermediate updates
    if (now - lastUpdate >= throttleMs) {
      lastUpdate = now
      lastProgress = progress
      return true
    }

    return false
  }
}

/**
 * Format time remaining for display
 */
export function formatTimeRemaining(milliseconds: number): string {
  if (milliseconds < 0) return 'Unknown'
  if (milliseconds === 0) return 'Complete'

  const seconds = Math.ceil(milliseconds / 1000)

  if (seconds < 60) {
    return `${seconds}s remaining`
  }

  const minutes = Math.floor(seconds / 60)
  const remainingSeconds = seconds % 60

  if (minutes < 60) {
    return remainingSeconds > 0
      ? `${minutes}m ${remainingSeconds}s remaining`
      : `${minutes}m remaining`
  }

  const hours = Math.floor(minutes / 60)
  const remainingMinutes = minutes % 60

  return remainingMinutes > 0
    ? `${hours}h ${remainingMinutes}m remaining`
    : `${hours}h remaining`
}

/**
 * Format progress percentage for display
 */
export function formatPercentage(percentage: number): string {
  return `${Math.min(Math.round(percentage), 100)}%`
}

/**
 * Format bytes for display
 */
export function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B'

  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))

  return `${(bytes / Math.pow(k, i)).toFixed(1)} ${sizes[i]}`
}

/**
 * Calculate streaming rate
 */
export function calculateStreamingRate(
  bytesReceived: number,
  elapsedMs: number
): number {
  if (elapsedMs === 0) return 0
  return Math.round((bytesReceived / elapsedMs) * 1000) // bytes per second
}

/**
 * Estimate completion time based on streaming rate
 */
export function estimateStreamingCompletion(
  bytesReceived: number,
  estimatedTotal: number,
  streamingRate: number
): number {
  if (streamingRate === 0) return 0

  const remainingBytes = estimatedTotal - bytesReceived
  const remainingSeconds = remainingBytes / streamingRate

  return Math.round(remainingSeconds * 1000) // milliseconds
}
