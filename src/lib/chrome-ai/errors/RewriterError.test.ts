/* eslint-disable @typescript-eslint/no-explicit-any */
import { describe, it, expect } from 'vitest'
import { RewriterError } from './RewriterError.js'

// Test constants for all error codes
const ALL_ERROR_CODES = [
  'NOT_AVAILABLE',
  'NOT_SUPPORTED',
  'INITIALIZATION_FAILED',
  'REWRITE_FAILED',
  'ABORTED',
  'INVALID_INPUT',
] as const

describe('RewriterError', () => {
  describe('constructor', () => {
    it('should create error with message and code', () => {
      const error = new RewriterError('Test message', 'NOT_AVAILABLE')

      expect(error.message).toBe('Test message')
      expect(error.code).toBe('NOT_AVAILABLE')
      expect(error.name).toBe('RewriterError')
    })

    it('should create error with cause', () => {
      const cause = new Error('Original error')
      const error = new RewriterError('Wrapped', 'REWRITE_FAILED', cause)

      expect(error.cause).toBe(cause)
    })

    it('should create error without cause', () => {
      const error = new RewriterError('No cause', 'ABORTED')

      expect(error.cause).toBeUndefined()
    })

    it('should have stack trace', () => {
      const error = new RewriterError('Test', 'NOT_AVAILABLE')

      expect(error.stack).toBeDefined()
      expect(error.stack).toContain('RewriterError')
    })
  })

  describe('instanceof checks', () => {
    it('should pass instanceof RewriterError', () => {
      const error = new RewriterError('Test', 'NOT_AVAILABLE')

      expect(error instanceof RewriterError).toBe(true)
    })

    it('should pass instanceof Error', () => {
      const error = new RewriterError('Test', 'NOT_AVAILABLE')

      expect(error instanceof Error).toBe(true)
    })

    it('should work in try-catch', () => {
      try {
        throw new RewriterError('Test error', 'REWRITE_FAILED')
      } catch (error) {
        expect(error).toBeInstanceOf(RewriterError)
        if (error instanceof RewriterError) {
          expect(error.code).toBe('REWRITE_FAILED')
        }
      }
    })
  })

  describe('toJSON', () => {
    it('should serialize to JSON with all properties', () => {
      const error = new RewriterError('Test message', 'NOT_AVAILABLE')
      const json = error.toJSON()

      expect(json).toMatchObject({
        name: 'RewriterError',
        message: 'Test message',
        code: 'NOT_AVAILABLE',
      })
      expect(json.stack).toBeDefined()
    })

    it('should serialize cause when it is an Error', () => {
      const cause = new Error('Original error')
      const error = new RewriterError('Wrapped', 'REWRITE_FAILED', cause)
      const json = error.toJSON()

      // New behavior: Error causes are serialized as objects with full details
      expect(json.cause).toMatchObject({
        name: 'Error',
        message: 'Original error',
      })
      expect((json.cause as any).stack).toBeDefined()
    })

    it('should serialize cause when it is not an Error', () => {
      const error = new RewriterError('Test', 'ABORTED', 'string cause')
      const json = error.toJSON()

      expect(json.cause).toBe('string cause')
    })

    it('should include undefined cause when not provided', () => {
      const error = new RewriterError('Test', 'NOT_AVAILABLE')
      const json = error.toJSON()

      expect(json.cause).toBeUndefined()
    })

    it('should be JSON.stringify compatible', () => {
      const error = new RewriterError('Test', 'NOT_AVAILABLE')
      const jsonString = JSON.stringify(error)
      const parsed = JSON.parse(jsonString)

      expect(parsed.name).toBe('RewriterError')
      expect(parsed.message).toBe('Test')
      expect(parsed.code).toBe('NOT_AVAILABLE')
    })
  })

  describe('toString', () => {
    it('should return formatted error string', () => {
      const error = new RewriterError('Test message', 'NOT_AVAILABLE')

      expect(error.toString()).toBe('RewriterError [NOT_AVAILABLE]: Test message')
    })

    it('should include all error codes correctly', () => {
      ALL_ERROR_CODES.forEach((code) => {
        const error = new RewriterError('Test', code)
        const str = error.toString()

        expect(str).toContain(code)
        expect(str).toContain('RewriterError')
        expect(str).toContain('Test')
      })
    })

    it('should format message with special characters', () => {
      const error = new RewriterError('Message: "quoted" & special', 'REWRITE_FAILED')
      const str = error.toString()

      expect(str).toContain('Message: "quoted" & special')
    })
  })

  describe('error chaining', () => {
    it('should preserve nested error chain', () => {
      const innerError = new Error('Inner error')
      const middleError = new RewriterError('Middle', 'REWRITE_FAILED', innerError)
      const outerError = new RewriterError('Outer', 'INITIALIZATION_FAILED', middleError)

      expect(outerError.cause).toBe(middleError)
      expect((outerError.cause as RewriterError).cause).toBe(innerError)
    })

    it('should handle non-Error causes', () => {
      const error = new RewriterError('Test', 'ABORTED', { custom: 'object' })

      expect(error.cause).toEqual({ custom: 'object' })
    })
  })

  describe('edge cases', () => {
    it('should handle empty message', () => {
      const error = new RewriterError('', 'NOT_AVAILABLE')

      expect(error.message).toBe('')
      expect(error.toString()).toBe('RewriterError [NOT_AVAILABLE]: ')
    })

    it('should handle very long messages', () => {
      const LONG_MESSAGE_LENGTH = 10000
      const longMessage = 'A'.repeat(LONG_MESSAGE_LENGTH)
      const error = new RewriterError(longMessage, 'REWRITE_FAILED')

      expect(error.message).toBe(longMessage)
      expect(error.message.length).toBe(LONG_MESSAGE_LENGTH)
    })

    it('should handle null cause', () => {
      const error = new RewriterError('Test', 'ABORTED', null)

      expect(error.cause).toBeNull()
    })

    it('should handle undefined cause explicitly', () => {
      const error = new RewriterError('Test', 'ABORTED', undefined)

      expect(error.cause).toBeUndefined()
    })

    it('should handle numeric cause', () => {
      const error = new RewriterError('Test', 'REWRITE_FAILED', 42)
      const json = error.toJSON()

      expect(json.cause).toBe(42)
    })

    it('should handle object cause in toJSON', () => {
      const cause = { code: 'ERR_001', details: 'Something went wrong' }
      const error = new RewriterError('Test', 'REWRITE_FAILED', cause)
      const json = error.toJSON()

      expect(json.cause).toEqual(cause)
    })

    it('should handle circular references in cause', () => {
      /**
       * Circular Reference Handling
       *
       * The toJSON() method uses a safeSerialize() helper that detects circular
       * references using a WeakSet. When a circular reference is encountered,
       * it's replaced with the string "[Circular]".
       *
       * This ensures errors are always safely serializable with JSON.stringify,
       * even when the cause contains circular object graphs.
       */
      const circularCause: any = { foo: 'bar' }
      circularCause.self = circularCause

      const error = new RewriterError('Test', 'REWRITE_FAILED', circularCause)

      // toJSON() should not throw
      error.toJSON()
      expect(() => error.toJSON()).not.toThrow()

      // JSON.stringify() should now work (no throw)
      expect(() => JSON.stringify(error)).not.toThrow()

      // The circular reference should be replaced with "[Circular]"
      const stringified = JSON.stringify(error)
      expect(stringified).toContain('[Circular]')

      // Verify the structure is preserved
      const parsed = JSON.parse(stringified)
      expect(parsed.name).toBe('RewriterError')
      expect(parsed.code).toBe('REWRITE_FAILED')
      expect(parsed.cause).toBeDefined()
      expect(parsed.cause.foo).toBe('bar')
      expect(parsed.cause.self).toBe('[Circular]')
    })
  })

  describe('prototype chain', () => {
    it('should have correct prototype', () => {
      const error = new RewriterError('Test', 'NOT_AVAILABLE')

      expect(Object.getPrototypeOf(error)).toBe(RewriterError.prototype)
    })

    it('should inherit from Error prototype', () => {
      const error = new RewriterError('Test', 'NOT_AVAILABLE')

      expect(error.constructor).toBe(RewriterError)
      expect(error.constructor.prototype).toBe(RewriterError.prototype)
    })
  })

  describe('all error codes', () => {
    it('should work with all defined error codes', () => {
      ALL_ERROR_CODES.forEach((code) => {
        const error = new RewriterError('Test error', code)

        expect(error.code).toBe(code)
        expect(error.message).toBe('Test error')
        expect(error.name).toBe('RewriterError')
        expect(error).toBeInstanceOf(RewriterError)
        expect(error).toBeInstanceOf(Error)

        // Test serialization
        const json = error.toJSON()
        expect(json.code).toBe(code)

        // Test toString
        const str = error.toString()
        expect(str).toContain(code)
      })
    })
  })

  describe('safeSerialize - comprehensive edge cases', () => {
    describe('P0: Depth limit protection', () => {
      it('should handle deeply nested objects without stack overflow', () => {
        // Create object nested 150 levels deep (exceeds MAX_DEPTH of 100)
        let deep: any = { value: 'bottom' }
        for (let i = 0; i < 150; i++) {
          deep = { level: i, nested: deep }
        }

        const error = new RewriterError('Deep nesting test', 'REWRITE_FAILED', deep)

        // Should not throw
        expect(() => error.toJSON()).not.toThrow()
        expect(() => JSON.stringify(error)).not.toThrow()

        // Should contain depth limit marker
        const stringified = JSON.stringify(error)
        expect(stringified).toContain('[Max Depth Exceeded]')
      })

      it('should handle deeply nested arrays', () => {
        // Create array nested 150 levels deep
        let deep: any = ['bottom']
        for (let i = 0; i < 150; i++) {
          deep = [deep]
        }

        const error = new RewriterError('Deep array test', 'REWRITE_FAILED', deep)
        expect(() => JSON.stringify(error)).not.toThrow()
      })
    })

    describe('P0: RewriterError code preservation in nested errors', () => {
      it('should preserve code when RewriterError is nested as cause', () => {
        const innerError = new RewriterError('Inner error', 'NOT_AVAILABLE')
        const outerError = new RewriterError('Outer error', 'REWRITE_FAILED', innerError)

        const json = outerError.toJSON()

        // P0 FIX: Code should be preserved
        expect((json.cause as any).code).toBe('NOT_AVAILABLE')
        expect((json.cause as any).name).toBe('RewriterError')
        expect((json.cause as any).message).toBe('Inner error')
      })

      it('should preserve code through multiple error chains', () => {
        const error1 = new RewriterError('Error 1', 'NOT_AVAILABLE')
        const error2 = new RewriterError('Error 2', 'INITIALIZATION_FAILED', error1)
        const error3 = new RewriterError('Error 3', 'REWRITE_FAILED', error2)

        const json = error3.toJSON()

        expect(json.code).toBe('REWRITE_FAILED')
        expect((json.cause as any).code).toBe('INITIALIZATION_FAILED')
        expect((json.cause as any).cause.code).toBe('NOT_AVAILABLE')
      })
    })

    describe('P1: Special object types', () => {
      it('should serialize Date objects to ISO strings', () => {
        const date = new Date('2024-01-15T10:30:00.000Z')
        const error = new RewriterError('Test', 'REWRITE_FAILED', { timestamp: date })

        const json = error.toJSON()
        expect((json.cause as any).timestamp).toBe('2024-01-15T10:30:00.000Z')
      })

      it('should handle invalid Date objects', () => {
        const invalidDate = new Date('not-a-valid-date')
        expect(isNaN(invalidDate.getTime())).toBe(true)

        // Test as direct cause (the critical fix)
        const error1 = new RewriterError('Test', 'REWRITE_FAILED', invalidDate)
        expect(() => error1.toJSON()).not.toThrow()
        const json1 = error1.toJSON()
        expect(json1.cause).toBe('[Invalid Date]')

        // Test as property (should also work)
        const error2 = new RewriterError('Test', 'REWRITE_FAILED', { date: invalidDate })
        expect(() => error2.toJSON()).not.toThrow()
        const json2 = error2.toJSON()
        expect((json2.cause as any).date).toBe('[Invalid Date]')
      })

      it('should serialize RegExp objects to strings', () => {
        const pattern = /test-pattern/gi
        const error = new RewriterError('Test', 'REWRITE_FAILED', { regex: pattern })

        const json = error.toJSON()
        expect((json.cause as any).regex).toBe('/test-pattern/gi')
      })

      it('should serialize Map objects with entries', () => {
        const map = new Map<string, any>([
          ['key1', 'value1'],
          ['key2', 42],
        ])
        const error = new RewriterError('Test', 'REWRITE_FAILED', { metadata: map })

        const json = error.toJSON()
        expect((json.cause as any).metadata).toEqual({
          __type: 'Map',
          entries: [
            ['key1', 'value1'],
            ['key2', 42],
          ],
        })
      })

      it('should serialize Set objects with values', () => {
        const set = new Set([1, 2, 3, 'four'])
        const error = new RewriterError('Test', 'REWRITE_FAILED', { tags: set })

        const json = error.toJSON()
        expect((json.cause as any).tags).toEqual({
          __type: 'Set',
          values: [1, 2, 3, 'four'],
        })
      })

      it('should handle mixed special objects', () => {
        const cause = {
          date: new Date('2024-01-01'),
          pattern: /test/,
          map: new Map([['a', 1]]),
          set: new Set([1, 2]),
        }
        const error = new RewriterError('Test', 'REWRITE_FAILED', cause)

        expect(() => JSON.stringify(error)).not.toThrow()
        const json = error.toJSON()
        expect((json.cause as any).date).toContain('2024-01-01')
        expect((json.cause as any).pattern).toBe('/test/')
        expect((json.cause as any).map.__type).toBe('Map')
        expect((json.cause as any).set.__type).toBe('Set')
      })
    })

    describe('P1: Function name preservation', () => {
      it('should preserve function names', () => {
        function myValidator() {
          return true
        }
        const error = new RewriterError('Test', 'REWRITE_FAILED', { validator: myValidator })

        const json = error.toJSON()
        expect((json.cause as any).validator).toBe('[Function: myValidator]')
      })

      it('should handle anonymous functions', () => {
        const error = new RewriterError('Test', 'REWRITE_FAILED', {
          fn: function () {
            return true
          },
        })

        const json = error.toJSON()
        // Note: Function expressions get the property name as their name in some environments
        expect((json.cause as any).fn).toMatch(/\[Function(: fn)?\]/)
      })
    })

    describe('P2: Type handling', () => {
      it('should handle BigInt values', () => {
        const error = new RewriterError('Test', 'REWRITE_FAILED', {
          count: 9007199254740991n,
        })

        const json = error.toJSON()
        expect((json.cause as any).count).toBe('[BigInt: 9007199254740991]')
      })

      it('should handle Symbol values', () => {
        const sym = Symbol('test-symbol')
        const error = new RewriterError('Test', 'REWRITE_FAILED', { id: sym })

        const json = error.toJSON()
        expect((json.cause as any).id).toContain('[Symbol:')
        expect((json.cause as any).id).toContain('test-symbol')
      })
    })

    describe('P3: Size limits', () => {
      it('should truncate very long strings', () => {
        const longString = 'x'.repeat(15000) // Exceeds MAX_STRING_LENGTH of 10000
        const error = new RewriterError('Test', 'REWRITE_FAILED', { data: longString })

        const json = error.toJSON()
        expect((json.cause as any).data).toContain('[Truncated]')
        expect((json.cause as any).data.length).toBeLessThan(longString.length)
      })

      it('should truncate very large arrays', () => {
        const largeArray = Array.from({ length: 1500 }, (_, i) => i) // Exceeds MAX_ARRAY_LENGTH
        const error = new RewriterError('Test', 'REWRITE_FAILED', { items: largeArray })

        const json = error.toJSON()
        expect(Array.isArray((json.cause as any).items)).toBe(true)
        expect((json.cause as any).items.length).toBeLessThan(largeArray.length)
        expect(JSON.stringify((json.cause as any).items)).toContain('[Truncated:')
      })

      it('should truncate objects with too many keys', () => {
        const largeObject: any = {}
        for (let i = 0; i < 1500; i++) {
          // Exceeds MAX_OBJECT_KEYS
          largeObject[`key${i}`] = i
        }
        const error = new RewriterError('Test', 'REWRITE_FAILED', largeObject)

        const json = error.toJSON()
        expect((json.cause as any).__truncated).toBeDefined()
        expect((json.cause as any).__truncated).toContain('[Truncated:')
      })

      it('should truncate large Map objects', () => {
        const largeMap = new Map()
        for (let i = 0; i < 1500; i++) {
          largeMap.set(`key${i}`, i)
        }
        const error = new RewriterError('Test', 'REWRITE_FAILED', { map: largeMap })

        const json = error.toJSON()
        expect((json.cause as any).map.entries.length).toBeLessThan(largeMap.size)
        expect(JSON.stringify((json.cause as any).map)).toContain('[Truncated]')
      })
    })

    describe('P3: Security - dangerous keys', () => {
      it('should skip __proto__ key when explicitly set as own property', () => {
        /**
         * Security Note: __proto__ is a special property that affects the prototype chain.
         * Even when we try to set it in the serialized object, it affects the prototype
         * rather than creating an own property. Our code DOES skip it (it's in DANGEROUS_KEYS),
         * but we can't verify it by checking json.cause.__proto__ because that accesses
         * the prototype chain, not an own property.
         *
         * The important thing is that the dangerous value doesn't get serialized at all.
         */
        const cause: any = { safe: 'value', dangerous: 'data' }
        Object.defineProperty(cause, '__proto__', {
          value: { polluted: true },
          enumerable: true,
        })

        const error = new RewriterError('Test', 'REWRITE_FAILED', cause)
        const json = error.toJSON()

        // Verify safe property is preserved
        expect((json.cause as any).safe).toBe('value')

        // Verify __proto__ is not in the serialized object as an own property
        expect(Object.hasOwnProperty.call(json.cause, '__proto__')).toBe(false)

        // Verify the serialized object doesn't have the pollution
        expect(Object.keys(json.cause as any)).not.toContain('__proto__')
      })

      it('should skip constructor key', () => {
        const cause = { constructor: 'dangerous', safe: 'value' }
        const error = new RewriterError('Test', 'REWRITE_FAILED', cause)

        const json = error.toJSON()
        // Constructor/prototype are auto-inherited, check they're not the dangerous value
        expect((json.cause as any).safe).toBe('value')
        expect((json.cause as any).constructor).not.toBe('dangerous')
      })

      it('should skip prototype key', () => {
        const cause = { prototype: 'dangerous', safe: 'value' }
        const error = new RewriterError('Test', 'REWRITE_FAILED', cause)

        const json = error.toJSON()
        expect((json.cause as any).safe).toBe('value')
        expect((json.cause as any).prototype).not.toBe('dangerous')
      })
    })

    describe('P2: Better error messages', () => {
      it('should provide error details for unserializable properties', () => {
        const cause = {
          get throwingGetter() {
            throw new Error('Getter failed')
          },
        }
        const error = new RewriterError('Test', 'REWRITE_FAILED', cause)

        const json = error.toJSON()
        expect((json.cause as any).throwingGetter).toContain('[Unserializable:')
        expect((json.cause as any).throwingGetter).toContain('Getter failed')
      })
    })

    describe('Edge cases - mixed scenarios', () => {
      it('should handle circular references in arrays', () => {
        const arr: any[] = [1, 2, 3]
        arr.push(arr) // Circular reference

        const error = new RewriterError('Test', 'REWRITE_FAILED', { data: arr })
        expect(() => JSON.stringify(error)).not.toThrow()

        const stringified = JSON.stringify(error)
        expect(stringified).toContain('[Circular]')
      })

      it('should handle null prototype objects', () => {
        const nullProto = Object.create(null)
        nullProto.key = 'value'

        const error = new RewriterError('Test', 'REWRITE_FAILED', nullProto)
        expect(() => JSON.stringify(error)).not.toThrow()

        const json = error.toJSON()
        expect((json.cause as any).key).toBe('value')
      })

      it('should handle complex nested structures with multiple edge cases', () => {
        const circular: any = { type: 'circular' }
        circular.self = circular

        const complex = {
          date: new Date('2024-01-01'),
          regex: /test/gi,
          map: new Map([['key', 'value']]),
          set: new Set([1, 2, 3]),
          fn: function namedFn() {
            return true
          },
          bigint: 123n,
          symbol: Symbol('test'),
          circular,
          nested: {
            deep: {
              deeper: {
                value: 'test',
              },
            },
          },
        }

        const error = new RewriterError('Complex test', 'REWRITE_FAILED', complex)

        // Should handle everything without crashing
        expect(() => error.toJSON()).not.toThrow()
        expect(() => JSON.stringify(error)).not.toThrow()

        const json = error.toJSON()
        expect((json.cause as any).date).toContain('2024-01-01')
        expect((json.cause as any).regex).toBe('/test/gi')
        expect((json.cause as any).fn).toBe('[Function: namedFn]')
        expect((json.cause as any).circular.self).toBe('[Circular]')
      })
    })

    describe('CRITICAL FIXES - Production issues', () => {
      it('should serialize Map keys to prevent circular ref crashes', () => {
        const map = new Map()
        const circularKey: any = { name: 'circularKey' }
        circularKey.self = circularKey
        map.set(circularKey, 'value')
        map.set('normalKey', 'normalValue')

        const error = new RewriterError('Test', 'REWRITE_FAILED', { map })

        // Should not throw
        expect(() => error.toJSON()).not.toThrow()
        expect(() => JSON.stringify(error)).not.toThrow()

        const json = error.toJSON()
        expect((json.cause as any).map.__type).toBe('Map')
        expect((json.cause as any).map.entries).toHaveLength(2)

        // First entry has circular key (object with circular reference inside)
        expect(typeof (json.cause as any).map.entries[0][0]).toBe('object')
        expect((json.cause as any).map.entries[0][0].name).toBe('circularKey')
        expect((json.cause as any).map.entries[0][0].self).toBe('[Circular]')
        expect((json.cause as any).map.entries[0][1]).toBe('value')

        // Second entry is normal
        expect((json.cause as any).map.entries[1][0]).toBe('normalKey')
        expect((json.cause as any).map.entries[1][1]).toBe('normalValue')
      })

      it('should use minification-safe RewriterError detection', () => {
        const innerError = new RewriterError('Inner', 'NOT_AVAILABLE')
        const outerError = new RewriterError('Outer', 'REWRITE_FAILED', innerError)

        // Simulate minification by changing constructor.name
        Object.defineProperty(innerError.constructor, 'name', {
          value: 'r', // Minified name
          configurable: true,
        })

        const json = outerError.toJSON()

        // Code should still be preserved because we check value.name, not constructor.name
        expect((json.cause as any).code).toBe('NOT_AVAILABLE')
        expect((json.cause as any).name).toBe('RewriterError')

        // Restore original name for other tests
        Object.defineProperty(innerError.constructor, 'name', {
          value: 'RewriterError',
          configurable: true,
        })
      })

      it('should preserve Node.js error properties', () => {
        // Simulate a Node.js fs error
        const fsError: any = new Error('ENOENT: no such file or directory')
        fsError.errno = -2
        fsError.code = 'ENOENT'
        fsError.syscall = 'open'
        fsError.path = '/nonexistent/file.txt'

        const error = new RewriterError('File operation failed', 'REWRITE_FAILED', fsError)
        const json = error.toJSON()

        // All Node.js error properties should be preserved
        expect((json.cause as any).errno).toBe(-2)
        expect((json.cause as any).code).toBe('ENOENT') // No collision since cause is a regular Error
        expect((json.cause as any).syscall).toBe('open')
        expect((json.cause as any).path).toBe('/nonexistent/file.txt')
      })

      it('should handle nested RewriterErrors with Node.js error causes', () => {
        // Test that RewriterErrors can be nested and Node.js error properties
        // are preserved correctly at each level
        const fsError: any = new Error('ENOENT')
        fsError.code = 'ENOENT'
        fsError.errno = -2

        const innerError = new RewriterError('Inner error', 'REWRITE_FAILED', fsError)
        const outerError = new RewriterError('Outer error', 'REWRITE_FAILED', innerError)

        const json = outerError.toJSON()

        // Outer wraps inner RewriterError
        expect((json.cause as any).code).toBe('REWRITE_FAILED') // RewriterError's own code
        expect((json.cause as any).name).toBe('RewriterError')

        // Inner's cause is the fs error - no collision since it's a regular Error
        expect((json.cause as any).cause.code).toBe('ENOENT') // Preserved as 'code'
        expect((json.cause as any).cause.errno).toBe(-2)
      })
    })

    describe('P1: Binary data handling', () => {
      it('should handle Buffer objects', () => {
        if (typeof Buffer === 'undefined') {
          // Skip in browser
          return
        }

        const buffer = Buffer.from('hello world')
        const error = new RewriterError('Test', 'REWRITE_FAILED', { buffer })

        const json = error.toJSON()
        expect((json.cause as any).buffer.__type).toBe('Buffer')
        expect((json.cause as any).buffer.length).toBe(11)
        expect((json.cause as any).buffer.data).toContain('68656c6c6f') // hex for 'hello'
      })

      it('should handle large Buffer objects', () => {
        if (typeof Buffer === 'undefined') return

        const largeBuffer = Buffer.alloc(100)
        const error = new RewriterError('Test', 'REWRITE_FAILED', { buffer: largeBuffer })

        const json = error.toJSON()
        expect((json.cause as any).buffer.__type).toBe('Buffer')
        expect((json.cause as any).buffer.length).toBe(100)
        expect((json.cause as any).buffer.data).toContain('[Buffer 100 bytes]')
      })

      it('should handle ArrayBuffer', () => {
        const ab = new ArrayBuffer(16)
        const error = new RewriterError('Test', 'REWRITE_FAILED', { ab })

        const json = error.toJSON()
        expect((json.cause as any).ab.__type).toBe('ArrayBuffer')
        expect((json.cause as any).ab.byteLength).toBe(16)
        expect((json.cause as any).ab.data).toContain('[ArrayBuffer 16 bytes]')
      })

      it('should handle Uint8Array', () => {
        const u8 = new Uint8Array([1, 2, 3, 4, 5])
        const error = new RewriterError('Test', 'REWRITE_FAILED', { u8 })

        const json = error.toJSON()
        expect((json.cause as any).u8.__type).toBe('Uint8Array')
        expect((json.cause as any).u8.length).toBe(5)
        expect((json.cause as any).u8.data).toEqual([1, 2, 3, 4, 5])
      })

      it('should handle large TypedArray', () => {
        const large = new Uint32Array(100)
        const error = new RewriterError('Test', 'REWRITE_FAILED', { large })

        const json = error.toJSON()
        expect((json.cause as any).large.__type).toBe('Uint32Array')
        expect((json.cause as any).large.length).toBe(100)
        expect((json.cause as any).large.data).toContain('[Uint32Array 100 items]')
      })

      it('should handle DataView', () => {
        const ab = new ArrayBuffer(8)
        const dv = new DataView(ab, 2, 4)
        const error = new RewriterError('Test', 'REWRITE_FAILED', { dv })

        const json = error.toJSON()
        expect((json.cause as any).dv.__type).toBe('DataView')
        expect((json.cause as any).dv.byteLength).toBe(4)
        expect((json.cause as any).dv.byteOffset).toBe(2)
      })

      it('should handle mixed binary types', () => {
        const cause = {
          buffer: typeof Buffer !== 'undefined' ? Buffer.from('test') : null,
          ab: new ArrayBuffer(8),
          u8: new Uint8Array([1, 2, 3]),
          i32: new Int32Array([100, 200]),
        }
        const error = new RewriterError('Test', 'REWRITE_FAILED', cause)

        expect(() => JSON.stringify(error)).not.toThrow()
        const json = error.toJSON()
        expect((json.cause as any).ab.__type).toBe('ArrayBuffer')
        expect((json.cause as any).u8.__type).toBe('Uint8Array')
        expect((json.cause as any).i32.__type).toBe('Int32Array')
      })
    })

    describe('P2: Custom class type info', () => {
      it('should preserve custom class type information', () => {
        class User {
          constructor(public name: string) {}
        }
        const user = new User('Alice')
        const error = new RewriterError('Test', 'REWRITE_FAILED', { user })

        const json = error.toJSON()
        expect((json.cause as any).user.__className).toBe('User')
        expect((json.cause as any).user.name).toBe('Alice')
      })

      it('should not add __className for plain objects', () => {
        const plain = { key: 'value' }
        const error = new RewriterError('Test', 'REWRITE_FAILED', { data: plain })

        const json = error.toJSON()
        expect((json.cause as any).data.__className).toBeUndefined()
        expect((json.cause as any).data.key).toBe('value')
      })

      it('should handle nested custom classes', () => {
        class Address {
          constructor(public city: string) {}
        }
        class Person {
          constructor(
            public name: string,
            public address: Address
          ) {}
        }
        const person = new Person('Bob', new Address('NYC'))
        const error = new RewriterError('Test', 'REWRITE_FAILED', { person })

        const json = error.toJSON()
        expect((json.cause as any).person.__className).toBe('Person')
        expect((json.cause as any).person.address.__className).toBe('Address')
        expect((json.cause as any).person.address.city).toBe('NYC')
      })
    })

    describe('P2: Performance and correctness fixes', () => {
      it('should not call Object.keys redundantly for truncation', () => {
        const largeObject: any = {}
        for (let i = 0; i < 1500; i++) {
          largeObject[`key${i}`] = i
        }

        const error = new RewriterError('Test', 'REWRITE_FAILED', largeObject)
        const json = error.toJSON()

        // Should have truncation message with accurate count
        expect((json.cause as any).__truncated).toBeDefined()
        expect((json.cause as any).__truncated).toMatch(/\[Truncated: \d+ more keys\]/)

        // Verify the count is reasonable (roughly 500 keys skipped)
        const match = (json.cause as any).__truncated.match(/\[Truncated: (\d+) more keys\]/)
        if (match) {
          const skipped = parseInt(match[1], 10)
          expect(skipped).toBeGreaterThan(400)
          expect(skipped).toBeLessThan(600)
        }
      })

      it('should properly skip dangerous keys without assigning', () => {
        const cause: any = { safe: 'value' }
        Object.defineProperty(cause, '__proto__', {
          value: { polluted: true },
          enumerable: true,
        })
        Object.defineProperty(cause, 'constructor', {
          value: 'dangerous',
          enumerable: true,
        })

        const error = new RewriterError('Test', 'REWRITE_FAILED', cause)
        const json = error.toJSON()

        // Safe property preserved
        expect((json.cause as any).safe).toBe('value')

        // Dangerous keys should be skipped completely (not present as own properties)
        expect(Object.hasOwnProperty.call(json.cause, '__proto__')).toBe(false)
        expect(Object.hasOwnProperty.call(json.cause, 'constructor')).toBe(false)
      })
    })
  })
})
