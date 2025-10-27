import type { ProofreaderErrorCode } from '../types'

/**
 * Custom error class for Proofreader operations
 */
export declare class ProofreaderError extends Error {
  readonly name: 'ProofreaderError'
  readonly code: ProofreaderErrorCode
  readonly cause?: unknown

  constructor(message: string, code: ProofreaderErrorCode, cause?: unknown)

  toJSON(): {
    name: string
    message: string
    code: ProofreaderErrorCode
    cause: unknown
    stack?: string
  }

  toString(): string
}
