/**
 * useRetryableOperation Hook
 *
 * React hook for managing retryable operations with state tracking.
 *
 * Features:
 * - Automatic retry with exponential backoff
 * - State management (idle, loading, success, error)
 * - Retry attempt tracking
 * - Toast notifications on retry and failure
 * - Configurable retry options
 *
 * Usage:
 * ```tsx
 * const { execute, retry, state, error, currentAttempt } = useRetryableOperation({
 *   operation: async () => await fetchData(),
 *   maxAttempts: 3,
 *   onSuccess: (data) => console.log('Success!', data),
 *   onError: (error) => console.error('Failed', error),
 * })
 * ```
 */

import { showErrorToast, showInfoToast, showSuccessToast } from '@/lib/feedback/toastManager'
import { withRetry, type RetryOptions } from '@/lib/chrome-ai/utils/retryHandler'
import { useState, useCallback } from 'react'

type OperationState = 'idle' | 'loading' | 'success' | 'error'

interface UseRetryableOperationOptions<T> {
  operation: () => Promise<T>
  maxAttempts?: number
  baseDelay?: number
  maxDelay?: number
  timeout?: number
  onSuccess?: (result: T) => void
  onError?: (error: Error) => void
  showToasts?: boolean
  successMessage?: string
  errorMessage?: string
}

interface UseRetryableOperationReturn<T> {
  execute: () => Promise<void>
  retry: () => Promise<void>
  reset: () => void
  state: OperationState
  data: T | null
  error: Error | null
  currentAttempt: number
  maxAttempts: number
  isLoading: boolean
  isError: boolean
  isSuccess: boolean
}

export const useRetryableOperation = <T = unknown>({
  operation,
  maxAttempts = 3,
  baseDelay = 1000,
  maxDelay = 10000,
  timeout,
  onSuccess,
  onError,
  showToasts = true,
  successMessage = 'Operation completed successfully',
  errorMessage = 'Operation failed',
}: UseRetryableOperationOptions<T>): UseRetryableOperationReturn<T> => {
  const [state, setState] = useState<OperationState>('idle')
  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState<Error | null>(null)
  const [currentAttempt, setCurrentAttempt] = useState(0)

  const reset = useCallback(() => {
    setState('idle')
    setData(null)
    setError(null)
    setCurrentAttempt(0)
  }, [])

  const executeOperation = useCallback(async () => {
    setState('loading')
    setError(null)
    setCurrentAttempt(0)

    try {
      const retryOptions: RetryOptions = {
        maxAttempts,
        baseDelay,
        maxDelay,
        timeout,
        onRetry: (attempt) => {
          setCurrentAttempt(attempt)

          if (showToasts) {
            showInfoToast(`Retrying operation`, {
              message: `Attempt ${attempt + 1} of ${maxAttempts}`,
              duration: 3000,
            })
          }
        },
      }

      const result = await withRetry(operation, retryOptions)

      setData(result)
      setState('success')
      setCurrentAttempt(0) // Reset on success

      if (showToasts) {
        showSuccessToast(successMessage, {
          duration: 4000,
        })
      }

      onSuccess?.(result)
    } catch (err) {
      const operationError = err instanceof Error ? err : new Error(String(err))

      setError(operationError)
      setState('error')

      if (showToasts) {
        showErrorToast(errorMessage, {
          message: operationError.message,
          duration: 7000,
        })
      }

      onError?.(operationError)
    }
  }, [
    operation,
    maxAttempts,
    baseDelay,
    maxDelay,
    timeout,
    showToasts,
    successMessage,
    errorMessage,
    onSuccess,
    onError,
  ])

  const retry = useCallback(async () => {
    if (state === 'error') {
      await executeOperation()
    }
  }, [state, executeOperation])

  return {
    execute: executeOperation,
    retry,
    reset,
    state,
    data,
    error,
    currentAttempt,
    maxAttempts,
    isLoading: state === 'loading',
    isError: state === 'error',
    isSuccess: state === 'success',
  }
}
