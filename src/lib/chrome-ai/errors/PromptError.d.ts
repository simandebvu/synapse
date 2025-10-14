import type { PromptErrorCode } from '../types'

/**
 * Custom error class for Prompt API (Language Model) operations
 * This error includes a specific error code to help identify the type of error
 */
export declare class PromptError extends Error {
  readonly name: 'PromptError'
  readonly code: PromptErrorCode
  readonly cause?: unknown

  constructor(message: string, code: PromptErrorCode, cause?: unknown)
}
