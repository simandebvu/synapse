// Chrome AI Built-in APIs - Rewriter and Translator Modules
// Export all rewriter and translator functionality

// Service Layer (Main API)
export { RewriterService } from './services/RewriterService'
export type {
  RewriterServiceConfig,
  SimplifyOptions,
  ProgressiveSimplifyOptions,
  ProgressiveSimplifyResult,
} from './services/RewriterService'

export { TranslatorService } from './services/TranslatorService'
export type {
  TranslatorServiceConfig,
  TranslateOptions,
  TranslateRequestOptions,
  TranslationResult,
  TranslationChunkEvent,
} from './services/TranslatorService'

export { PromptService } from './services/PromptService'
export type { PromptServiceConfig, PromptInput } from './services/PromptService'

export { ImageAnalysisService } from './services/ImageAnalysisService'
export type { ImageAnalysisServiceConfig } from './services/ImageAnalysisService'

export { FormatTransformService } from './services/FormatTransformService'
export type { FormatTransformConfig, TransformOptions } from './services/FormatTransformService'

export { WriterService } from './services/WriterService'
export type {
  WriterServiceConfig,
  WriteOptions,
  ExpandTextOptions,
  AdjustToneOptions,
} from './services/WriterService'

export { ProofreaderService } from './services/ProofreaderService'
export type {
  ProofreaderServiceConfig,
  ProofreadOptions,
  EnhancedProofreadResult,
  CorrectionsByType,
} from './services/ProofreaderService'

export { WritingEnhancementService } from './services/WritingEnhancementService'
export type {
  WritingSuggestion,
  KeyPoint,
  WritingEnhancementResult,
  EnhanceOptions,
} from './services/WritingEnhancementService'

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

// Core translator functions (Low-level API)
export {
  checkTranslatorAvailability,
  checkLanguageDetectorAvailability,
  isTranslatorReady,
  isLanguageDetectorReady,
  createTranslator,
  createLanguageDetector,
  translateText,
  translateTextStreaming,
  detectLanguage,
  destroyTranslator,
  destroyLanguageDetector,
} from './translator'

// Core prompt functions (Low-level API)
export {
  checkPromptAvailability,
  isPromptReady,
  getModelParams,
  createSession,
  sendPrompt,
  sendPromptStreaming,
  cloneSession,
  destroySession,
} from './prompt'

// Core writer functions (Low-level API)
export {
  checkWriterAvailability,
  isWriterReady,
  createWriter,
  writeText,
  writeTextStreaming,
  destroyWriter,
  writeWithAutoCleanup,
} from './writer'

// Core proofreader functions (Low-level API)
export {
  checkProofreaderAvailability,
  isProofreaderReady,
  createProofreader,
  proofreadText,
  destroyProofreader,
  proofreadWithAutoCleanup,
} from './proofreader'

// Utilities
export type { ValidationResult, TextChunk, ChunkerOptions, RetryOptions } from './utils'
export type { ReadingLevelAnalysis, IdiomNote } from './utils'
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
  analyzeReadingLevel,
  detectIdioms,
  splitIntoSentences,
  calculateReadingLevelDelta,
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
  SimplificationPrompt,
  RewriterErrorCode,
  AITranslatorLanguage,
  AITranslatorCreateOptions,
  AITranslator,
  AITranslatorFactory,
  AILanguageDetectionResult,
  AILanguageDetector,
  AILanguageDetectorFactory,
  AILanguageDetectorCreateOptions,
  TranslatorErrorCode,
  AIPromptRole,
  AIPromptMessage,
  AIPromptMultimodalContent,
  AIPromptContentValue,
  AIExpectedInput,
  AIExpectedOutput,
  AILanguageModelCreateOptions,
  AIPromptOptions,
  AILanguageModelSession,
  AILanguageModelParams,
  AILanguageModelFactory,
  PromptImageInput,
  ImageAnalysisOptions,
  ImageAnalysisResult,
  ImageAnalysisBatchResult,
  PromptErrorCode,
  AIWriterTone,
  AIWriterFormat,
  AIWriterLength,
  AIWriterCreateOptions,
  AIWriteOptions,
  AIWriter,
  AIWriterFactory,
  WriterErrorCode,
  AIProofreaderCreateOptions,
  Correction,
  ProofreadResult,
  AIProofreader,
  AIProofreaderFactory,
  ProofreaderErrorCode,
  FormatType,
  FormatConfig,
  FormatPreset,
  FormatCombination,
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
  TranslatorError,
  isTranslatorError as isTranslatorErrorCheck,
  isRetryableTranslatorError,
  isTranslatorAbortError,
  PromptError,
  isPromptError,
  isRetryablePromptError,
  isPromptAbortError,
  WriterError,
  isWriterError,
  hasWriterErrorCode,
  isRetryableWriterError,
  isWriterAbortError,
  ProofreaderError,
  isProofreaderError,
  hasProofreaderErrorCode,
  isRetryableProofreaderError,
  isProofreaderAbortError,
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

// Capabilities detection
export {
  detectChromeAiCapabilities,
  isChromeAiAvailable,
  detectChromeAiAvailabilityStatus,
  getChromeAiAvailabilityReport,
  isApiReady,
  hasAnyChromeAiApiAvailable,
} from './capabilities'
export type {
  ChromeAiCapabilities,
  ChromeAiAvailabilityStatus,
  ChromeAiAvailabilityReport,
} from './capabilities'

// Browser compatibility
export {
  detectBrowser,
  isBrowserSupported,
  getCompatibilityIssues,
  getCompatibilityRecommendations,
  formatBrowserInfo,
  CHROME_AI_REQUIREMENTS,
} from './browserCompatibility'
export type { BrowserInfo, CompatibilityRequirements } from './browserCompatibility'

export { injectChromeAiOriginTrial } from './origin-trial'
