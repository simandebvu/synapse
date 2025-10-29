/**
 * Configuration for safeSerialize
 */
const SERIALIZE_CONFIG = {
  MAX_DEPTH: 100, // Prevent stack overflow
  MAX_STRING_LENGTH: 10000, // Prevent memory exhaustion
  MAX_ARRAY_LENGTH: 1000, // Prevent performance issues
  MAX_OBJECT_KEYS: 1000, // Prevent performance issues
}

/**
 * Dangerous keys that could lead to prototype pollution
 */
const DANGEROUS_KEYS = new Set(['__proto__', 'constructor', 'prototype'])

/**
 * Safely serialize a value, handling circular references, depth limits, and edge cases
 * @param {unknown} value - Value to serialize
 * @param {WeakSet} seen - Set of already-visited objects (pass from caller for performance)
 * @param {number} depth - Current depth in object tree
 * @returns {unknown} Serializable value
 */
function safeSerialize(value, seen, depth = 0) {
  // P0: Depth limit to prevent stack overflow
  if (depth > SERIALIZE_CONFIG.MAX_DEPTH) {
    return '[Max Depth Exceeded]'
  }

  // Handle primitives (null, undefined, string, number, boolean)
  if (value === null || value === undefined) {
    return value
  }

  const type = typeof value

  // Handle strings with size limit
  if (type === 'string') {
    if (value.length > SERIALIZE_CONFIG.MAX_STRING_LENGTH) {
      return value.substring(0, SERIALIZE_CONFIG.MAX_STRING_LENGTH) + '... [Truncated]'
    }
    return value
  }

  // Handle numbers and booleans
  if (type === 'number' || type === 'boolean') {
    return value
  }

  // P1: Handle functions with name preservation
  if (type === 'function') {
    return value.name ? `[Function: ${value.name}]` : '[Function]'
  }

  // P2: Handle BigInt (convert to string with marker)
  if (type === 'bigint') {
    return `[BigInt: ${value.toString()}]`
  }

  // P2: Handle Symbol
  if (type === 'symbol') {
    return `[Symbol: ${value.toString()}]`
  }

  // Handle objects (including arrays and errors)
  if (type === 'object') {
    // P0: Check for circular reference
    if (seen.has(value)) {
      return '[Circular]'
    }

    // Mark this object as seen
    seen.add(value)

    // P1: Handle Date objects
    if (value instanceof Date) {
      try {
        return value.toISOString()
      } catch {
        // Invalid dates throw when calling toISOString()
        return '[Invalid Date]'
      }
    }

    // P1: Handle RegExp objects
    if (value instanceof RegExp) {
      return value.toString()
    }

    // P1: Handle ArrayBuffer
    if (value instanceof ArrayBuffer) {
      return {
        __type: 'ArrayBuffer',
        byteLength: value.byteLength,
        data: `[ArrayBuffer ${value.byteLength} bytes]`,
      }
    }

    // P1: Handle Buffer (Node.js) - MUST come before TypedArray check
    // because Buffer extends Uint8Array
    if (typeof Buffer !== 'undefined' && value instanceof Buffer) {
      return {
        __type: 'Buffer',
        length: value.length,
        data: value.length <= 20 ? value.toString('hex') : `[Buffer ${value.length} bytes]`,
      }
    }

    // P1: Handle TypedArrays (Uint8Array, Int32Array, etc.)
    if (ArrayBuffer.isView(value) && !(value instanceof DataView)) {
      const typedArray = value
      return {
        __type: typedArray.constructor.name,
        length: typedArray.length,
        data:
          typedArray.length <= 10
            ? Array.from(typedArray)
            : `[${typedArray.constructor.name} ${typedArray.length} items]`,
      }
    }

    // P1: Handle DataView
    if (value instanceof DataView) {
      return {
        __type: 'DataView',
        byteLength: value.byteLength,
        byteOffset: value.byteOffset,
      }
    }

    // P1: Handle Map objects (CRITICAL FIX: Serialize keys!)
    if (value instanceof Map) {
      const entries = []
      let count = 0
      for (const [key, val] of value.entries()) {
        if (count++ >= SERIALIZE_CONFIG.MAX_ARRAY_LENGTH) {
          entries.push('[Truncated]')
          break
        }
        // CRITICAL FIX: Serialize BOTH key and value to handle circular keys
        entries.push([safeSerialize(key, seen, depth + 1), safeSerialize(val, seen, depth + 1)])
      }
      return { __type: 'Map', entries }
    }

    // P1: Handle Set objects
    if (value instanceof Set) {
      const values = []
      let count = 0
      for (const val of value.values()) {
        if (count++ >= SERIALIZE_CONFIG.MAX_ARRAY_LENGTH) {
          values.push('[Truncated]')
          break
        }
        values.push(safeSerialize(val, seen, depth + 1))
      }
      return { __type: 'Set', values }
    }

    // P0: Handle Error objects with custom property preservation
    if (value instanceof Error) {
      const serialized = {
        name: value.name,
        message: value.message,
        stack: value.stack,
      }

      // CRITICAL FIX: Minification-safe RewriterError detection
      // Check for 'code' property and name, not constructor.name (breaks with minification)
      const isRewriterError = value.name === 'RewriterError' && 'code' in value
      if (isRewriterError) {
        serialized.code = value.code
      }

      // P1: Preserve Node.js error properties (errno, syscall, code, path, etc.)
      // Common in fs, net, child_process errors
      // Only apply to non-RewriterError errors to avoid duplication
      if (!isRewriterError) {
        const nodeErrorProps = ['errno', 'syscall', 'code', 'path', 'dest', 'port', 'address', 'hostname']
        for (const prop of nodeErrorProps) {
          if (prop in value && value[prop] !== undefined) {
            serialized[prop] = value[prop]
          }
        }
      }

      // Recursively serialize cause if it exists
      if (value.cause !== undefined) {
        serialized.cause = safeSerialize(value.cause, seen, depth + 1)
      }

      return serialized
    }

    // P3: Handle Arrays with size limit
    if (Array.isArray(value)) {
      if (value.length > SERIALIZE_CONFIG.MAX_ARRAY_LENGTH) {
        return [
          ...value.slice(0, SERIALIZE_CONFIG.MAX_ARRAY_LENGTH).map((item) => safeSerialize(item, seen, depth + 1)),
          `[Truncated: ${value.length - SERIALIZE_CONFIG.MAX_ARRAY_LENGTH} more items]`,
        ]
      }
      return value.map((item) => safeSerialize(item, seen, depth + 1))
    }

    // P3: Handle plain objects with size limit
    const serialized = {}
    let keyCount = 0
    let totalKeys = 0
    let reachedLimit = false

    // P2: Add type information for custom class instances
    if (value.constructor && value.constructor !== Object && value.constructor.name !== 'Object') {
      serialized.__className = value.constructor.name
    }

    for (const key in value) {
      // P2 FIX: Security - just skip dangerous keys, don't try to assign
      // (assigning to __proto__ doesn't create own property, it sets prototype)
      if (DANGEROUS_KEYS.has(key)) {
        continue
      }

      if (Object.prototype.hasOwnProperty.call(value, key)) {
        totalKeys++ // Track total for accurate truncation message

        // P3: Limit number of keys - but keep counting for accurate truncation message
        if (!reachedLimit && keyCount++ >= SERIALIZE_CONFIG.MAX_OBJECT_KEYS) {
          reachedLimit = true
          // Continue loop to count remaining keys
        }

        if (!reachedLimit) {
          try {
            serialized[key] = safeSerialize(value[key], seen, depth + 1)
          } catch (error) {
            // P2: Better error messages
            const errorMessage = error instanceof Error ? error.message : String(error)
            serialized[key] = `[Unserializable: ${errorMessage}]`
          }
        }
      }
    }

    // Add truncation message after counting all keys
    if (reachedLimit) {
      serialized.__truncated = `[Truncated: ${totalKeys - SERIALIZE_CONFIG.MAX_OBJECT_KEYS} more keys]`
    }

    return serialized
  }

  // Fallback for any other types
  try {
    return String(value)
  } catch {
    return '[Unserializable]'
  }
}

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
   * Convert error to JSON representation with circular reference handling
   * P2: Performance - create WeakSet once and reuse for all recursive calls
   * @returns {object}
   */
  toJSON() {
    const seen = new WeakSet()
    return {
      name: this.name,
      message: this.message,
      code: this.code,
      cause: safeSerialize(this.cause, seen, 0),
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
