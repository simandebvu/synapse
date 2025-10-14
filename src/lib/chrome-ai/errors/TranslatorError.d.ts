import type { TranslatorErrorCode } from '../types'

/**
 * Error class for Translator API operations
 */
export declare class TranslatorError extends Error {
  readonly name: 'TranslatorError'
  readonly code: TranslatorErrorCode
  readonly cause?: unknown

  constructor(message: string, code: TranslatorErrorCode, cause?: unknown)
}
