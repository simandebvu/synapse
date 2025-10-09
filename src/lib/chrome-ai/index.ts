// Chrome AI Built-in APIs - Rewriter Module
// Export all rewriter functionality

// Service Layer (Main API)
export { RewriterService } from './services/RewriterService'
export type { RewriterServiceConfig, SimplifyOptions } from './services/RewriterService'

// Core rewriter functions (Low-level API)
export {
  checkRewriterAvailability,
  isRewriterReady,
  createRewriter,
  rewriteText,
  rewriteTextStreaming,
  destroyRewriter,
  rewriteWithAutoCleanup,
} from './rewriter'

// Utilities
export type { ValidationResult, TextChunk, ChunkerOptions, RetryOptions } from './utils'
export {
  validateTextInput,
  validateContext,
  sanitizeText,
  sanitizeHtml,
  escapeContext,
  withRetry,
  withTimeout,
  chunkText,
  reassembleChunks,
  needsChunking,
} from './utils'

// Types
export type {
  AICapabilityAvailability,
  AIRewriterTone,
  AIRewriterFormat,
  AIRewriterLength,
  AIRewriterCreateOptions,
  AIRewriteOptions,
  AIModelDownloadProgress,
  AIRewriter,
  AIRewriterFactory,
  ReadingLevel,
  ReadingLevelConfig,
  RewriterErrorCode,
} from './types'

// Errors
export {
  RewriterError,
  isRewriterError,
  hasErrorCode,
  isRetryableError,
  isAbortError,
  getErrorMessage,
  toRewriterError,
} from './errors'

// Constants and configurations
export {
  READING_LEVELS,
  REWRITER_ERROR_MESSAGES,
  REWRITER_REQUIREMENTS,
  DEFAULT_REWRITER_CONFIG,
  CONTENT_LIMITS,
  TIMEOUTS,
  getReadingLevelConfig,
  getAllReadingLevels,
  getErrorMessage as getErrorMessageByCode,
} from './constants'

// Existing exports
export { detectChromeAiCapabilities, isChromeAiAvailable } from './capabilities'
export type { ChromeAiCapabilities } from './capabilities'
export { injectChromeAiOriginTrial } from './origin-trial'
