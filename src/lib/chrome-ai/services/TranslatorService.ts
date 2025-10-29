import { reportError } from '@/lib/errors/report-error'
import {
  TranslatorError,
  isRetryableTranslatorError,
  isTranslatorAbortError,
} from '../errors'
import {
  createTranslator,
  createLanguageDetector,
  destroyTranslator,
  destroyLanguageDetector,
  translateText,
  translateTextStreaming,
  detectLanguage,
  checkTranslatorAvailability,
} from '../translator'
import { validateTextInput } from '../utils/validator'
import { sanitizeText } from '../utils/sanitizer'
import { chunkText, needsChunking, reassembleChunks, type TextChunk } from '../utils/contentChunker'
import {
  analyzeReadingLevel,
  calculateReadingLevelDelta,
  detectIdioms,
  splitIntoSentences,
  type ReadingLevelAnalysis,
  type IdiomNote,
} from '../utils/linguistics'
import { CONTENT_LIMITS } from '../constants'
import type { RetryOptions } from '../utils/retryHandler'
import type {
  AITranslator,
  AILanguageDetector,
  AITranslatorCreateOptions,
  AILanguageDetectorCreateOptions,
  AITranslatorLanguage,
  AILanguageDetectionResult,
  AIModelDownloadProgress,
  TranslatorErrorCode,
} from '../types'

export interface TranslatorServiceConfig {
  /**
   * Enable automatic retry on failures
   * @default true
   */
  enableRetry?: boolean

  /**
   * Retry configuration
   */
  retryOptions?: RetryOptions

  /**
   * Enable input validation and sanitization
   * @default true
   */
  enableValidation?: boolean

  /**
   * Minimum confidence threshold for language detection (0.0 - 1.0)
   * @default 0.5
   */
  minConfidence?: number

  /**
   * Monitor download progress when model needs to be downloaded
   * Callback receives download progress updates
   */
  monitor?: (progress: AIModelDownloadProgress) => void

  /**
   * Enable automatic chunking for long content
   * @default true
   */
  enableChunking?: boolean

  /**
   * Maximum characters per chunk during chunked translation
   * @default CONTENT_LIMITS.chunkSize
   */
  chunkSize?: number

  /**
   * Allowable deviation ratio for reading level preservation
   * @default 0.15 (±15%)
   */
  readingLevelTolerance?: number

  /**
   * Enable idiom detection and context notes
   * @default true
   */
  enableIdiomNotes?: boolean

  /**
   * Timeout for individual translation operations (milliseconds)
   * @default 10000
   */
  operationTimeoutMs?: number

  /**
   * Maximum total processing window for a translation request
   * @default 10000
   */
  maxProcessingTimeMs?: number
}

export interface TranslateOptions {
  /**
   * Source language code (BCP 47 format)
   * If not provided, will attempt auto-detection
   */
  sourceLanguage?: AITranslatorLanguage

  /**
   * Target language code (BCP 47 format)
   * Required
   */
  targetLanguage: AITranslatorLanguage

  /**
   * Signal to abort the translation
   */
  signal?: AbortSignal
}

export interface TranslationChunkEvent {
  index: number
  sourceText: string
  translatedText: string
  analysis: ReadingLevelAnalysis
  delta: number
}

export interface TranslationResult {
  translatedText: string
  sourceLanguage: AITranslatorLanguage
  targetLanguage: AITranslatorLanguage
  detectedLanguage?: AITranslatorLanguage
  detectionConfidence?: number
  readingLevel: {
    source: ReadingLevelAnalysis
    target: ReadingLevelAnalysis
    preserved: boolean
    delta: number
  }
  idiomNotes: IdiomNote[]
  chunks: Array<{
    index: number
    sourceLength: number
    translatedLength: number
  }>
  durationMs: number
  autoDetectedSource: boolean
}

export interface TranslateRequestOptions extends TranslateOptions {
  /**
   * Preserve reading level metrics between source and translated text
   * @default true
   */
  preserveReadingLevel?: boolean

  /**
   * Include idiom detection notes in the result
   * @default config.enableIdiomNotes
   */
  maintainIdioms?: boolean

  /**
   * Custom chunk size override
   */
  chunkSize?: number

  /**
   * Callback invoked after each chunk is translated
   */
  onChunk?: (event: TranslationChunkEvent) => void

  /**
   * Precomputed reading level analysis for the source text
   */
  sourceAnalysis?: ReadingLevelAnalysis
}

/**
 * High-level service for Chrome Translator and Language Detector APIs
 * Provides translation with automatic language detection, validation, and retry logic
 *
 * @example
 * ```typescript
 * const service = new TranslatorService({
 *   enableRetry: true,
 *   enableValidation: true
 * })
 *
 * // Detect language
 * const detected = await service.detectLanguage('Hello world')
 * console.log(detected[0]) // { detectedLanguage: 'en', confidence: 0.99 }
 *
 * // Translate with known languages
 * const translated = await service.translate('Hello world', {
 *   sourceLanguage: 'en',
 *   targetLanguage: 'es'
 * })
 *
 * // Auto-detect and translate
 * const autoTranslated = await service.detectAndTranslate('Hello world', 'es')
 *
 * service.destroy()
 * ```
 */
export class TranslatorService {
  private config: Omit<Required<TranslatorServiceConfig>, 'monitor'> & {
    monitor?: (progress: AIModelDownloadProgress) => void
  }
  private translator: AITranslator | null = null
  private detector: AILanguageDetector | null = null
  private isInitialized = false
  private currentSourceLang: AITranslatorLanguage | null = null
  private currentTargetLang: AITranslatorLanguage | null = null

  constructor(config: TranslatorServiceConfig = {}) {
    const operationTimeout = config.operationTimeoutMs ?? 10000
    const retryOptions: RetryOptions = {
      maxAttempts: config.retryOptions?.maxAttempts ?? 3,
      baseDelay: config.retryOptions?.baseDelay ?? 500,
      maxDelay: config.retryOptions?.maxDelay ?? 4000,
      timeout: config.retryOptions?.timeout ?? operationTimeout,
      onRetry: config.retryOptions?.onRetry,
    }

    this.config = {
      enableRetry: config.enableRetry ?? true,
      retryOptions,
      enableValidation: config.enableValidation ?? true,
      minConfidence: config.minConfidence ?? 0.5,
      monitor: config.monitor,
      enableChunking: config.enableChunking ?? true,
      chunkSize: config.chunkSize ?? CONTENT_LIMITS.chunkSize,
      readingLevelTolerance: config.readingLevelTolerance ?? 0.15,
      enableIdiomNotes: config.enableIdiomNotes ?? true,
      operationTimeoutMs: operationTimeout,
      maxProcessingTimeMs: Math.max(
        config.maxProcessingTimeMs ?? operationTimeout,
        operationTimeout
      ),
    }
  }

  /**
   * Initialize the language detector
   * The detector is used for auto-detection features
   */
  async initializeDetector(): Promise<void> {
    if (this.detector) {
      return
    }

    try {
      const detectorOptions: AILanguageDetectorCreateOptions = {}

      // Add monitor if provided
      if (this.config.monitor) {
        detectorOptions.monitor = this.config.monitor
      }

      if (this.config.enableRetry) {
        this.detector = await this.runWithRetry(
          () => createLanguageDetector(detectorOptions),
          'initialize language detector',
          this.config.operationTimeoutMs,
          'INITIALIZATION_FAILED'
        )
      } else {
        this.detector = await this.withOperationTimeout(
          createLanguageDetector(detectorOptions),
          'initialize language detector',
          this.config.operationTimeoutMs,
          'INITIALIZATION_FAILED'
        )
      }
    } catch (error) {
      reportError({
        error,
        context: { operation: 'initializeDetector' },
        severity: 'error',
        source: 'chrome-ai:translator-service',
      })
      throw error
    }
  }

  /**
   * Initialize a translator for specific language pair
   * Creates or recreates translator if language pair changes
   */
  private async ensureTranslator(
    sourceLanguage: AITranslatorLanguage,
    targetLanguage: AITranslatorLanguage
  ): Promise<void> {
    // Check if we need to create a new translator
    const needsNewTranslator =
      !this.translator ||
      this.currentSourceLang !== sourceLanguage ||
      this.currentTargetLang !== targetLanguage

    if (!needsNewTranslator) {
      return
    }

    // Destroy existing translator if any
    if (this.translator) {
      destroyTranslator(this.translator)
      this.translator = null
    }

    // Create new translator
    try {
      const options: AITranslatorCreateOptions = {
        sourceLanguage,
        targetLanguage,
      }

      // Add monitor if provided
      if (this.config.monitor) {
        options.monitor = this.config.monitor
      }

      if (this.config.enableRetry) {
        this.translator = await this.runWithRetry(
          () => createTranslator(options),
          'initialize translator',
          this.config.operationTimeoutMs,
          'INITIALIZATION_FAILED'
        )
      } else {
        this.translator = await this.withOperationTimeout(
          createTranslator(options),
          'initialize translator',
          this.config.operationTimeoutMs,
          'INITIALIZATION_FAILED'
        )
      }

      this.currentSourceLang = sourceLanguage
      this.currentTargetLang = targetLanguage
      this.isInitialized = true
    } catch (error) {
      reportError({
        error,
        context: { operation: 'ensureTranslator', sourceLanguage, targetLanguage },
        severity: 'error',
        source: 'chrome-ai:translator-service',
      })
      throw error
    }
  }

  /**
   * Detect the language of the given text
   * @param text - Text to analyze
   * @returns Array of detected languages with confidence scores, sorted by confidence (highest first)
   */
  async detectLanguage(text: string): Promise<AILanguageDetectionResult[]> {
    // Validate input
    if (this.config.enableValidation) {
      const validation = validateTextInput(text)
      if (!validation.valid) {
        throw validation.error
      }
      text = sanitizeText(text)
    }

    // Ensure detector is initialized
    if (!this.detector) {
      await this.initializeDetector()
    }

    try {
      let results: AILanguageDetectionResult[]

      if (this.config.enableRetry) {
        results = await this.runWithRetry(
          () => detectLanguage(this.detector!, text),
          'language detection',
          this.config.operationTimeoutMs,
          'LANGUAGE_DETECTION_FAILED'
        )
      } else {
        results = await this.withOperationTimeout(
          detectLanguage(this.detector!, text),
          'Language detection',
          this.config.operationTimeoutMs,
          'LANGUAGE_DETECTION_FAILED'
        )
      }

      return results
    } catch (error) {
      reportError({
        error,
        context: { operation: 'detectLanguage', textLength: text.length },
        severity: 'error',
        source: 'chrome-ai:translator-service',
      })
      throw error
    }
  }

  /**
   * Translate text and return detailed metadata about the operation
   * @param text - Text to translate
   * @param options - Translation options with optional enhancements
   * @returns Translation result with reading level and idiom metadata
   */
  async translateDetailed(text: string, options: TranslateRequestOptions): Promise<TranslationResult> {
    if (this.config.enableValidation) {
      const validation = validateTextInput(text)
      if (!validation.valid) {
        throw validation.error
      }
      text = sanitizeText(text)
    }

    this.throwIfAborted(options.signal)

    if (!options.targetLanguage) {
      throw new TranslatorError('Target language must be provided for translation.', 'INVALID_INPUT')
    }

    const preserveReadingLevel = options.preserveReadingLevel ?? true
    const maintainIdioms = options.maintainIdioms ?? this.config.enableIdiomNotes
    const sourceAnalysis = options.sourceAnalysis ?? analyzeReadingLevel(text)
    const idiomNotes = maintainIdioms ? detectIdioms(text) : []

    let sourceLanguage = options.sourceLanguage
    let detectionConfidence: number | undefined
    let autoDetectedSource = false

    if (!sourceLanguage) {
      const detectionResults = await this.detectLanguage(text)
      if (detectionResults.length === 0) {
        throw new TranslatorError(
          'Could not detect language of the input text',
          'LANGUAGE_DETECTION_FAILED'
        )
      }

      const topResult = detectionResults[0]
      if (topResult.confidence < this.config.minConfidence) {
        throw new TranslatorError(
          `Language detection confidence (${topResult.confidence.toFixed(2)}) is below threshold (${this.config.minConfidence}). ` +
            'Try providing a longer text sample or specify the source language manually.',
          'LANGUAGE_DETECTION_FAILED'
        )
      }

      sourceLanguage = topResult.detectedLanguage
      detectionConfidence = topResult.confidence
      autoDetectedSource = true
    }

    this.throwIfAborted(options.signal)
    await this.ensureLanguageSupport(sourceLanguage, options.targetLanguage)
    await this.ensureTranslator(sourceLanguage, options.targetLanguage)

    const translationStart = Date.now()
    const chunkSize = options.chunkSize ?? this.config.chunkSize
    const shouldChunk =
      this.config.enableChunking && chunkSize > 0 && needsChunking(text, chunkSize)
    const sourceChunks = shouldChunk
      ? chunkText(text, { maxChunkSize: chunkSize })
      : [{ text, index: 0 }]

    const translatedChunks: TextChunk[] = []
    const chunkMetadata: TranslationResult['chunks'] = []
    let remainingBudget = this.config.maxProcessingTimeMs

    for (let i = 0; i < sourceChunks.length; i++) {
      this.throwIfAborted(options.signal)
      const chunk = sourceChunks[i]
      const chunkSourceAnalysis = analyzeReadingLevel(chunk.text)
      const timeoutForChunk = this.computeChunkTimeout(remainingBudget, sourceChunks.length - i)

      const chunkOutcome = await this.translateChunkText(
        chunk.text,
        chunkSourceAnalysis,
        preserveReadingLevel,
        timeoutForChunk,
        options
      )

      translatedChunks.push({
        index: chunk.index,
        text: chunkOutcome.translatedText,
      })

      chunkMetadata.push({
        index: chunk.index,
        sourceLength: chunk.text.length,
        translatedLength: chunkOutcome.translatedText.length,
      })

      options.onChunk?.({
        index: chunk.index,
        sourceText: chunk.text,
        translatedText: chunkOutcome.translatedText,
        analysis: chunkOutcome.analysis,
        delta: chunkOutcome.delta,
      })

      remainingBudget = this.config.maxProcessingTimeMs - (Date.now() - translationStart)
      if (remainingBudget <= 0 && i < sourceChunks.length - 1) {
        throw new TranslatorError(
          `Translation exceeded allotted processing window of ${this.config.maxProcessingTimeMs}ms`,
          'TRANSLATION_FAILED'
        )
      }
    }

    const combinedText = shouldChunk
      ? reassembleChunks(translatedChunks)
      : translatedChunks[0]?.text ?? ''

    let targetAnalysis = analyzeReadingLevel(combinedText)
    let delta = calculateReadingLevelDelta(sourceAnalysis, targetAnalysis)
    let finalText = combinedText

    if (preserveReadingLevel && delta > this.config.readingLevelTolerance) {
      const adjusted = this.adjustReadingLevel(combinedText, sourceAnalysis, remainingBudget)
      finalText = adjusted.text
      targetAnalysis = adjusted.analysis
      delta = calculateReadingLevelDelta(sourceAnalysis, targetAnalysis)
    }

    if (maintainIdioms && idiomNotes.length > 0) {
      const notesBlock = idiomNotes
        .map(
          (note, idx) =>
            `${idx + 1}. ${note.idiom} — ${note.explanation} (${note.culturalContext})`
        )
        .join('\n')
      finalText = `${finalText}\n\nIdiom notes:\n${notesBlock}`
    }

    const durationMs = Date.now() - translationStart

    return {
      translatedText: finalText,
      sourceLanguage,
      targetLanguage: options.targetLanguage,
      detectedLanguage: autoDetectedSource ? sourceLanguage : options.sourceLanguage,
      detectionConfidence,
      readingLevel: {
        source: sourceAnalysis,
        target: targetAnalysis,
        preserved: delta <= this.config.readingLevelTolerance,
        delta,
      },
      idiomNotes: maintainIdioms ? idiomNotes : [],
      chunks: chunkMetadata,
      durationMs,
      autoDetectedSource,
    }
  }

  /**
   * Translate text from source language to target language
   * @param text - Text to translate
   * @param options - Translation options (source and target languages)
   * @returns Translated text
   */
  async translate(text: string, options: TranslateRequestOptions): Promise<string> {
    const result = await this.translateDetailed(text, options)
    return result.translatedText
  }

  /**
   * Translate text with streaming output
   * @param text - Text to translate
   * @param options - Translation options
   * @returns AsyncIterable that yields chunks of translated text
   */
  async *translateStream(
    text: string,
    options: TranslateOptions
  ): AsyncIterable<string> {
    this.throwIfAborted(options.signal)
    // Validate input
    if (this.config.enableValidation) {
      const validation = validateTextInput(text)
      if (!validation.valid) {
        throw validation.error
      }
      text = sanitizeText(text)
    }

    // Ensure source language is provided
    if (!options.sourceLanguage) {
      throw new TranslatorError(
        'Source language must be provided for streaming translation',
        'INVALID_INPUT'
      )
    }

    await this.ensureLanguageSupport(options.sourceLanguage, options.targetLanguage)
    // Ensure translator is initialized for this language pair
    await this.ensureTranslator(options.sourceLanguage, options.targetLanguage)

    try {
      const stream = translateTextStreaming(this.translator!, text)

      for await (const chunk of stream) {
        this.throwIfAborted(options.signal)
        yield chunk
      }
    } catch (error) {
      reportError({
        error,
        context: { operation: 'translateStream', textLength: text.length, options },
        severity: 'error',
        source: 'chrome-ai:translator-service',
      })
      throw error
    }
  }

  /**
   * Detect language and translate in one operation
   * Automatically detects source language and translates to target language
   * @param text - Text to detect and translate
   * @param targetLanguage - Target language code
   * @returns Object containing detected language, confidence, and translated text
   */
  async detectAndTranslate(
    text: string,
    targetLanguage: AITranslatorLanguage,
    options: Omit<TranslateRequestOptions, 'targetLanguage' | 'sourceLanguage'> = {}
  ): Promise<TranslationResult & { confidence: number }> {
    this.throwIfAborted(options.signal)
    // Detect language
    const detectionResults = await this.detectLanguage(text)

    this.throwIfAborted(options.signal)

    if (detectionResults.length === 0) {
      throw new TranslatorError(
        'Could not detect language of the input text',
        'LANGUAGE_DETECTION_FAILED'
      )
    }

    const topResult = detectionResults[0]

    // Check confidence threshold
    if (topResult.confidence < this.config.minConfidence) {
      throw new TranslatorError(
        `Language detection confidence (${topResult.confidence.toFixed(2)}) is below threshold (${this.config.minConfidence}). ` +
          'Try providing a longer text sample or specify the source language manually.',
        'LANGUAGE_DETECTION_FAILED'
      )
    }

    // Check if source and target are the same
    if (topResult.detectedLanguage === targetLanguage) {
      // No translation needed
      const maintainIdioms = options.maintainIdioms ?? this.config.enableIdiomNotes
      const sourceAnalysis = options.sourceAnalysis ?? analyzeReadingLevel(text)
      const idiomNotes = maintainIdioms ? detectIdioms(text) : []

      let finalText = text
      if (maintainIdioms && idiomNotes.length > 0) {
        const notesBlock = idiomNotes
          .map(
            (note, idx) =>
              `${idx + 1}. ${note.idiom} — ${note.explanation} (${note.culturalContext})`
          )
          .join('\n')
        finalText = `${finalText}\n\nIdiom notes:\n${notesBlock}`
      }

      return {
        translatedText: finalText,
        sourceLanguage: topResult.detectedLanguage,
        targetLanguage,
        detectedLanguage: topResult.detectedLanguage,
        detectionConfidence: topResult.confidence,
        readingLevel: {
          source: sourceAnalysis,
          target: sourceAnalysis,
          preserved: true,
          delta: 0,
        },
        idiomNotes: maintainIdioms ? idiomNotes : [],
        chunks: [
          {
            index: 0,
            sourceLength: text.length,
            translatedLength: finalText.length,
          },
        ],
        durationMs: 0,
        autoDetectedSource: true,
        confidence: topResult.confidence,
      }
    }

    // Translate
    const translationResult = await this.translateDetailed(text, {
      sourceLanguage: topResult.detectedLanguage,
      targetLanguage,
      ...options,
    })

    return {
      ...translationResult,
      autoDetectedSource: true,
      detectedLanguage: topResult.detectedLanguage,
      detectionConfidence: topResult.confidence,
      confidence: topResult.confidence,
    }
  }

  /**
   * Get the currently configured language pair
   * @returns Object with source and target languages, or null if not initialized
   */
  getCurrentLanguagePair(): { source: AITranslatorLanguage; target: AITranslatorLanguage } | null {
    if (!this.currentSourceLang || !this.currentTargetLang) {
      return null
    }
    return {
      source: this.currentSourceLang,
      target: this.currentTargetLang,
    }
  }

  /**
   * Check if the service is initialized with a translator
   */
  isTranslatorInitialized(): boolean {
    return this.isInitialized && this.translator !== null
  }

  /**
   * Check if the detector is initialized
   */
  isDetectorInitialized(): boolean {
    return this.detector !== null
  }

  /**
   * Destroy the translator service and free resources
   * Call this when done using the service
   */
  destroy(): void {
    if (this.translator) {
      destroyTranslator(this.translator)
      this.translator = null
    }

    if (this.detector) {
      destroyLanguageDetector(this.detector)
      this.detector = null
    }

    this.isInitialized = false
    this.currentSourceLang = null
    this.currentTargetLang = null
  }

  private async translateChunkText(
    text: string,
    sourceAnalysis: ReadingLevelAnalysis,
    preserveReadingLevel: boolean,
    timeoutMs: number,
    options: TranslateRequestOptions
  ): Promise<{ translatedText: string; analysis: ReadingLevelAnalysis; delta: number }> {
    this.throwIfAborted(options.signal)

    try {
      let translated = await this.runWithRetry(
        () => translateText(this.translator!, text),
        'translation',
        timeoutMs,
        'TRANSLATION_FAILED'
      )

      let analysis = analyzeReadingLevel(translated)
      let delta = calculateReadingLevelDelta(sourceAnalysis, analysis)

      if (
        preserveReadingLevel &&
        delta > this.config.readingLevelTolerance &&
        sourceAnalysis.sentenceCount > 1
      ) {
        const sentenceOutcome = await this.translateChunkSentenceBySentence(
          text,
          sourceAnalysis,
          timeoutMs,
          options
        )
        translated = sentenceOutcome.translatedText
        analysis = sentenceOutcome.analysis
        delta = sentenceOutcome.delta
      }

      return { translatedText: translated, analysis, delta }
    } catch (error) {
      reportError({
        error,
        context: { operation: 'translateChunk', textLength: text.length },
        severity: 'error',
        source: 'chrome-ai:translator-service',
      })
      throw error
    }
  }

  private async translateChunkSentenceBySentence(
    text: string,
    sourceAnalysis: ReadingLevelAnalysis,
    timeoutMs: number,
    options: TranslateRequestOptions
  ): Promise<{ translatedText: string; analysis: ReadingLevelAnalysis; delta: number }> {
    this.throwIfAborted(options.signal)

    const sentences = splitIntoSentences(text)
    if (sentences.length <= 1) {
      const translated = await this.runWithRetry(
        () => translateText(this.translator!, text),
        'translation',
        timeoutMs,
        'TRANSLATION_FAILED'
      )
      const analysis = analyzeReadingLevel(translated)
      return {
        translatedText: translated,
        analysis,
        delta: calculateReadingLevelDelta(sourceAnalysis, analysis),
      }
    }

    const perSentenceTimeout = Math.max(300, Math.floor(timeoutMs / sentences.length))
    const translatedSentences: string[] = []

    for (const sentence of sentences) {
      this.throwIfAborted(options.signal)
      const trimmed = sentence.trim()
      if (trimmed.length === 0) {
        continue
      }
      const translated = await this.runWithRetry(
        () => translateText(this.translator!, trimmed),
        'sentence translation',
        perSentenceTimeout,
        'TRANSLATION_FAILED'
      )
      translatedSentences.push(translated.trim())
    }

    const combined = translatedSentences.join(' ')
    const analysis = analyzeReadingLevel(combined)

    return {
      translatedText: combined,
      analysis,
      delta: calculateReadingLevelDelta(sourceAnalysis, analysis),
    }
  }

  private adjustReadingLevel(
    translatedText: string,
    sourceAnalysis: ReadingLevelAnalysis,
    _remainingBudget: number
  ): { text: string; analysis: ReadingLevelAnalysis } {
    void _remainingBudget
    const sentences = splitIntoSentences(translatedText)
    if (sentences.length <= 1) {
      const analysis = analyzeReadingLevel(translatedText)
      return { text: translatedText, analysis }
    }

    const adjustedSentences: string[] = []
    const targetAnalysis = analyzeReadingLevel(translatedText)
    const upperBound = sourceAnalysis.averageSentenceLength * 1.3
    const lowerBound = sourceAnalysis.averageSentenceLength * 0.7

    if (targetAnalysis.averageSentenceLength > upperBound) {
      for (const sentence of sentences) {
        const wordCount = sentence.split(/\s+/).filter(Boolean).length
        if (wordCount <= upperBound) {
          adjustedSentences.push(sentence)
          continue
        }

        const softened = sentence
          .replace(/[,;:—–-]\s+/g, '. ')
          .replace(/\s{2,}/g, ' ')
          .trim()
        const fragments = splitIntoSentences(softened)
        if (fragments.length === 0) {
          adjustedSentences.push(sentence)
        } else {
          adjustedSentences.push(...fragments)
        }
      }
    } else if (targetAnalysis.averageSentenceLength < lowerBound) {
      let buffer = ''
      for (const sentence of sentences) {
        const trimmed = sentence.trim()
        if (!trimmed) {
          continue
        }

        const bufferWords = buffer.split(/\s+/).filter(Boolean).length
        const sentenceWords = trimmed.split(/\s+/).filter(Boolean).length

        if (
          buffer &&
          bufferWords + sentenceWords <= sourceAnalysis.averageSentenceLength * 1.1
        ) {
          const merged = `${buffer} ${trimmed.charAt(0).toLowerCase()}${trimmed.slice(1)}`
          adjustedSentences[adjustedSentences.length - 1] = merged
          buffer = merged
        } else {
          adjustedSentences.push(trimmed)
          buffer = trimmed
        }
      }
    } else {
      adjustedSentences.push(...sentences)
    }

    const adjustedText = adjustedSentences.join(' ').replace(/\s+/g, ' ').trim()
    const analysis = analyzeReadingLevel(adjustedText)
    return { text: adjustedText, analysis }
  }

  private computeChunkTimeout(remainingBudget: number, remainingChunks: number): number {
    if (!Number.isFinite(remainingBudget) || remainingBudget <= 0) {
      return this.config.operationTimeoutMs
    }

    const chunksLeft = Math.max(remainingChunks, 1)
    const perChunk = Math.max(500, Math.floor(remainingBudget / chunksLeft))
    return Math.min(perChunk, this.config.operationTimeoutMs)
  }

  private async ensureLanguageSupport(
    sourceLanguage: AITranslatorLanguage,
    targetLanguage: AITranslatorLanguage
  ): Promise<void> {
    try {
      const availability = await checkTranslatorAvailability(sourceLanguage, targetLanguage)
      if (availability === 'unavailable') {
        throw new TranslatorError(
          `The language pair ${sourceLanguage} → ${targetLanguage} is not supported by Chrome Translator.`,
          'UNSUPPORTED_LANGUAGE'
        )
      }
    } catch (error) {
      if (error instanceof TranslatorError) {
        throw error
      }
      throw new TranslatorError(
        error instanceof Error ? error.message : 'Failed to verify translator availability',
        'INITIALIZATION_FAILED',
        error
      )
    }
  }

  private async runWithRetry<T>(
    operation: () => Promise<T>,
    operationName: string,
    timeoutMs: number,
    failureCode: TranslatorErrorCode
  ): Promise<T> {
    const maxAttempts = this.config.enableRetry ? this.config.retryOptions.maxAttempts ?? 1 : 1
    const baseDelay = this.config.retryOptions.baseDelay ?? 500
    const maxDelay = this.config.retryOptions.maxDelay ?? 4000
    const onRetry = this.config.retryOptions.onRetry

    let attempt = 0
    let lastError: unknown

    while (attempt < maxAttempts) {
      attempt += 1
      try {
        return await this.withOperationTimeout(operation(), operationName, timeoutMs, failureCode)
      } catch (error) {
        if (isTranslatorAbortError(error)) {
          throw error
        }

        if (!isRetryableTranslatorError(error) || !this.config.enableRetry) {
          if (error instanceof TranslatorError) {
            throw error
          }
          throw new TranslatorError(
            error instanceof Error ? error.message : String(error),
            failureCode,
            error
          )
        }

        lastError = error

        if (attempt >= maxAttempts) {
          break
        }

        const delay = Math.min(baseDelay * Math.pow(2, attempt - 1), maxDelay)
        if (onRetry) {
          onRetry(attempt, error instanceof Error ? error : new Error(String(error)))
        }
        await this.sleep(delay)
      }
    }

    if (lastError instanceof TranslatorError) {
      throw lastError
    }

    throw new TranslatorError(
      lastError instanceof Error
        ? `Operation "${operationName}" failed: ${lastError.message}`
        : `Operation "${operationName}" failed`,
      failureCode,
      lastError
    )
  }

  private async withOperationTimeout<T>(
    promise: Promise<T>,
    operation: string,
    timeoutMs?: number,
    failureCode: TranslatorErrorCode = 'TRANSLATION_FAILED'
  ): Promise<T> {
    const timeout = timeoutMs ?? this.config.operationTimeoutMs
    if (!timeout || timeout <= 0) {
      return promise
    }

    let timeoutId: ReturnType<typeof setTimeout> | undefined

    const timeoutPromise = new Promise<never>((_, reject) => {
      timeoutId = setTimeout(() => {
        reject(
          new TranslatorError(
            `${operation} timed out after ${timeout}ms`,
            failureCode
          )
        )
      }, timeout)
    })

    try {
      const result = await Promise.race([promise, timeoutPromise])
      if (timeoutId !== undefined) {
        clearTimeout(timeoutId)
      }
      return result as T
    } catch (error) {
      if (timeoutId !== undefined) {
        clearTimeout(timeoutId)
      }
      throw error
    }
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms))
  }

  private throwIfAborted(signal?: AbortSignal): void {
    if (signal?.aborted) {
      throw new TranslatorError('Translation operation was aborted', 'ABORTED')
    }
  }
}
