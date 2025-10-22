import type { WriterErrorCode } from '../types'

/**
 * Custom error class for Writer operations
 */
export declare class WriterError extends Error {
  readonly name: 'WriterError'
  readonly code: WriterErrorCode
  readonly cause?: unknown

  constructor(message: string, code: WriterErrorCode, cause?: unknown)

  toJSON(): {
    name: string
    message: string
    code: WriterErrorCode
    cause: unknown
    stack?: string
  }

  toString(): string
}
