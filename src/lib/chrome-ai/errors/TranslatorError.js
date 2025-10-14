/**
 * TranslatorError class
 * Must be in JavaScript due to TypeScript erasableSyntaxOnly compiler option
 * @see TranslatorError.d.ts for type definitions
 */

export class TranslatorError extends Error {
  /**
   * @param {string} message
   * @param {string} code
   * @param {unknown} [cause]
   */
  constructor(message, code, cause) {
    super(message)
    this.name = 'TranslatorError'
    this.code = code
    this.cause = cause

    // Maintains proper stack trace for where error was thrown (only available on V8)
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, TranslatorError)
    }

    // Set the prototype explicitly to ensure instanceof works correctly
    Object.setPrototypeOf(this, TranslatorError.prototype)
  }
}
