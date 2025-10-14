/**
 * Custom error class for Prompt API (Language Model)
 * Written in JavaScript to bypass TypeScript's erasableSyntaxOnly restriction
 * Type definitions are in PromptError.d.ts
 */
export class PromptError extends Error {
  constructor(message, code, cause) {
    super(message)
    this.name = 'PromptError'
    this.code = code
    this.cause = cause

    // Maintains proper stack trace for where our error was thrown (only available on V8)
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, PromptError)
    }

    // Ensure instanceof works correctly
    Object.setPrototypeOf(this, PromptError.prototype)
  }
}
