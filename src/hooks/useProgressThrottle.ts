/**
 * useProgressThrottle Hook
 *
 * React hook for throttling progress updates to avoid excessive re-renders.
 * Maintains state properly within React's lifecycle and prevents memory leaks.
 *
 * Usage:
 * ```tsx
 * const shouldUpdate = useProgressThrottle(100) // 100ms throttle
 *
 * // In your progress callback:
 * onProgress={(progress) => {
 *   if (shouldUpdate(progress)) {
 *     setProgress(progress)
 *   }
 * }}
 * ```
 */

import { useCallback, useRef, useState } from 'react'
import type { OperationProgress } from '@/lib/chrome-ai/types/progress'

export interface UseProgressThrottleOptions {
  /** Throttle interval in milliseconds (default: 100) */
  throttleMs?: number

  /** Always update on stage changes (default: true) */
  updateOnStageChange?: boolean

  /** Always update when progress reaches 100% (default: true) */
  updateOnComplete?: boolean
}

/**
 * Hook for throttling progress updates
 *
 * @param options - Throttling options
 * @returns Function to check if progress should update
 */
export function useProgressThrottle(options: UseProgressThrottleOptions = {}) {
  const {
    throttleMs = 100,
    updateOnStageChange = true,
    updateOnComplete = true,
  } = options

  const lastUpdateRef = useRef(0)
  const lastProgressRef = useRef<OperationProgress | null>(null)

  const shouldUpdate = useCallback(
    (progress: OperationProgress): boolean => {
      const now = Date.now()
      const lastProgress = lastProgressRef.current

      // Always update on first call
      if (!lastProgress) {
        lastUpdateRef.current = now
        lastProgressRef.current = progress
        return true
      }

      // Always update on stage changes
      if (updateOnStageChange && progress.stage !== lastProgress.stage) {
        lastUpdateRef.current = now
        lastProgressRef.current = progress
        return true
      }

      // Always update when reaching 100% or complete stage
      if (
        updateOnComplete &&
        (progress.percentage === 100 || progress.stage === 'complete')
      ) {
        lastUpdateRef.current = now
        lastProgressRef.current = progress
        return true
      }

      // Throttle intermediate updates
      if (now - lastUpdateRef.current >= throttleMs) {
        lastUpdateRef.current = now
        lastProgressRef.current = progress
        return true
      }

      // Don't update - still within throttle window
      return false
    },
    [throttleMs, updateOnStageChange, updateOnComplete]
  )

  return shouldUpdate
}

/**
 * Hook for throttling progress updates with automatic state management
 *
 * This variant automatically manages the progress state and only updates when throttle allows.
 *
 * @param initialProgress - Initial progress value
 * @param options - Throttling options
 * @returns Tuple of [current progress, setter function]
 *
 * Usage:
 * ```tsx
 * const [progress, setProgress] = useThrottledProgress(null, { throttleMs: 100 })
 *
 * // In your operation:
 * onProgress={(newProgress) => setProgress(newProgress)}
 * ```
 */
export function useThrottledProgress(
  initialProgress: OperationProgress | null = null,
  options: UseProgressThrottleOptions = {}
): [OperationProgress | null, (progress: OperationProgress) => void] {
  const shouldUpdate = useProgressThrottle(options)
  const [progress, setProgressState] = useState<OperationProgress | null>(initialProgress)

  const setProgress = useCallback(
    (newProgress: OperationProgress) => {
      if (shouldUpdate(newProgress)) {
        setProgressState(newProgress)
      }
    },
    [shouldUpdate]
  )

  return [progress, setProgress]
}

/**
 * Hook for creating a throttled progress callback
 *
 * Wraps a progress callback with throttling logic.
 *
 * @param callback - Original progress callback
 * @param options - Throttling options
 * @returns Throttled progress callback
 *
 * Usage:
 * ```tsx
 * const handleProgress = useCallback((progress) => {
 *   console.log('Progress:', progress.percentage)
 * }, [])
 *
 * const throttledProgress = useThrottledCallback(handleProgress, { throttleMs: 200 })
 *
 * // Use in operation:
 * rewrite(text, { onProgress: throttledProgress })
 * ```
 */
export function useThrottledCallback(
  callback: (progress: OperationProgress) => void,
  options: UseProgressThrottleOptions = {}
): (progress: OperationProgress) => void {
  const shouldUpdate = useProgressThrottle(options)

  return useCallback(
    (progress: OperationProgress) => {
      if (shouldUpdate(progress)) {
        callback(progress)
      }
    },
    [callback, shouldUpdate]
  )
}
