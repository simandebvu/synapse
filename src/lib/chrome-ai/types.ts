// Chrome AI Built-in APIs Type Definitions

/**
 * Availability states for Chrome AI APIs
 * Note: Some APIs use 'readily' and some use 'available' for ready-to-use status
 * @see https://developer.chrome.com/docs/ai/rewriter-api
 */
export type AICapabilityAvailability = 'unavailable' | 'available' | 'readily' | 'downloadable'

// Rewriter API Types
export type AIRewriterTone = 'more-formal' | 'as-is' | 'more-casual'
export type AIRewriterFormat = 'as-is' | 'markdown' | 'plain-text'
export type AIRewriterLength = 'shorter' | 'as-is' | 'longer'

/**
 * Supported output languages for the Rewriter API
 */
export type AIRewriterLanguage = 'en' | 'es' | 'ja'

export interface AIRewriterCreateOptions {
  /**
   * Shared context that applies to all rewriting operations
   * Provides background information for better results
   */
  sharedContext?: string

  /**
   * The tone of the rewritten text
   * @default 'as-is'
   */
  tone?: AIRewriterTone

  /**
   * The format of the rewritten text
   * @default 'as-is'
   */
  format?: AIRewriterFormat

  /**
   * The length of the rewritten text relative to the input
   * @default 'as-is'
   */
  length?: AIRewriterLength

  /**
   * Output language for the rewritten text
   * Required for optimal output quality and safety attestation
   * Supported languages: en (English), es (Spanish), ja (Japanese)
   * @default 'en'
   */
  language?: AIRewriterLanguage

  /**
   * Signal to abort ongoing operations
   */
  signal?: AbortSignal

  /**
   * Monitor download progress when model needs to be downloaded
   */
  monitor?: (progress: AIModelDownloadProgress) => void
}

export interface AIRewriteOptions {
  /**
   * Additional context specific to this rewriting operation
   * Complements the sharedContext from create()
   */
  context?: string

  /**
   * Override the default tone for this specific rewrite
   */
  tone?: AIRewriterTone

  /**
   * Override the default format for this specific rewrite
   */
  format?: AIRewriterFormat

  /**
   * Override the default length for this specific rewrite
   */
  length?: AIRewriterLength

  /**
   * Output language for this specific rewrite
   * Required for optimal output quality and safety attestation
   * Supported languages: en (English), es (Spanish), ja (Japanese)
   */
  language?: AIRewriterLanguage

  /**
   * Signal to abort this specific rewrite operation
   */
  signal?: AbortSignal
}

export interface AIModelDownloadProgress {
  /**
   * Number of bytes downloaded so far
   */
  loaded: number

  /**
   * Total number of bytes to download
   */
  total: number
}

export interface AIRewriter {
  /**
   * Rewrite text without streaming
   * @param input - The text to rewrite
   * @param options - Options for this specific rewrite operation
   * @returns The rewritten text
   */
  rewrite(input: string, options?: AIRewriteOptions): Promise<string>

  /**
   * Rewrite text with streaming output
   * @param input - The text to rewrite
   * @param options - Options for this specific rewrite operation
   * @returns An async iterable that yields chunks of the rewritten text
   */
  rewriteStreaming(input: string, options?: AIRewriteOptions): AsyncIterable<string>

  /**
   * Destroy the rewriter instance and free up resources
   */
  destroy(): void
}

export interface AIRewriterFactory {
  /**
   * Create a new rewriter instance
   * @param options - Configuration options for the rewriter
   * @returns A promise that resolves to a rewriter instance
   */
  create(options?: AIRewriterCreateOptions): Promise<AIRewriter>

  /**
   * Check if the rewriter API is available
   * @returns A promise that resolves to the availability status
   */
  availability(): Promise<AICapabilityAvailability>
}

// Translator API Types
export type AITranslatorLanguage = string // BCP 47 language codes (e.g., 'en', 'es', 'fr', 'ja')

export interface AITranslatorCreateOptions {
  /**
   * Source language code (BCP 47 format)
   * @example 'en' for English, 'es' for Spanish
   */
  sourceLanguage: AITranslatorLanguage

  /**
   * Target language code (BCP 47 format)
   * @example 'fr' for French, 'ja' for Japanese
   */
  targetLanguage: AITranslatorLanguage

  /**
   * Signal to abort ongoing operations
   */
  signal?: AbortSignal

  /**
   * Monitor download progress when model needs to be downloaded
   */
  monitor?: (progress: AIModelDownloadProgress) => void
}

export interface AITranslator {
  /**
   * Translate text without streaming
   * @param input - The text to translate
   * @returns The translated text
   */
  translate(input: string): Promise<string>

  /**
   * Translate text with streaming output
   * @param input - The text to translate
   * @returns An async iterable that yields chunks of the translated text
   */
  translateStreaming(input: string): AsyncIterable<string>

  /**
   * Destroy the translator instance and free up resources
   */
  destroy(): void
}

export interface AITranslatorFactory {
  /**
   * Create a new translator instance
   * @param options - Configuration options for the translator
   * @returns A promise that resolves to a translator instance
   */
  create(options: AITranslatorCreateOptions): Promise<AITranslator>

  /**
   * Check if the translator API is available for a specific language pair
   * @param options - Language pair to check (sourceLanguage and targetLanguage required)
   * @returns A promise that resolves to the availability status
   */
  availability(options: {
    sourceLanguage: AITranslatorLanguage
    targetLanguage: AITranslatorLanguage
  }): Promise<AICapabilityAvailability>
}

// Language Detector API Types
export interface AILanguageDetectionResult {
  /**
   * Detected language code (BCP 47 format)
   */
  detectedLanguage: AITranslatorLanguage

  /**
   * Confidence score between 0.0 and 1.0
   * Higher values indicate higher confidence
   */
  confidence: number
}

export interface AILanguageDetectorCreateOptions {
  /**
   * Signal to abort ongoing operations
   */
  signal?: AbortSignal

  /**
   * Monitor download progress when model needs to be downloaded
   */
  monitor?: (progress: AIModelDownloadProgress) => void
}

export interface AILanguageDetector {
  /**
   * Detect the language of the given text
   * @param input - The text to analyze
   * @returns Array of detected languages with confidence scores, sorted by confidence
   */
  detect(input: string): Promise<AILanguageDetectionResult[]>

  /**
   * Destroy the language detector instance and free up resources
   */
  destroy(): void
}

export interface AILanguageDetectorFactory {
  /**
   * Create a new language detector instance
   * @param options - Configuration options for the language detector
   * @returns A promise that resolves to a language detector instance
   */
  create(options?: AILanguageDetectorCreateOptions): Promise<AILanguageDetector>

  /**
   * Check if the language detector API is available
   * @returns A promise that resolves to the availability status
   */
  availability(): Promise<AICapabilityAvailability>
}

// Prompt API (Language Model) Types
export type AIPromptRole = 'system' | 'user' | 'assistant'

export interface AIPromptMessage {
  /**
   * Role of the message sender
   */
  role: AIPromptRole

  /**
   * Content of the message (text or multimodal)
   */
  content: string | AIPromptMultimodalContent[]
}

export type AIPromptContentValue = string | Blob

export interface AIPromptMultimodalContent {
  /**
   * Type of content
   */
  type: 'text' | 'image' | 'audio'

  /**
   * Content payload (text string or File/Blob for media)
   */
  value: AIPromptContentValue

  /**
   * Optional MIME type for media content (e.g., 'image/png')
   */
  mimeType?: string

  /**
   * Optional human-readable description or note for context
   */
  description?: string
}

export interface AIExpectedInput {
  /**
   * Type of expected input
   */
  type: 'text' | 'image' | 'audio'

  /**
   * Supported languages (BCP 47 codes)
   */
  languages?: string[]
}

export interface AIExpectedOutput {
  /**
   * Type of expected output modality
   */
  type: 'text' | 'json' | 'image' | 'audio'

  /**
   * Expected output languages (BCP 47 codes)
   */
  languages?: string[]

  /**
   * JSON Schema for structured output
   */
  schema?: Record<string, unknown>
}

export interface AILanguageModelCreateOptions {
  /**
   * Expected input modalities and languages
   */
  expectedInputs?: AIExpectedInput[]

  /**
   * Expected output configuration
   */
  expectedOutputs?: AIExpectedOutput[]

  /**
   * Initial conversation context (system prompts, examples)
   */
  initialPrompts?: AIPromptMessage[]

  /**
   * Temperature parameter (0.0 - 2.0, default: 1.0)
   * Controls randomness in responses
   * Higher = more creative, Lower = more deterministic
   */
  temperature?: number

  /**
   * Top-K parameter (1 - 128, default: 3)
   * Controls diversity of token selection
   * Higher = more diverse, Lower = more focused
   */
  topK?: number

  /**
   * Signal to abort ongoing operations
   */
  signal?: AbortSignal

  /**
   * Monitor download progress when model needs to be downloaded
   */
  monitor?: (progress: AIModelDownloadProgress) => void
}

export interface AIPromptOptions {
  /**
   * JSON Schema for structured output
   */
  responseConstraint?: Record<string, unknown>

  /**
   * Signal to abort this specific prompt
   */
  signal?: AbortSignal
}

export interface AILanguageModelSession {
  /**
   * Send a prompt and get a response (non-streaming)
   * @param input - The prompt text or multimodal content
   * @param options - Options for this specific prompt
   * @returns The model's response
   */
  prompt(
    input: string | AIPromptMultimodalContent[] | AIPromptMessage[],
    options?: AIPromptOptions
  ): Promise<string>

  /**
   * Send a prompt and get a streaming response
   * @param input - The prompt text or multimodal content
   * @param options - Options for this specific prompt
   * @returns An async iterable that yields chunks of the response
   */
  promptStreaming(
    input: string | AIPromptMultimodalContent[] | AIPromptMessage[],
    options?: AIPromptOptions
  ): AsyncIterable<string>

  /**
   * Append a message to the conversation context
   * @param message - The message to append
   */
  append(message: AIPromptMessage): void

  /**
   * Clone this session with current context
   * @returns A new session with the same context
   */
  clone(): Promise<AILanguageModelSession>

  /**
   * Destroy the session and free up resources
   */
  destroy(): void
}

export interface AILanguageModelParams {
  /**
   * Default temperature setting
   */
  defaultTemperature: number

  /**
   * Maximum temperature allowed
   */
  maxTemperature: number

  /**
   * Default top-K setting
   */
  defaultTopK: number

  /**
   * Maximum top-K allowed
   */
  maxTopK: number
}

export interface AILanguageModelFactory {
  /**
   * Create a new language model session
   * @param options - Configuration options for the session
   * @returns A promise that resolves to a session instance
   */
  create(options?: AILanguageModelCreateOptions): Promise<AILanguageModelSession>

  /**
   * Check if the language model API is available
   * @returns A promise that resolves to the availability status
   */
  availability(): Promise<AICapabilityAvailability>

  /**
   * Get model parameters (temperature and topK limits)
   * @returns A promise that resolves to parameter information
   */
  params(): Promise<AILanguageModelParams>
}

/**
 * Chrome AI Built-in APIs - Global objects
 * @see https://developer.chrome.com/docs/ai/built-in-apis
 *
 * Note: All Chrome AI APIs use global objects:
 * - Rewriter API: global `Rewriter` object
 * - Translator API: global `Translator` object
 * - Language Detector API: global `LanguageDetector` object
 * - Prompt API: global `LanguageModel` object
 * - Summarizer API: global `Summarizer` object (future)
 */
declare global {
  /**
   * The global Rewriter API factory
   * @see https://developer.chrome.com/docs/ai/rewriter-api
   */
  const Rewriter: AIRewriterFactory | undefined

  /**
   * The global Translator API factory
   * @see https://developer.chrome.com/docs/ai/translator-api
   */
  const Translator: AITranslatorFactory | undefined

  /**
   * The global Language Detector API factory
   * @see https://developer.chrome.com/docs/ai/language-detection
   */
  const LanguageDetector: AILanguageDetectorFactory | undefined

  /**
   * The global Language Model (Prompt) API factory
   * @see https://developer.chrome.com/docs/ai/prompt-api
   */
  const LanguageModel: AILanguageModelFactory | undefined

  /**
   * The global Summarizer API factory (not yet available)
   * @see https://developer.chrome.com/docs/ai/summarizer-api
   */
  const Summarizer: { availability: () => Promise<AICapabilityAvailability> } | undefined

  /**
   * The global Writer API factory
   * @see https://developer.chrome.com/docs/ai/writer-api
   */
  const Writer: AIWriterFactory | undefined

  /**
   * The global Proofreader API factory
   * @see https://developer.chrome.com/docs/ai/proofreader-api
   */
  const Proofreader: AIProofreaderFactory | undefined

  interface Window {
    /**
     * Legacy window.ai namespace - may be deprecated in future versions
     * Most Chrome AI APIs now use global objects instead
     */
    ai?: {
      languageModel?: unknown
      summarizer?: unknown
      writer?: unknown
    }
  }

  interface WindowEventMap {
    'ai-capability-available': CustomEvent<{ capability: string }>
  }
}

// Reading Level Presets
export type ReadingLevel = 'elementary' | 'middle-school' | 'high-school' | 'adult'

export interface SimplificationPrompt {
  /**
   * Short description of the objective for this reading level.
   */
  overview: string

  /**
   * Describe the intended audience to guide tone and terminology.
   */
  audience: string

  /**
   * Style guidance bullet points (written as short phrases).
   */
  style: string[]

  /**
   * Structure guidance bullet points (written as short phrases).
   */
  structure: string[]

  /**
   * Comprehension guidance bullet points (written as short phrases).
   */
  comprehension: string[]

  /**
   * Terminology handling guidance, usually a single sentence.
   */
  terminology: string
}

export interface ReadingLevelConfig {
  level: ReadingLevel
  label: string
  description: string
  tone: AIRewriterTone
  length: AIRewriterLength
  prompt: SimplificationPrompt
  /**
   * Optional soft limit for the maximum sentence length we aim for at this level.
   */
  maxSentenceLength?: number
}

// Image Analysis Types

export interface PromptImageInput {
  /**
   * Developer-provided identifier for correlating results
   */
  id: string

  /**
   * Image payload as a data URL (base64) or remote preview URL
   */
  data: string

  /**
   * Raw binary reference (File or Blob) for multimodal prompts
   */
  binary?: Blob

  /**
   * Optional MIME type (e.g., 'image/png')
   */
  mimeType?: string

  /**
   * Optional hint describing the image source or context
   */
  description?: string

  /**
   * Original filename for reference
   */
  filename?: string

  /**
   * Existing alt text captured alongside the image (if any)
   */
  existingAltText?: string
}

export interface ImageAnalysisOptions {
  /**
   * Target reading level for natural language descriptions
   * Defaults to 'adult'
   */
  readingLevel?: ReadingLevel

  /**
   * Additional context shared across all images in the batch
   */
  additionalContext?: string

  /**
   * Optional focused instructions (e.g., 'ocr', 'chart', 'accessibility')
   */
  focusHints?: string[]

  /**
   * Maximum processing time per batch in milliseconds (default: 10000)
   */
  maxProcessingTimeMs?: number
}

export interface ImageAnalysisResult {
  /**
   * Identifier echoed from the corresponding PromptImageInput
   */
  id: string

  /**
   * Alt text suitable for the selected reading level
   */
  altText: string

  /**
   * Plain-language summary capturing key visual details
   */
  summary: string

  /**
   * Target reading level used when generating descriptions
   */
  readingLevel: ReadingLevel

  /**
   * OCR-style extracted text (empty string when none detected)
   */
  extractedText: string

  /**
   * Explanation tailored to charts or diagrams (empty string if not applicable)
   */
  chartExplanation: string

  /**
   * Optional categorical tags inferred from the image
   */
  tags?: string[]

  /**
   * Optional warnings or follow-up actions surfaced by the model
   */
  warnings?: string[]
}

export interface ImageAnalysisBatchResult {
  /**
   * Per-image analysis results
   */
  results: ImageAnalysisResult[]

  /**
   * Reading level that guided generation (may fall back to default)
   */
  readingLevel: ReadingLevel

  /**
   * Total number of images processed
   */
  totalImages: number

  /**
   * Raw JSON payload returned by the model (for debugging/auditing)
   */
  rawResponse: string

  /**
   * Overall processing latency in milliseconds (if measurable)
   */
  processingTimeMs?: number
}

// Content Restructuring Format Types
export type FormatType = 'bullets' | 'paragraphs' | 'steps' | 'qa' | 'summary'

export interface FormatConfig {
  type: FormatType
  label: string
  description: string
  icon: string
  preview: string
  supportsCombination: boolean
}

export interface FormatPreset {
  id: string
  label: string
  description: string
  formats: FormatType[]
  icon: string
}

export type FormatCombination = FormatType[]

// Error Types

/**
 * Error codes for Rewriter API operations
 *
 * @remarks
 * Error code semantics:
 * - **NOT_AVAILABLE**: API exists in browser but cannot be initialized (needs flags enabled or model download)
 * - **NOT_SUPPORTED**: API doesn't exist in current browser/version (wrong browser or version too old)
 * - **INITIALIZATION_FAILED**: API available but rewriter creation failed (runtime error, invalid options)
 * - **REWRITE_FAILED**: Rewrite operation failed during execution (processing error, context issues)
 * - **ABORTED**: Operation was cancelled by user via AbortSignal
 * - **DOWNLOAD_FAILED**: Model download failed (network error, insufficient space)
 * - **INVALID_INPUT**: User provided invalid input parameters (empty text, invalid options)
 * - **UNKNOWN_ERROR**: Unexpected error not matching other categories
 */
export type RewriterErrorCode =
  | 'NOT_AVAILABLE'
  | 'NOT_SUPPORTED'
  | 'INITIALIZATION_FAILED'
  | 'REWRITE_FAILED'
  | 'ABORTED'
  | 'DOWNLOAD_FAILED'
  | 'INVALID_INPUT'
  | 'UNKNOWN_ERROR'

/**
 * Error codes for Translator and Language Detector API operations
 *
 * @remarks
 * Error code semantics:
 * - **NOT_AVAILABLE**: API exists in browser but cannot be initialized (needs flags enabled or model download)
 * - **NOT_SUPPORTED**: API doesn't exist in current browser/version (wrong browser or version too old)
 * - **INITIALIZATION_FAILED**: API available but translator/detector creation failed (runtime error, invalid options)
 * - **TRANSLATION_FAILED**: Translation operation failed during execution (processing error, unsupported language pair)
 * - **LANGUAGE_DETECTION_FAILED**: Language detection failed (insufficient text, ambiguous input)
 * - **UNSUPPORTED_LANGUAGE**: Requested language or language pair is not supported
 * - **ABORTED**: Operation was cancelled by user via AbortSignal
 * - **DOWNLOAD_FAILED**: Model download failed (network error, insufficient space)
 * - **INVALID_INPUT**: User provided invalid input parameters (empty text, missing languages, invalid options)
 * - **UNKNOWN_ERROR**: Unexpected error not matching other categories
 */
export type TranslatorErrorCode =
  | 'NOT_AVAILABLE'
  | 'NOT_SUPPORTED'
  | 'INITIALIZATION_FAILED'
  | 'TRANSLATION_FAILED'
  | 'LANGUAGE_DETECTION_FAILED'
  | 'UNSUPPORTED_LANGUAGE'
  | 'ABORTED'
  | 'DOWNLOAD_FAILED'
  | 'INVALID_INPUT'
  | 'UNKNOWN_ERROR'

/**
 * Error codes for Prompt API (Language Model) operations
 *
 * @remarks
 * Error code semantics:
 * - **NOT_AVAILABLE**: API exists in browser but cannot be initialized (needs flags enabled or model download)
 * - **NOT_SUPPORTED**: API doesn't exist in current browser/version (wrong browser or version too old)
 * - **MODEL_NOT_READY**: Model is downloading or not yet ready to use
 * - **INITIALIZATION_FAILED**: API available but session creation failed (runtime error, invalid options)
 * - **PROMPT_FAILED**: Prompt operation failed during execution (processing error, context too long, safety filters)
 * - **ABORTED**: Operation was cancelled by user via AbortSignal
 * - **DOWNLOAD_FAILED**: Model download failed (network error, insufficient space)
 * - **INVALID_INPUT**: User provided invalid input parameters (empty prompt, invalid options)
 * - **RESPONSE_ERROR**: Model generated invalid or malformed response
 * - **UNKNOWN_ERROR**: Unexpected error not matching other categories
 */
export type PromptErrorCode =
  | 'NOT_AVAILABLE'
  | 'NOT_SUPPORTED'
  | 'MODEL_NOT_READY'
  | 'INITIALIZATION_FAILED'
  | 'PROMPT_FAILED'
  | 'ABORTED'
  | 'DOWNLOAD_FAILED'
  | 'INVALID_INPUT'
  | 'RESPONSE_ERROR'
  | 'UNKNOWN_ERROR'

// Writer API Types
export type AIWriterTone = 'formal' | 'neutral' | 'casual'
export type AIWriterFormat = 'markdown' | 'plain-text'
export type AIWriterLength = 'short' | 'medium' | 'long'

export interface AIWriterCreateOptions {
  /**
   * The tone for generated text
   * @default 'neutral'
   */
  tone?: AIWriterTone

  /**
   * The format of generated text
   * @default 'plain-text'
   */
  format?: AIWriterFormat

  /**
   * Target length for generated text
   * @default 'medium'
   */
  length?: AIWriterLength

  /**
   * Shared context that applies to all writing operations
   * Provides background information for better results
   */
  sharedContext?: string

  /**
   * Expected input languages (BCP 47 codes)
   */
  expectedInputLanguages?: string[]

  /**
   * Expected context languages (BCP 47 codes)
   */
  expectedContextLanguages?: string[]

  /**
   * Output language for generated text
   */
  outputLanguage?: string

  /**
   * Signal to abort ongoing operations
   */
  signal?: AbortSignal

  /**
   * Monitor download progress when model needs to be downloaded
   */
  monitor?: (progress: AIModelDownloadProgress) => void
}

export interface AIWriteOptions {
  /**
   * Additional context specific to this writing operation
   * Complements the sharedContext from create()
   */
  context?: string

  /**
   * Signal to abort this specific write operation
   */
  signal?: AbortSignal
}

export interface AIWriter {
  /**
   * Generate text without streaming
   * @param input - The prompt or text to expand/generate from
   * @param options - Options for this specific write operation
   * @returns The generated text
   */
  write(input: string, options?: AIWriteOptions): Promise<string>

  /**
   * Generate text with streaming output
   * @param input - The prompt or text to expand/generate from
   * @param options - Options for this specific write operation
   * @returns An async iterable that yields chunks of the generated text
   */
  writeStreaming(input: string, options?: AIWriteOptions): AsyncIterable<string>

  /**
   * Destroy the writer instance and free up resources
   */
  destroy(): void
}

export interface AIWriterFactory {
  /**
   * Create a new writer instance
   * @param options - Configuration options for the writer
   * @returns A promise that resolves to a writer instance
   */
  create(options?: AIWriterCreateOptions): Promise<AIWriter>

  /**
   * Check if the writer API is available
   * @returns A promise that resolves to the availability status
   */
  availability(): Promise<AICapabilityAvailability>
}

// Proofreader API Types
export interface AIProofreaderCreateOptions {
  /**
   * Expected input languages (BCP 47 codes)
   * @default ['en']
   */
  expectedInputLanguages?: string[]

  /**
   * Signal to abort ongoing operations
   */
  signal?: AbortSignal

  /**
   * Monitor download progress when model needs to be downloaded
   */
  monitor?: (progress: AIModelDownloadProgress) => void
}

export interface Correction {
  /**
   * Start position of the error in the original text
   */
  startIndex: number

  /**
   * End position of the error in the original text
   */
  endIndex: number

  /**
   * The original text that needs correction
   */
  originalText: string

  /**
   * The suggested corrected text
   */
  suggestedText: string

  /**
   * Type of error detected
   */
  errorType?: 'grammar' | 'spelling' | 'punctuation' | 'style'

  /**
   * Explanation of why this correction is suggested
   */
  explanation?: string
}

export interface ProofreadResult {
  /**
   * The fully corrected text
   */
  corrected: string

  /**
   * Array of individual corrections made
   */
  corrections: Correction[]
}

export interface AIProofreader {
  /**
   * Proofread text and return corrections
   * @param input - The text to proofread
   * @returns The corrected text and list of corrections
   */
  proofread(input: string): Promise<ProofreadResult>

  /**
   * Destroy the proofreader instance and free up resources
   */
  destroy(): void
}

export interface AIProofreaderFactory {
  /**
   * Create a new proofreader instance
   * @param options - Configuration options for the proofreader
   * @returns A promise that resolves to a proofreader instance
   */
  create(options?: AIProofreaderCreateOptions): Promise<AIProofreader>

  /**
   * Check if the proofreader API is available
   * @returns A promise that resolves to the availability status
   */
  availability(): Promise<AICapabilityAvailability>
}

/**
 * Error codes for Writer API operations
 *
 * @remarks
 * Error code semantics:
 * - **NOT_AVAILABLE**: API exists in browser but cannot be initialized (needs flags enabled or model download)
 * - **NOT_SUPPORTED**: API doesn't exist in current browser/version (wrong browser or version too old)
 * - **INITIALIZATION_FAILED**: API available but writer creation failed (runtime error, invalid options)
 * - **WRITE_FAILED**: Write operation failed during execution (processing error, context issues)
 * - **ABORTED**: Operation was cancelled by user via AbortSignal
 * - **DOWNLOAD_FAILED**: Model download failed (network error, insufficient space)
 * - **INVALID_INPUT**: User provided invalid input parameters (empty text, invalid options)
 * - **UNKNOWN_ERROR**: Unexpected error not matching other categories
 */
export type WriterErrorCode =
  | 'NOT_AVAILABLE'
  | 'NOT_SUPPORTED'
  | 'INITIALIZATION_FAILED'
  | 'WRITE_FAILED'
  | 'ABORTED'
  | 'DOWNLOAD_FAILED'
  | 'INVALID_INPUT'
  | 'UNKNOWN_ERROR'

/**
 * Error codes for Proofreader API operations
 *
 * @remarks
 * Error code semantics:
 * - **NOT_AVAILABLE**: API exists in browser but cannot be initialized (needs flags enabled or model download)
 * - **NOT_SUPPORTED**: API doesn't exist in current browser/version (wrong browser or version too old)
 * - **INITIALIZATION_FAILED**: API available but proofreader creation failed (runtime error, invalid options)
 * - **PROOFREAD_FAILED**: Proofread operation failed during execution (processing error, unsupported language)
 * - **ABORTED**: Operation was cancelled by user via AbortSignal
 * - **DOWNLOAD_FAILED**: Model download failed (network error, insufficient space)
 * - **INVALID_INPUT**: User provided invalid input parameters (empty text, invalid options)
 * - **UNKNOWN_ERROR**: Unexpected error not matching other categories
 */
export type ProofreaderErrorCode =
  | 'NOT_AVAILABLE'
  | 'NOT_SUPPORTED'
  | 'INITIALIZATION_FAILED'
  | 'PROOFREAD_FAILED'
  | 'ABORTED'
  | 'DOWNLOAD_FAILED'
  | 'INVALID_INPUT'
  | 'UNKNOWN_ERROR'
