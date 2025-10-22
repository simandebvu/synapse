/**
 * Custom error class for Proofreader operations
 * Implemented in JS to bypass TypeScript erasableSyntaxOnly restrictions
 */
export class ProofreaderError extends Error {
  /**
   * @param {string} message - Error message
   * @param {string} code - Error code
   * @param {unknown} [cause] - Original error cause
   */
  constructor(message, code, cause) {
    super(message)
    this.name = 'ProofreaderError'
    this.code = code
    this.cause = cause

    // Maintains proper stack trace for where our error was thrown (only available on V8)
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, ProofreaderError)
    }

    // Fix prototype chain for instanceof checks in ES5/ES6
    Object.setPrototypeOf(this, ProofreaderError.prototype)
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
