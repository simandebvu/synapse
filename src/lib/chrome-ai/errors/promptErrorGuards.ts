import { PromptError } from './PromptError.js'
import type { PromptErrorCode } from '../types'

/**
 * Type guard to check if an error is a PromptError
 */
export function isPromptError(error: unknown): error is PromptError {
  return error instanceof PromptError
}

/**
 * Type guard to check if an error is a DOMException with name 'AbortError'
 * This is the error thrown when an AbortSignal is triggered
 */
export function isPromptAbortError(error: unknown): error is DOMException {
  return error instanceof DOMException && error.name === 'AbortError'
}

/**
 * Determines if a PromptError is retryable
 * Some errors should not trigger a retry (e.g., invalid input, aborted, not supported)
 */
export function isRetryablePromptError(error: unknown): boolean {
  if (!isPromptError(error)) {
    // Unknown errors are retryable by default
    return true
  }

  const nonRetryableErrors: PromptErrorCode[] = [
    'NOT_SUPPORTED',
    'INVALID_INPUT',
    'ABORTED',
  ]

  return !nonRetryableErrors.includes(error.code)
}
