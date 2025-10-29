import { describe, it, expect } from 'vitest'
import {
  isRewriterError,
  hasErrorCode,
  isRetryableError,
  isAbortError,
  getErrorMessage,
  toRewriterError,
} from './errorGuards'
import { RewriterError } from './RewriterError'
import type { RewriterErrorCode } from '../types'

// Test constants for all error codes
const ALL_ERROR_CODES: RewriterErrorCode[] = [
  'NOT_AVAILABLE',
  'NOT_SUPPORTED',
  'INITIALIZATION_FAILED',
  'REWRITE_FAILED',
  'ABORTED',
  'INVALID_INPUT',
] as const

describe('errorGuards', () => {
  describe('isRewriterError', () => {
    it('should return true for RewriterError instances', () => {
      const error = new RewriterError('Test error', 'NOT_AVAILABLE')
      expect(isRewriterError(error)).toBe(true)
    })

    it('should return false for standard Error instances', () => {
      const error = new Error('Test error')
      expect(isRewriterError(error)).toBe(false)
    })

    it('should return false for non-error values', () => {
      expect(isRewriterError('string')).toBe(false)
      expect(isRewriterError(null)).toBe(false)
      expect(isRewriterError(undefined)).toBe(false)
      expect(isRewriterError({})).toBe(false)
      expect(isRewriterError(42)).toBe(false)
    })
  })

  describe('hasErrorCode', () => {
    it('should return true when error has matching code', () => {
      const error = new RewriterError('Test', 'NOT_AVAILABLE')
      expect(hasErrorCode(error, 'NOT_AVAILABLE')).toBe(true)
    })

    it('should return false when error has different code', () => {
      const error = new RewriterError('Test', 'NOT_AVAILABLE')
      expect(hasErrorCode(error, 'ABORTED')).toBe(false)
    })

    it('should return false for non-RewriterError', () => {
      const error = new Error('Test')
      expect(hasErrorCode(error, 'NOT_AVAILABLE')).toBe(false)
    })

    it('should return false for non-error values', () => {
      expect(hasErrorCode('string', 'NOT_AVAILABLE')).toBe(false)
      expect(hasErrorCode(null, 'ABORTED')).toBe(false)
    })
  })

  describe('isRetryableError', () => {
    it('should return false for NOT_SUPPORTED errors', () => {
      const error = new RewriterError('Not supported', 'NOT_SUPPORTED')
      expect(isRetryableError(error)).toBe(false)
    })

    it('should return false for INVALID_INPUT errors', () => {
      const error = new RewriterError('Invalid input', 'INVALID_INPUT')
      expect(isRetryableError(error)).toBe(false)
    })

    it('should return false for ABORTED errors', () => {
      const error = new RewriterError('Aborted', 'ABORTED')
      expect(isRetryableError(error)).toBe(false)
    })

    it('should return true for NOT_AVAILABLE errors (might be temporary)', () => {
      const error = new RewriterError('Not available', 'NOT_AVAILABLE')
      expect(isRetryableError(error)).toBe(true)
    })

    it('should return true for INITIALIZATION_FAILED errors', () => {
      const error = new RewriterError('Init failed', 'INITIALIZATION_FAILED')
      expect(isRetryableError(error)).toBe(true)
    })

    it('should return true for REWRITE_FAILED errors', () => {
      const error = new RewriterError('Rewrite failed', 'REWRITE_FAILED')
      expect(isRetryableError(error)).toBe(true)
    })

    it('should return true for unknown errors (might be network issues)', () => {
      /**
       * Design Decision: Unknown errors default to retryable.
       *
       * Rationale: This is a "fail-safe" approach that assumes transient failures
       * (network issues, temporary unavailability) are more common than permanent
       * failures. Unknown errors might be:
       * - Network timeouts
       * - Temporary API unavailability
       * - Browser-specific issues
       *
       * This prevents prematurely giving up on operations that might succeed on retry.
       * Applications should implement retry limits/backoff to prevent infinite loops.
       */
      const error = new Error('Network error')
      expect(isRetryableError(error)).toBe(true)
    })

    it('should return true for non-error values (unknown errors)', () => {
      /**
       * Non-error values (string, null, undefined) are treated as unknown errors,
       * which default to retryable. This handles edge cases where error handling
       * code receives unexpected throw values.
       */
      expect(isRetryableError('error string')).toBe(true)
      expect(isRetryableError(null)).toBe(true)
      expect(isRetryableError(undefined)).toBe(true)
    })
  })

  describe('isAbortError', () => {
    it('should return true for Error with name AbortError', () => {
      const error = new Error('Aborted')
      error.name = 'AbortError'
      expect(isAbortError(error)).toBe(true)
    })

    it('should return true for DOMException-like error with AbortError name', () => {
      // DOMException in Node.js/jsdom may not set name property as expected
      // Test with a standard Error that has AbortError name instead
      const error = Object.assign(new Error('Aborted'), { name: 'AbortError' })
      expect(isAbortError(error)).toBe(true)
    })

    it('should return true for RewriterError with ABORTED code', () => {
      const error = new RewriterError('Aborted', 'ABORTED')
      expect(isAbortError(error)).toBe(true)
    })

    it('should return false for other errors', () => {
      expect(isAbortError(new Error('Regular error'))).toBe(false)
      expect(isAbortError(new RewriterError('Test', 'NOT_AVAILABLE'))).toBe(false)
    })

    it('should return false for non-error values', () => {
      expect(isAbortError('string')).toBe(false)
      expect(isAbortError(null)).toBe(false)
      expect(isAbortError(undefined)).toBe(false)
    })
  })

  describe('getErrorMessage', () => {
    it('should extract message from RewriterError', () => {
      const error = new RewriterError('Custom message', 'NOT_AVAILABLE')
      expect(getErrorMessage(error)).toBe('Custom message')
    })

    it('should extract message from standard Error', () => {
      const error = new Error('Standard error message')
      expect(getErrorMessage(error)).toBe('Standard error message')
    })

    it('should return string directly if error is a string', () => {
      expect(getErrorMessage('Error string')).toBe('Error string')
    })

    it('should return default message for unknown error types', () => {
      expect(getErrorMessage(null)).toBe('An unknown error occurred')
      expect(getErrorMessage(undefined)).toBe('An unknown error occurred')
      expect(getErrorMessage(42)).toBe('An unknown error occurred')
      expect(getErrorMessage({})).toBe('An unknown error occurred')
    })

    it('should handle objects with toString', () => {
      const obj = { toString: () => 'Custom toString' }
      expect(getErrorMessage(obj)).toBe('An unknown error occurred')
    })
  })

  describe('toRewriterError', () => {
    it('should return existing RewriterError unchanged', () => {
      const original = new RewriterError('Original', 'NOT_AVAILABLE')
      const result = toRewriterError(original, 'ABORTED')

      expect(result).toBe(original)
      expect(result.code).toBe('NOT_AVAILABLE') // Code not changed
    })

    it('should convert standard Error to RewriterError', () => {
      const original = new Error('Network error')
      const result = toRewriterError(original, 'REWRITE_FAILED')

      expect(result).toBeInstanceOf(RewriterError)
      expect(result.message).toBe('Network error')
      expect(result.code).toBe('REWRITE_FAILED')
      expect(result.cause).toBe(original)
    })

    it('should convert string to RewriterError', () => {
      const result = toRewriterError('Error string', 'INVALID_INPUT')

      expect(result).toBeInstanceOf(RewriterError)
      expect(result.message).toBe('Error string')
      expect(result.code).toBe('INVALID_INPUT')
    })

    it('should use custom message when provided', () => {
      const original = new Error('Original message')
      const result = toRewriterError(original, 'REWRITE_FAILED', 'Custom message')

      expect(result.message).toBe('Custom message')
      expect(result.code).toBe('REWRITE_FAILED')
      expect(result.cause).toBe(original)
    })

    it('should convert unknown types to RewriterError with default message', () => {
      const result = toRewriterError(null, 'NOT_AVAILABLE')

      expect(result).toBeInstanceOf(RewriterError)
      expect(result.message).toBe('An unknown error occurred')
      expect(result.code).toBe('NOT_AVAILABLE')
    })

    it('should preserve cause for non-RewriterError inputs', () => {
      const original = { custom: 'object' }
      const result = toRewriterError(original, 'REWRITE_FAILED', 'Failed')

      expect(result.cause).toBe(original)
    })
  })

  describe('edge cases - multiple errors', () => {
    it('should handle error with nested cause', () => {
      const innerError = new Error('Inner error')
      const outerError = new RewriterError('Outer', 'REWRITE_FAILED', innerError)

      expect(isRewriterError(outerError)).toBe(true)
      expect(getErrorMessage(outerError)).toBe('Outer')
      expect(outerError.cause).toBe(innerError)
    })

    it('should identify non-retryable errors correctly', () => {
      // These errors represent permanent failures that should not be retried
      const nonRetryableErrors = [
        new RewriterError('Not supported', 'NOT_SUPPORTED'),
        new RewriterError('Invalid input', 'INVALID_INPUT'),
        new RewriterError('Aborted', 'ABORTED'),
      ]

      nonRetryableErrors.forEach((error) => {
        expect(isRetryableError(error)).toBe(false)
      })
    })

    it('should identify retryable errors correctly', () => {
      // These errors might be temporary and could succeed on retry
      const retryableErrors = [
        new RewriterError('Not available', 'NOT_AVAILABLE'),
        new RewriterError('Init failed', 'INITIALIZATION_FAILED'),
        new RewriterError('Rewrite failed', 'REWRITE_FAILED'),
      ]

      retryableErrors.forEach((error) => {
        expect(isRetryableError(error)).toBe(true)
      })
    })

    it('should work with all defined error codes', () => {
      // Verify we can create errors with all defined codes
      ALL_ERROR_CODES.forEach((code) => {
        const error = new RewriterError('Test', code)
        expect(error.code).toBe(code)
        expect(isRewriterError(error)).toBe(true)
      })
    })

    it('should handle multiple error types correctly', () => {
      /**
       * Integration test verifying that error guards work correctly with various
       * error types (RewriterError, Error, string, null). This ensures the guards
       * are robust and don't have side effects when processing different inputs.
       */
      const errors = [
        new RewriterError('Error 1', 'NOT_AVAILABLE'),
        new Error('Standard error'),
        new RewriterError('Error 2', 'ABORTED'),
        'string error',
        null,
      ]

      // Verify each guard handles different error types correctly
      expect(isRewriterError(errors[0])).toBe(true)
      expect(isRewriterError(errors[1])).toBe(false)
      expect(isAbortError(errors[2])).toBe(true)
      expect(getErrorMessage(errors[3])).toBe('string error')
      expect(isRetryableError(errors[4])).toBe(true) // Unknown errors are retryable
    })
  })
})
