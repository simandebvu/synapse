import { ProofreaderError } from './ProofreaderError.js'
import type { ProofreaderErrorCode } from '../types'

/**
 * Type guard to check if an error is a ProofreaderError
 * @param error - Error to check
 * @returns True if error is a ProofreaderError
 */
export function isProofreaderError(error: unknown): error is ProofreaderError {
  return error instanceof ProofreaderError
}

/**
 * Type guard to check if an error has a specific code
 * @param error - Error to check
 * @param code - Expected error code
 * @returns True if error is a ProofreaderError with the specified code
 */
export function hasProofreaderErrorCode(error: unknown, code: ProofreaderErrorCode): error is ProofreaderError {
  return isProofreaderError(error) && error.code === code
}

/**
 * Check if error is retryable
 * @param error - Error to check
 * @returns True if the operation should be retried
 */
export function isRetryableProofreaderError(error: unknown): boolean {
  if (!isProofreaderError(error)) {
    // Unknown errors might be network issues - retry
    return true
  }

  // Don't retry these error codes
  const nonRetryableErrors: ProofreaderErrorCode[] = [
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
export function isProofreaderAbortError(error: unknown): boolean {
  if (error instanceof Error && error.name === 'AbortError') {
    return true
  }
  return hasProofreaderErrorCode(error, 'ABORTED')
}

/**
 * Extract error message from unknown error
 * @param error - Error object
 * @returns Error message string
 */
export function getProofreaderErrorMessage(error: unknown): string {
  if (isProofreaderError(error)) {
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
 * Create a ProofreaderError from an unknown error
 * @param error - Original error
 * @param code - Error code to assign
 * @param message - Optional custom message
 * @returns ProofreaderError instance
 */
export function toProofreaderError(
  error: unknown,
  code: ProofreaderErrorCode,
  message?: string
): ProofreaderError {
  if (isProofreaderError(error)) {
    return error
  }

  const errorMessage = message || getProofreaderErrorMessage(error)
  return new ProofreaderError(errorMessage, code, error)
}
