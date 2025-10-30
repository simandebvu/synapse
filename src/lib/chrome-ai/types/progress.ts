/**
 * Progress Tracking Types
 *
 * Comprehensive types for tracking operation progress across all Chrome AI services.
 * Provides consistent progress reporting for rewriting, translation, format transformation, and content extraction.
 */

import type { FormatType } from '@/constants/formats'

/**
 * Main operation progress interface
 * Used for tracking overall operation progress with stages
 */
export interface OperationProgress {
  /** Current stage of the operation */
  stage: 'initializing' | 'processing' | 'streaming' | 'finalizing' | 'complete'

  /** Progress percentage (0-100) */
  percentage: number

  /** Current item being processed */
  current: number

  /** Total items to process */
  total: number

  /** Human-readable progress message */
  message?: string

  /** Additional metadata about the operation */
  metadata?: Record<string, unknown>

  /** Estimated time remaining in milliseconds */
  estimatedTimeRemaining?: number
}

/**
 * Progress for chunked content processing
 * Used when content is split into multiple chunks for processing
 */
export interface ChunkProgress {
  /** Current chunk being processed (1-indexed) */
  currentChunk: number

  /** Total number of chunks */
  totalChunks: number

  /** Progress within current chunk (0-100) */
  chunkPercentage: number

  /** Overall progress across all chunks (0-100) */
  overallPercentage: number

  /** Size of current chunk in characters */
  chunkSize?: number

  /** Total content size in characters */
  totalSize?: number
}

/**
 * Progress for streaming operations
 * Used when content is streamed in real-time
 */
export interface StreamingProgress {
  /** Total bytes received so far */
  bytesReceived: number

  /** Estimated total bytes (if known) */
  estimatedTotal?: number

  /** Number of chunks received */
  chunksReceived: number

  /** Whether streaming is complete */
  isComplete: boolean

  /** Current streaming rate (bytes per second) */
  streamingRate?: number

  /** Content received so far (for preview) */
  partialContent?: string
}

/**
 * Progress for multi-format operations
 * Used when processing multiple output formats simultaneously
 */
export interface MultiFormatProgress {
  /** The format being processed */
  format: FormatType

  /** Current status of this format */
  status: 'pending' | 'processing' | 'complete' | 'error'

  /** Progress percentage for this format (0-100) */
  percentage: number

  /** Error if format processing failed */
  error?: Error

  /** Partial result (for streaming) */
  partialResult?: string

  /** Processing start time */
  startTime?: number

  /** Processing end time */
  endTime?: number
}

/**
 * Aggregated progress across multiple formats
 */
export interface AggregateProgress {
  /** Overall progress percentage (0-100) */
  overallPercentage: number

  /** Number of formats completed */
  completedCount: number

  /** Total number of formats */
  totalCount: number

  /** Currently processing format */
  currentFormat?: FormatType

  /** Individual format progresses */
  formats: Map<FormatType, MultiFormatProgress>
}

/**
 * Download progress (for model downloads)
 * Extends existing AIModelDownloadProgress type
 */
export interface ModelDownloadProgress {
  /** Download percentage (0-100) */
  percentage: number

  /** Bytes downloaded */
  downloaded: number

  /** Total bytes to download */
  total: number

  /** Download rate (bytes per second) */
  rate?: number

  /** Estimated time remaining (milliseconds) */
  estimatedTimeRemaining?: number
}

/**
 * Callback type for progress updates
 * Can optionally receive error information
 */
export type ProgressCallback = (progress: OperationProgress, error?: Error) => void

/**
 * Callback type for chunk progress updates
 */
export type ChunkProgressCallback = (progress: ChunkProgress, error?: Error) => void

/**
 * Callback type for streaming progress updates
 */
export type StreamingProgressCallback = (progress: StreamingProgress, error?: Error) => void

/**
 * Callback type for multi-format progress updates
 */
export type MultiFormatProgressCallback = (format: FormatType, progress: MultiFormatProgress) => void

/**
 * Callback type for cancellation requests
 */
export type CancelCallback = () => void

/**
 * Options for operations with progress tracking
 */
export interface ProgressOptions {
  /** Callback for operation progress updates */
  onProgress?: ProgressCallback

  /** Callback for chunk progress updates */
  onChunkProgress?: ChunkProgressCallback

  /** Callback for streaming progress updates */
  onStreamingProgress?: StreamingProgressCallback

  /** Callback for stage changes */
  onStageChange?: (stage: OperationProgress['stage'], metadata?: Record<string, unknown>) => void

  /** Callback for cancellation requests */
  onCancel?: CancelCallback

  /** AbortSignal for cancelling the operation */
  signal?: AbortSignal

  /** Whether to enable progress tracking (default: true) */
  enableProgress?: boolean

  /** Progress update throttle in milliseconds (default: 100) */
  progressThrottle?: number
}

/**
 * Stage information for multi-step operations
 */
export interface OperationStage {
  /** Stage name */
  name: string

  /** Stage status */
  status: 'pending' | 'active' | 'complete' | 'error'

  /** Stage description */
  description?: string

  /** Stage duration in milliseconds (if complete) */
  duration?: number

  /** Error if stage failed */
  error?: Error
}

/**
 * Complete operation progress with stages
 */
export interface DetailedOperationProgress extends OperationProgress {
  /** Individual stages of the operation */
  stages: OperationStage[]

  /** Overall operation start time */
  startTime: number

  /** Overall operation end time (if complete) */
  endTime?: number

  /** Whether operation can be cancelled */
  cancellable: boolean
}
