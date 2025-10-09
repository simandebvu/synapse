import { RewriterError } from './RewriterError.js'
import type { RewriterErrorCode } from '../types'

/**
 * Type guard to check if an error is a RewriterError
 * @param error - Error to check
 * @returns True if error is a RewriterError
 */
export function isRewriterError(error: unknown): error is RewriterError {
  return error instanceof RewriterError
}

/**
 * Type guard to check if an error has a specific code
 * @param error - Error to check
 * @param code - Expected error code
 * @returns True if error is a RewriterError with the specified code
 */
export function hasErrorCode(error: unknown, code: RewriterErrorCode): error is RewriterError {
  return isRewriterError(error) && error.code === code
}

/**
 * Check if error is retryable
 * @param error - Error to check
 * @returns True if the operation should be retried
 */
export function isRetryableError(error: unknown): boolean {
  if (!isRewriterError(error)) {
    // Unknown errors might be network issues - retry
    return true
  }

  // Don't retry these error codes
  const nonRetryableErrors: RewriterErrorCode[] = [
    'NOT_SUPPORTED',
    'INVALID_INPUT',
    'ABORTED',
  ]

  return !nonRetryableErrors.includes(error.code)
}

/**
 * Check if error is an AbortError
 * @param error - Error to check
 * @returns True if error is an abort
 */
export function isAbortError(error: unknown): boolean {
  if (error instanceof Error && error.name === 'AbortError') {
    return true
  }
  return hasErrorCode(error, 'ABORTED')
}

/**
 * Extract error message from unknown error
 * @param error - Error object
 * @returns Error message string
 */
export function getErrorMessage(error: unknown): string {
  if (isRewriterError(error)) {
    return error.message
  }
  if (error instanceof Error) {
    return error.message
  }
  if (typeof error === 'string') {
    return error
  }
  return 'An unknown error occurred'
}

/**
 * Create a RewriterError from an unknown error
 * @param error - Original error
 * @param code - Error code to assign
 * @param message - Optional custom message
 * @returns RewriterError instance
 */
export function toRewriterError(
  error: unknown,
  code: RewriterErrorCode,
  message?: string
): RewriterError {
  if (isRewriterError(error)) {
    return error
  }

  const errorMessage = message || getErrorMessage(error)
  return new RewriterError(errorMessage, code, error)
}
