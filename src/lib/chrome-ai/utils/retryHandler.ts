import { RewriterError, isRetryableError, isAbortError } from '../errors'
import { TIMEOUTS } from '../constants'

export interface RetryOptions {
  maxAttempts?: number
  baseDelay?: number
  maxDelay?: number
  timeout?: number
  onRetry?: (attempt: number, error: Error) => void
}

const DEFAULT_RETRY_OPTIONS: Required<RetryOptions> = {
  maxAttempts: 3,
  baseDelay: 1000, // 1 second
  maxDelay: 10000, // 10 seconds
  timeout: TIMEOUTS.rewrite,
  onRetry: () => {}, // no-op
}

/**
 * Execute an operation with retry logic and exponential backoff
 * @param operation - Async operation to retry
 * @param options - Retry configuration
 * @returns Result of the operation
 * @throws RewriterError if all retries fail
 */
export async function withRetry<T>(
  operation: () => Promise<T>,
  options: RetryOptions = {}
): Promise<T> {
  const config = { ...DEFAULT_RETRY_OPTIONS, ...options }
  let lastError: Error | undefined

  for (let attempt = 1; attempt <= config.maxAttempts; attempt++) {
    try {
      // Wrap operation with timeout
      const result = await withTimeout(operation(), config.timeout)
      return result
    } catch (error) {
      lastError = error as Error

      // Don't retry if aborted
      if (isAbortError(error)) {
        throw error
      }

      // Don't retry if error is not retryable
      if (!isRetryableError(error)) {
        throw error
      }

      // Don't retry on last attempt
      if (attempt === config.maxAttempts) {
        break
      }

      // Calculate delay with exponential backoff
      const delay = Math.min(config.baseDelay * Math.pow(2, attempt - 1), config.maxDelay)

      // Notify about retry
      config.onRetry(attempt, lastError)

      // Wait before retrying
      await sleep(delay)
    }
  }

  // All retries failed
  throw new RewriterError(
    `Operation failed after ${config.maxAttempts} attempts: ${lastError?.message || 'Unknown error'}`,
    'REWRITE_FAILED',
    lastError
  )
}

/**
 * Wrap a promise with a timeout
 * @param promise - Promise to wrap
 * @param timeoutMs - Timeout in milliseconds
 * @returns Promise that rejects if timeout occurs
 */
export async function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  let timeoutId: ReturnType<typeof setTimeout> | undefined

  const timeoutPromise = new Promise<never>((_, reject) => {
    timeoutId = setTimeout(() => {
      reject(
        new RewriterError(`Operation timed out after ${timeoutMs}ms`, 'REWRITE_FAILED')
      )
    }, timeoutMs)
  })

  try {
    const result = await Promise.race([promise, timeoutPromise])
    if (timeoutId !== undefined) {
      clearTimeout(timeoutId)
    }
    return result
  } catch (error) {
    if (timeoutId !== undefined) {
      clearTimeout(timeoutId)
    }
    throw error
  }
}

/**
 * Sleep for specified milliseconds
 * @param ms - Milliseconds to sleep
 */
function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}
