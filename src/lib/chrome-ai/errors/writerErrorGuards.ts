import { WriterError } from './WriterError.js'
import type { WriterErrorCode } from '../types'

/**
 * Type guard to check if an error is a WriterError
 * @param error - Error to check
 * @returns True if error is a WriterError
 */
export function isWriterError(error: unknown): error is WriterError {
  return error instanceof WriterError
}

/**
 * Type guard to check if an error has a specific code
 * @param error - Error to check
 * @param code - Expected error code
 * @returns True if error is a WriterError with the specified code
 */
export function hasWriterErrorCode(error: unknown, code: WriterErrorCode): error is WriterError {
  return isWriterError(error) && error.code === code
}

/**
 * Check if error is retryable
 * @param error - Error to check
 * @returns True if the operation should be retried
 */
export function isRetryableWriterError(error: unknown): boolean {
  if (!isWriterError(error)) {
    // Unknown errors might be network issues - retry
    return true
  }

  // Don't retry these error codes
  const nonRetryableErrors: WriterErrorCode[] = [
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
export function isWriterAbortError(error: unknown): boolean {
  if (error instanceof Error && error.name === 'AbortError') {
    return true
  }
  return hasWriterErrorCode(error, 'ABORTED')
}

/**
 * Extract error message from unknown error
 * @param error - Error object
 * @returns Error message string
 */
export function getWriterErrorMessage(error: unknown): string {
  if (isWriterError(error)) {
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
 * Create a WriterError from an unknown error
 * @param error - Original error
 * @param code - Error code to assign
 * @param message - Optional custom message
 * @returns WriterError instance
 */
export function toWriterError(
  error: unknown,
  code: WriterErrorCode,
  message?: string
): WriterError {
  if (isWriterError(error)) {
    return error
  }

  const errorMessage = message || getWriterErrorMessage(error)
  return new WriterError(errorMessage, code, error)
}
