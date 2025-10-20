// Validation
export { validateTextInput, validateContext, type ValidationResult } from './validator'

// Sanitization
export { sanitizeText, sanitizeHtml, escapeContext } from './sanitizer'

// Retry handling
export { withRetry, withTimeout, type RetryOptions } from './retryHandler'

// Content chunking
export {
  chunkText,
  reassembleChunks,
  needsChunking,
  type TextChunk,
  type ChunkerOptions,
} from './contentChunker'

// Linguistics
export {
  analyzeReadingLevel,
  detectIdioms,
  splitIntoSentences,
  calculateReadingLevelDelta,
  type ReadingLevelAnalysis,
  type IdiomNote,
} from './linguistics'
// Technical terminology helpers
export { extractTechnicalTerms, type TechnicalTermExtractionOptions } from './technicalTerms'
