/**
 * Text validation utilities for input processing
 */

export interface TextStats {
  characters: number
  words: number
  lines: number
}

export interface ValidationResult {
  isValid: boolean
  error?: string
  stats: TextStats
}

/**
 * Maximum word count allowed for processing
 */
export const MAX_WORD_COUNT = 10000

/**
 * Minimum word count required for processing
 */
export const MIN_WORD_COUNT = 10

/**
 * Maximum character count (approximate: 10k words * 6 chars avg)
 */
export const MAX_CHARACTER_COUNT = 60000

/**
 * Count words in text (handles multiple spaces, newlines, etc.)
 */
export const countWords = (text: string): number => {
  if (!text || text.trim().length === 0) return 0

  // Split by whitespace and filter out empty strings
  const words = text.trim().split(/\s+/).filter(word => word.length > 0)
  return words.length
}

/**
 * Count characters in text (excluding trailing whitespace)
 */
export const countCharacters = (text: string): number => {
  if (!text) return 0
  return text.length
}

/**
 * Count lines in text
 */
export const countLines = (text: string): number => {
  if (!text || text.length === 0) return 0
  return text.split('\n').length
}

/**
 * Get comprehensive text statistics
 */
export const getTextStats = (text: string): TextStats => {
  return {
    characters: countCharacters(text),
    words: countWords(text),
    lines: countLines(text),
  }
}

/**
 * Check if text contains invalid control characters (excluding common whitespace)
 */
export const hasInvalidCharacters = (text: string): boolean => {
  // Allow: tabs (\t), newlines (\n), carriage returns (\r), and normal printable characters
  // Reject: other control characters (0x00-0x08, 0x0B-0x0C, 0x0E-0x1F)
  // eslint-disable-next-line no-control-regex
  const invalidCharPattern = /[\x00-\x08\x0B-\x0C\x0E-\x1F]/
  return invalidCharPattern.test(text)
}

/**
 * Sanitize pasted text by removing invalid characters and normalizing whitespace
 */
export const sanitizeText = (text: string): string => {
  if (!text) return ''

  // Remove invalid control characters (keep tabs, newlines, carriage returns)
  // eslint-disable-next-line no-control-regex
  let sanitized = text.replace(/[\x00-\x08\x0B-\x0C\x0E-\x1F]/g, '')

  // Normalize line endings to \n
  sanitized = sanitized.replace(/\r\n/g, '\n').replace(/\r/g, '\n')

  // Remove excessive consecutive newlines (max 2)
  sanitized = sanitized.replace(/\n{3,}/g, '\n\n')

  return sanitized
}

/**
 * Validate text input against all rules
 */
export const validateText = (text: string): ValidationResult => {
  const stats = getTextStats(text)

  // Check if empty
  if (!text || text.trim().length === 0) {
    return {
      isValid: false,
      error: 'Please enter some text to process',
      stats,
    }
  }

  // Check minimum word count
  if (stats.words < MIN_WORD_COUNT) {
    return {
      isValid: false,
      error: `Text must contain at least ${MIN_WORD_COUNT} words (currently ${stats.words})`,
      stats,
    }
  }

  // Check maximum word count
  if (stats.words > MAX_WORD_COUNT) {
    return {
      isValid: false,
      error: `Text exceeds maximum of ${MAX_WORD_COUNT.toLocaleString()} words (currently ${stats.words.toLocaleString()})`,
      stats,
    }
  }

  // Check maximum character count
  if (stats.characters > MAX_CHARACTER_COUNT) {
    return {
      isValid: false,
      error: `Text exceeds maximum of ${MAX_CHARACTER_COUNT.toLocaleString()} characters`,
      stats,
    }
  }

  // Check for invalid characters
  if (hasInvalidCharacters(text)) {
    return {
      isValid: false,
      error: 'Text contains invalid characters. Please remove special control characters.',
      stats,
    }
  }

  return {
    isValid: true,
    stats,
  }
}

/**
 * Get warning message if text is approaching limits
 */
export const getWarningMessage = (stats: TextStats): string | null => {
  const wordWarningThreshold = MAX_WORD_COUNT * 0.9 // 90% of max
  const charWarningThreshold = MAX_CHARACTER_COUNT * 0.9

  if (stats.words >= wordWarningThreshold && stats.words < MAX_WORD_COUNT) {
    const remaining = MAX_WORD_COUNT - stats.words
    return `Approaching word limit: ${remaining.toLocaleString()} words remaining`
  }

  if (stats.characters >= charWarningThreshold && stats.characters < MAX_CHARACTER_COUNT) {
    const remaining = MAX_CHARACTER_COUNT - stats.characters
    return `Approaching character limit: ${remaining.toLocaleString()} characters remaining`
  }

  return null
}

/**
 * Truncate text to maximum word count
 */
export const truncateToWordLimit = (text: string, maxWords: number = MAX_WORD_COUNT): string => {
  const words = text.trim().split(/\s+/)

  if (words.length <= maxWords) {
    return text
  }

  return words.slice(0, maxWords).join(' ')
}
