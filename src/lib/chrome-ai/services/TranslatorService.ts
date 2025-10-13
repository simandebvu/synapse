import { reportError } from '@/lib/errors/report-error'
import { TranslatorError } from '../errors'
import {
  createTranslator,
  createLanguageDetector,
  destroyTranslator,
  destroyLanguageDetector,
  translateText,
  translateTextStreaming,
  detectLanguage,
} from '../translator'
import { validateTextInput } from '../utils/validator'
import { sanitizeText } from '../utils/sanitizer'
import { withRetry, type RetryOptions } from '../utils/retryHandler'
import type {
  AITranslator,
  AILanguageDetector,
  AITranslatorCreateOptions,
  AILanguageDetectorCreateOptions,
  AITranslatorLanguage,
  AILanguageDetectionResult,
  AIModelDownloadProgress,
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
    this.config = {
      enableRetry: config.enableRetry ?? true,
      retryOptions: config.retryOptions ?? {},
      enableValidation: config.enableValidation ?? true,
      minConfidence: config.minConfidence ?? 0.5,
      monitor: config.monitor,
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
        this.detector = await withRetry(
          () => createLanguageDetector(detectorOptions),
          this.config.retryOptions
        )
      } else {
        this.detector = await createLanguageDetector(detectorOptions)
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
        this.translator = await withRetry(
          () => createTranslator(options),
          this.config.retryOptions
        )
      } else {
        this.translator = await createTranslator(options)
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
        results = await withRetry(
          () => detectLanguage(this.detector!, text),
          this.config.retryOptions
        )
      } else {
        results = await detectLanguage(this.detector!, text)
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
   * Translate text from source language to target language
   * @param text - Text to translate
   * @param options - Translation options (source and target languages)
   * @returns Translated text
   */
  async translate(text: string, options: TranslateOptions): Promise<string> {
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
        'Source language must be provided for translation. Use detectAndTranslate() for auto-detection.',
        'INVALID_INPUT'
      )
    }

    // Ensure translator is initialized for this language pair
    await this.ensureTranslator(options.sourceLanguage, options.targetLanguage)

    try {
      let result: string

      if (this.config.enableRetry) {
        result = await withRetry(
          () => translateText(this.translator!, text),
          this.config.retryOptions
        )
      } else {
        result = await translateText(this.translator!, text)
      }

      return result
    } catch (error) {
      reportError({
        error,
        context: { operation: 'translate', textLength: text.length, options },
        severity: 'error',
        source: 'chrome-ai:translator-service',
      })
      throw error
    }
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

    // Ensure translator is initialized for this language pair
    await this.ensureTranslator(options.sourceLanguage, options.targetLanguage)

    try {
      const stream = translateTextStreaming(this.translator!, text)

      for await (const chunk of stream) {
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
    targetLanguage: AITranslatorLanguage
  ): Promise<{
    detectedLanguage: AITranslatorLanguage
    confidence: number
    translatedText: string
  }> {
    // Detect language
    const detectionResults = await this.detectLanguage(text)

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
      return {
        detectedLanguage: topResult.detectedLanguage,
        confidence: topResult.confidence,
        translatedText: text,
      }
    }

    // Translate
    const translatedText = await this.translate(text, {
      sourceLanguage: topResult.detectedLanguage,
      targetLanguage,
    })

    return {
      detectedLanguage: topResult.detectedLanguage,
      confidence: topResult.confidence,
      translatedText,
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
}
