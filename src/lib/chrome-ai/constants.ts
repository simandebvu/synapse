import type { ReadingLevel, ReadingLevelConfig } from './types'

/**
 * Reading level presets for content simplification
 * Maps to Chrome Rewriter API tone and length configurations
 */
export const READING_LEVELS: Record<ReadingLevel, ReadingLevelConfig> = {
  elementary: {
    level: 'elementary',
    label: 'Elementary',
    description: '3rd-5th grade reading level',
    tone: 'more-casual',
    length: 'shorter',
    prompt: {
      overview: 'Rewrite so an elementary school student can understand the main ideas.',
      audience: 'Children in grades 3-5 with basic vocabulary and curiosity.',
      style: [
        'Use short sentences with simple structure',
        'Choose everyday words and concrete examples',
        'Break complex ideas into small, easy steps',
      ],
      structure: [
        'Start with a single sentence that states the topic',
        'Follow with 1-2 supporting sentences for each key idea',
        'Use clear separators between ideas so they stand alone',
      ],
      comprehension: [
        'Explain difficult words using easy comparisons or examples',
        'Keep facts accurate while removing unnecessary detail',
      ],
      terminology:
        'Keep important technical terms exactly as written and add a kid-friendly explanation in parentheses the first time they appear.',
    },
    maxSentenceLength: 12,
  },
  'middle-school': {
    level: 'middle-school',
    label: 'Middle School',
    description: '6th-8th grade reading level',
    tone: 'as-is',
    length: 'as-is',
    prompt: {
      overview: 'Rewrite for a middle school reader who is building confidence with science and technology topics.',
      audience: 'Students aged 11-13 with expanding vocabulary.',
      style: [
        'Keep sentences clear and mostly under 18 words',
        'Use active voice and helpful transition words',
        'Introduce jargon with brief definitions',
      ],
      structure: [
        'Open with a concise summary sentence',
        'Group related ideas into small paragraphs',
        'Support explanations with everyday analogies or examples',
      ],
      comprehension: [
        'Preserve the original meaning and key details',
        'Clarify why the information matters in practical terms',
      ],
      terminology:
        'Retain technical terms and provide a short explanation in parentheses the first time you use each one.',
    },
    maxSentenceLength: 18,
  },
  'high-school': {
    level: 'high-school',
    label: 'High School',
    description: '9th-12th grade reading level',
    tone: 'as-is',
    length: 'as-is',
    prompt: {
      overview: 'Rewrite for high school students who expect clear, well-supported explanations.',
      audience: 'Readers aged 14-18 comfortable with academic vocabulary.',
      style: [
        'Use a confident, neutral tone',
        'Vary sentence length but avoid overly dense clauses',
        'Prefer precise verbs over filler words',
      ],
      structure: [
        'Begin with a thesis-style summary of the main idea',
        'Present supporting points in a logical progression',
        'Use transitions to show relationships between ideas',
      ],
      comprehension: [
        'Preserve nuance and technical accuracy',
        'Clarify advanced terms or acronyms when needed',
      ],
      terminology:
        'Keep technical terminology untouched and offer a concise clarification the first time each term appears.',
    },
    maxSentenceLength: 22,
  },
  adult: {
    level: 'adult',
    label: 'Adult',
    description: 'College-level reading',
    tone: 'more-formal',
    length: 'as-is',
    prompt: {
      overview: 'Rewrite for professionals who need precise, digestible information.',
      audience: 'Adults familiar with technical concepts who prefer concise clarity.',
      style: [
        'Adopt a formal yet approachable tone',
        'Use precise vocabulary and remove redundancy',
        'Keep each sentence focused on a single insight',
      ],
      structure: [
        'Lead with an executive summary of the key takeaway',
        'Order supporting information from most to least critical',
        'Highlight actionable implications or recommendations',
      ],
      comprehension: [
        'Preserve full technical accuracy and nuance',
        'Clarify domain-specific jargon only when it improves understanding',
      ],
      terminology:
        'Preserve technical terms verbatim and, when clarity benefits, follow the first mention with a short plain-language gloss.',
    },
    maxSentenceLength: 28,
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
  return isReadingLevel(level) ? READING_LEVELS[level] : undefined
}

/**
 * Helper function to get all reading levels as an array
 */
export const getAllReadingLevels = (): ReadingLevelConfig[] => {
  return Object.values(READING_LEVELS)
}

const isReadingLevel = (value: string): value is ReadingLevel => {
  return Object.prototype.hasOwnProperty.call(READING_LEVELS, value)
}

/**
 * Helper function to get error message by code
 */
export const getErrorMessage = (
  code: keyof typeof REWRITER_ERROR_MESSAGES
): string | undefined => {
  return REWRITER_ERROR_MESSAGES[code]
}
