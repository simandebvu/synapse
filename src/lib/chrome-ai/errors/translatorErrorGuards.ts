import { TranslatorError } from './TranslatorError.js'
import type { TranslatorErrorCode } from '../types'

/**
 * Type guard to check if an error is a TranslatorError
 */
export function isTranslatorError(error: unknown): error is TranslatorError {
  return error instanceof TranslatorError
}

/**
 * Type guard to check if an error has a specific error code
 */
export function hasTranslatorErrorCode(
  error: unknown,
  code: TranslatorErrorCode
): error is TranslatorError {
  return isTranslatorError(error) && error.code === code
}

/**
 * Check if an error is retryable
 * Certain errors should not trigger a retry (invalid input, not supported, aborted)
 */
export function isRetryableTranslatorError(error: unknown): boolean {
  if (!isTranslatorError(error)) {
    // Unknown errors should be retried
    return true
  }

  const nonRetryableErrors: TranslatorErrorCode[] = [
    'NOT_SUPPORTED',
    'INVALID_INPUT',
    'UNSUPPORTED_LANGUAGE',
    'ABORTED',
  ]

  return !nonRetryableErrors.includes(error.code)
}

/**
 * Check if an error is an AbortError
 */
export function isAbortError(error: unknown): boolean {
  return error instanceof Error && error.name === 'AbortError'
}
