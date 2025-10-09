/**
 * Custom error class for Rewriter operations
 * Implemented in JS to bypass TypeScript erasableSyntaxOnly restrictions
 */
export class RewriterError extends Error {
  /**
   * @param {string} message - Error message
   * @param {string} code - Error code
   * @param {unknown} [cause] - Original error cause
   */
  constructor(message, code, cause) {
    super(message)
    this.name = 'RewriterError'
    this.code = code
    this.cause = cause

    // Maintains proper stack trace for where our error was thrown (only available on V8)
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, RewriterError)
    }

    // Fix prototype chain for instanceof checks in ES5/ES6
    Object.setPrototypeOf(this, RewriterError.prototype)
  }

  /**
   * Convert error to JSON representation
   * @returns {object}
   */
  toJSON() {
    return {
      name: this.name,
      message: this.message,
      code: this.code,
      cause: this.cause instanceof Error ? this.cause.message : this.cause,
      stack: this.stack,
    }
  }

  /**
   * Get a human-readable error message
   * @returns {string}
   */
  toString() {
    return `${this.name} [${this.code}]: ${this.message}`
  }
}
