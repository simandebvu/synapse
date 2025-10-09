import type { ReadingLevelConfig } from './types'

/**
 * Reading level presets for content simplification
 * Maps to Chrome Rewriter API tone and length configurations
 */
export const READING_LEVELS: Record<string, ReadingLevelConfig> = {
  elementary: {
    level: 'elementary',
    label: 'Elementary',
    description: '3rd-5th grade reading level',
    tone: 'more-casual',
    length: 'shorter',
  },
  'middle-school': {
    level: 'middle-school',
    label: 'Middle School',
    description: '6th-8th grade reading level',
    tone: 'as-is',
    length: 'as-is',
  },
  'high-school': {
    level: 'high-school',
    label: 'High School',
    description: '9th-12th grade reading level',
    tone: 'as-is',
    length: 'as-is',
  },
  adult: {
    level: 'adult',
    label: 'Adult',
    description: 'College-level reading',
    tone: 'more-formal',
    length: 'as-is',
  },
} as const

/**
 * Error messages for Rewriter operations
 */
export const REWRITER_ERROR_MESSAGES = {
  NOT_AVAILABLE: 'Rewriter API is not available. Please use Chrome 137+ with AI features enabled.',
  NOT_SUPPORTED:
    'Your device does not support the Rewriter API. Check system requirements and Chrome flags.',
  INITIALIZATION_FAILED:
    'Failed to initialize the rewriter. Please try again or check your browser settings.',
  REWRITE_FAILED: 'Failed to rewrite the text. Please try again with different content.',
  ABORTED: 'The rewrite operation was cancelled.',
  DOWNLOAD_FAILED:
    'Failed to download the AI model. Check your internet connection and available storage.',
  INVALID_INPUT: 'The input text is invalid or empty. Please provide valid text to rewrite.',
  UNKNOWN_ERROR: 'An unexpected error occurred. Please try again.',
} as const

/**
 * Chrome version and system requirements
 */
export const REWRITER_REQUIREMENTS = {
  minChromeVersion: 137,
  requiredStorage: '22 GB',
  minVRAM: '4 GB',
  minRAM: '16 GB',
  minCPUCores: 4,
  supportedPlatforms: ['Windows 10+', 'Windows 11', 'macOS 13+', 'Linux', 'ChromeOS 16389.0.0+'],
} as const

/**
 * Default configuration values
 */
export const DEFAULT_REWRITER_CONFIG = {
  tone: 'as-is',
  format: 'as-is',
  length: 'as-is',
} as const

/**
 * Recommended content length limits for optimal performance
 */
export const CONTENT_LIMITS = {
  /** Maximum recommended characters for a single rewrite operation */
  maxCharacters: 10000,
  /** Recommended chunk size for long content */
  chunkSize: 2000,
  /** Warning threshold for long content */
  warningThreshold: 5000,
} as const

/**
 * Timeout configurations (in milliseconds)
 */
export const TIMEOUTS = {
  /** Timeout for checking availability */
  availability: 5000,
  /** Timeout for initializing rewriter */
  initialization: 30000,
  /** Timeout for rewrite operations */
  rewrite: 60000,
  /** Timeout for model download */
  download: 300000, // 5 minutes
} as const

/**
 * Helper function to get reading level config by level
 */
export const getReadingLevelConfig = (level: string): ReadingLevelConfig | undefined => {
  return READING_LEVELS[level]
}

/**
 * Helper function to get all reading levels as an array
 */
export const getAllReadingLevels = (): ReadingLevelConfig[] => {
  return Object.values(READING_LEVELS)
}

/**
 * Helper function to get error message by code
 */
export const getErrorMessage = (
  code: keyof typeof REWRITER_ERROR_MESSAGES
): string | undefined => {
  return REWRITER_ERROR_MESSAGES[code]
}
