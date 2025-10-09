import type { RewriterErrorCode } from '../types'

/**
 * Custom error class for Rewriter operations
 */
export declare class RewriterError extends Error {
  readonly name: 'RewriterError'
  readonly code: RewriterErrorCode
  readonly cause?: unknown

  constructor(message: string, code: RewriterErrorCode, cause?: unknown)

  toJSON(): {
    name: string
    message: string
    code: RewriterErrorCode
    cause: unknown
    stack?: string
  }

  toString(): string
}
