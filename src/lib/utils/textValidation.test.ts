import { describe, it, expect } from 'vitest'
import {
  countWords,
  countCharacters,
  countLines,
  getTextStats,
  hasInvalidCharacters,
  sanitizeText,
  validateText,
  getWarningMessage,
  truncateToWordLimit,
  MAX_WORD_COUNT,
  MIN_WORD_COUNT,
  MAX_CHARACTER_COUNT,
} from './textValidation'

describe('textValidation', () => {
  describe('countWords', () => {
    it('should count words in simple text', () => {
      expect(countWords('Hello world')).toBe(2)
      expect(countWords('This is a test')).toBe(4)
    })

    it('should handle empty or whitespace-only text', () => {
      expect(countWords('')).toBe(0)
      expect(countWords('   ')).toBe(0)
      expect(countWords('\n\n\n')).toBe(0)
    })

    it('should handle multiple spaces between words', () => {
      expect(countWords('Hello    world')).toBe(2)
      expect(countWords('One  two   three')).toBe(3)
    })

    it('should handle newlines and tabs', () => {
      expect(countWords('Hello\nworld')).toBe(2)
      expect(countWords('Hello\tworld')).toBe(2)
      expect(countWords('Hello\n\nworld\tthere')).toBe(3)
    })

    it('should handle leading and trailing whitespace', () => {
      expect(countWords('  Hello world  ')).toBe(2)
      expect(countWords('\n\nHello world\n\n')).toBe(2)
    })
  })

  describe('countCharacters', () => {
    it('should count all characters including spaces', () => {
      expect(countCharacters('Hello')).toBe(5)
      expect(countCharacters('Hello world')).toBe(11)
    })

    it('should handle empty text', () => {
      expect(countCharacters('')).toBe(0)
    })

    it('should include whitespace in count', () => {
      expect(countCharacters('   ')).toBe(3)
      expect(countCharacters('\n\n')).toBe(2)
    })

    it('should handle special characters', () => {
      expect(countCharacters('Hello! 123 @#$')).toBe(14)
    })
  })

  describe('countLines', () => {
    it('should count single line', () => {
      expect(countLines('Hello world')).toBe(1)
    })

    it('should count multiple lines', () => {
      expect(countLines('Line 1\nLine 2')).toBe(2)
      expect(countLines('Line 1\nLine 2\nLine 3')).toBe(3)
    })

    it('should handle empty text', () => {
      expect(countLines('')).toBe(0)
    })

    it('should count empty lines', () => {
      expect(countLines('Line 1\n\nLine 3')).toBe(3)
    })

    it('should handle text ending with newline', () => {
      expect(countLines('Line 1\nLine 2\n')).toBe(3)
    })
  })

  describe('getTextStats', () => {
    it('should return comprehensive stats', () => {
      const text = 'Hello world\nThis is a test'
      const stats = getTextStats(text)

      expect(stats.words).toBe(6)
      expect(stats.characters).toBe(26) // includes newline
      expect(stats.lines).toBe(2)
    })

    it('should handle empty text', () => {
      const stats = getTextStats('')

      expect(stats.words).toBe(0)
      expect(stats.characters).toBe(0)
      expect(stats.lines).toBe(0)
    })
  })

  describe('hasInvalidCharacters', () => {
    it('should allow normal text', () => {
      expect(hasInvalidCharacters('Hello world')).toBe(false)
      expect(hasInvalidCharacters('Text with numbers 123')).toBe(false)
    })

    it('should allow tabs, newlines, and carriage returns', () => {
      expect(hasInvalidCharacters('Hello\tworld')).toBe(false)
      expect(hasInvalidCharacters('Hello\nworld')).toBe(false)
      expect(hasInvalidCharacters('Hello\r\nworld')).toBe(false)
    })

    it('should detect null bytes', () => {
      expect(hasInvalidCharacters('Hello\x00world')).toBe(true)
    })

    it('should detect other control characters', () => {
      expect(hasInvalidCharacters('Hello\x01world')).toBe(true)
      expect(hasInvalidCharacters('Hello\x08world')).toBe(true)
      expect(hasInvalidCharacters('Hello\x1Fworld')).toBe(true)
    })

    it('should allow special punctuation and symbols', () => {
      expect(hasInvalidCharacters('Hello! @#$%^&*()_+')).toBe(false)
    })
  })

  describe('sanitizeText', () => {
    it('should return empty string for empty input', () => {
      expect(sanitizeText('')).toBe('')
    })

    it('should remove invalid control characters', () => {
      expect(sanitizeText('Hello\x00world')).toBe('Helloworld')
      expect(sanitizeText('Text\x01with\x08invalid')).toBe('Textwithinvalid')
    })

    it('should preserve tabs and newlines', () => {
      expect(sanitizeText('Hello\tworld')).toBe('Hello\tworld')
      expect(sanitizeText('Hello\nworld')).toBe('Hello\nworld')
    })

    it('should normalize line endings', () => {
      expect(sanitizeText('Hello\r\nworld')).toBe('Hello\nworld')
      expect(sanitizeText('Hello\rworld')).toBe('Hello\nworld')
    })

    it('should limit consecutive newlines to 2', () => {
      expect(sanitizeText('Hello\n\n\n\nworld')).toBe('Hello\n\nworld')
      expect(sanitizeText('Text\n\n\n\n\n\nMore')).toBe('Text\n\nMore')
    })

    it('should handle mixed issues', () => {
      const input = 'Hello\x00world\r\n\r\n\r\nTest\x01text'
      const expected = 'Helloworld\n\nTesttext'
      expect(sanitizeText(input)).toBe(expected)
    })
  })

  describe('validateText', () => {
    it('should validate normal text', () => {
      const text = 'This is a valid text with more than ten words to pass validation'
      const result = validateText(text)

      expect(result.isValid).toBe(true)
      expect(result.error).toBeUndefined()
      expect(result.stats.words).toBe(13)
    })

    it('should reject empty text', () => {
      const result = validateText('')

      expect(result.isValid).toBe(false)
      expect(result.error).toBe('Please enter some text to process')
    })

    it('should reject whitespace-only text', () => {
      const result = validateText('   \n\n\t  ')

      expect(result.isValid).toBe(false)
      expect(result.error).toBe('Please enter some text to process')
    })

    it('should reject text below minimum word count', () => {
      const text = 'Too few words here' // 4 words < MIN_WORD_COUNT (10)
      const result = validateText(text)

      expect(result.isValid).toBe(false)
      expect(result.error).toContain(`at least ${MIN_WORD_COUNT} words`)
    })

    it('should accept text at minimum word count', () => {
      const text = 'One two three four five six seven eight nine ten' // Exactly 10 words
      const result = validateText(text)

      expect(result.isValid).toBe(true)
    })

    it('should reject text exceeding maximum word count', () => {
      const words = new Array(MAX_WORD_COUNT + 100).fill('word')
      const text = words.join(' ')
      const result = validateText(text)

      expect(result.isValid).toBe(false)
      expect(result.error).toContain(`maximum of ${MAX_WORD_COUNT.toLocaleString()} words`)
    })

    it('should accept text at maximum word count', () => {
      const words = new Array(MAX_WORD_COUNT).fill('word')
      const text = words.join(' ')
      const result = validateText(text)

      expect(result.isValid).toBe(true)
    })

    it('should reject text exceeding maximum character count', () => {
      // Create text with enough words but exceeding character limit
      const words = new Array(100).fill('a'.repeat(700)) // 100 words * 700 chars = 70000 chars
      const text = words.join(' ')
      const result = validateText(text)

      expect(result.isValid).toBe(false)
      expect(result.error).toContain(`maximum of ${MAX_CHARACTER_COUNT.toLocaleString()} characters`)
    })

    it('should reject text with invalid characters', () => {
      const text = 'Valid text with invalid\x00character and ten words minimum requirement met'
      const result = validateText(text)

      expect(result.isValid).toBe(false)
      expect(result.error).toContain('invalid characters')
    })

    it('should include stats in validation result', () => {
      const text = 'This is a test with more than ten words to be valid'
      const result = validateText(text)

      expect(result.stats).toBeDefined()
      expect(result.stats.words).toBe(12)
      expect(result.stats.characters).toBeGreaterThan(0)
    })
  })

  describe('getWarningMessage', () => {
    it('should return null for text well below limits', () => {
      const stats = { words: 100, characters: 500, lines: 10 }
      expect(getWarningMessage(stats)).toBeNull()
    })

    it('should warn when approaching word limit', () => {
      const stats = { words: MAX_WORD_COUNT * 0.95, characters: 1000, lines: 100 }
      const warning = getWarningMessage(stats)

      expect(warning).not.toBeNull()
      expect(warning).toContain('word')
      expect(warning).toContain('remaining')
    })

    it('should warn when approaching character limit', () => {
      const stats = { words: 1000, characters: MAX_CHARACTER_COUNT * 0.95, lines: 100 }
      const warning = getWarningMessage(stats)

      expect(warning).not.toBeNull()
      expect(warning).toContain('character')
      expect(warning).toContain('remaining')
    })

    it('should not warn when exactly at 89% of limit', () => {
      const stats = { words: MAX_WORD_COUNT * 0.89, characters: 1000, lines: 100 }
      expect(getWarningMessage(stats)).toBeNull()
    })

    it('should warn when at 90% of limit', () => {
      const stats = { words: MAX_WORD_COUNT * 0.90, characters: 1000, lines: 100 }
      expect(getWarningMessage(stats)).not.toBeNull()
    })

    it('should not warn when at or over the maximum', () => {
      const stats = { words: MAX_WORD_COUNT, characters: 1000, lines: 100 }
      expect(getWarningMessage(stats)).toBeNull()
    })
  })

  describe('truncateToWordLimit', () => {
    it('should not truncate text below limit', () => {
      const text = 'This is a short text'
      expect(truncateToWordLimit(text, 10)).toBe(text)
    })

    it('should truncate text exceeding limit', () => {
      const text = 'One two three four five six seven eight nine ten'
      const truncated = truncateToWordLimit(text, 5)

      expect(truncated).toBe('One two three four five')
    })

    it('should use default limit when not specified', () => {
      const words = new Array(MAX_WORD_COUNT + 100).fill('word')
      const text = words.join(' ')
      const truncated = truncateToWordLimit(text)
      const wordCount = truncated.split(/\s+/).length

      expect(wordCount).toBe(MAX_WORD_COUNT)
    })

    it('should handle text at exact limit', () => {
      const words = new Array(10).fill('word')
      const text = words.join(' ')
      const truncated = truncateToWordLimit(text, 10)

      expect(truncated).toBe(text)
    })

    it('should handle empty text', () => {
      expect(truncateToWordLimit('', 10)).toBe('')
    })

    it('should preserve word integrity', () => {
      const text = 'The quick brown fox jumps over the lazy dog'
      const truncated = truncateToWordLimit(text, 4)

      expect(truncated).toBe('The quick brown fox')
      expect(truncated).not.toContain('jump') // Should not cut words
    })
  })
})
