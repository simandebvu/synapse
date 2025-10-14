import { reportError } from '@/lib/errors/report-error'
import { TranslatorError, isTranslatorError, isTranslatorAbortError } from './errors'
import { ErrorMessages } from './errors/errorMessages'
import type {
  AICapabilityAvailability,
  AITranslator,
  AITranslatorCreateOptions,
  AILanguageDetector,
  AILanguageDetectorCreateOptions,
  AILanguageDetectionResult,
} from './types'

/**
 * Check if the Translator API is available in the browser
 * @returns Promise resolving to availability status
 * @see https://developer.chrome.com/docs/ai/translator-api
 */
export const checkTranslatorAvailability = async (
  sourceLanguage: string = 'en',
  targetLanguage: string = 'es'
): Promise<AICapabilityAvailability> => {
  try {
    if (typeof self === 'undefined') {
      return 'unavailable'
    }

    if (!('Translator' in self) || typeof Translator === 'undefined') {
      return 'unavailable'
    }

    // Translator.availability() requires source and target language parameters
    const availability = await Translator.availability({
      sourceLanguage,
      targetLanguage,
    })
    return availability
  } catch (error) {
    reportError({
      error,
      context: { operation: 'checkTranslatorAvailability', sourceLanguage, targetLanguage },
      severity: 'warning',
      source: 'chrome-ai:translator',
    })
    return 'unavailable'
  }
}

/**
 * Check if the Language Detector API is available in the browser
 * @returns Promise resolving to availability status
 * @see https://developer.chrome.com/docs/ai/language-detection
 */
export const checkLanguageDetectorAvailability = async (): Promise<AICapabilityAvailability> => {
  try {
    if (typeof self === 'undefined') {
      return 'unavailable'
    }

    if (!('LanguageDetector' in self) || typeof LanguageDetector === 'undefined') {
      return 'unavailable'
    }

    const availability = await LanguageDetector.availability()
    return availability
  } catch (error) {
    reportError({
      error,
      context: { operation: 'checkLanguageDetectorAvailability' },
      severity: 'warning',
      source: 'chrome-ai:translator',
    })
    return 'unavailable'
  }
}

/**
 * Check if the Translator API is ready to use (without downloading)
 * @returns Promise resolving to true if immediately available
 */
export const isTranslatorReady = async (): Promise<boolean> => {
  const availability = await checkTranslatorAvailability()
  return availability === 'available'
}

/**
 * Check if the Language Detector API is ready to use
 * @returns Promise resolving to true if immediately available
 */
export const isLanguageDetectorReady = async (): Promise<boolean> => {
  const availability = await checkLanguageDetectorAvailability()
  return availability === 'available'
}

/**
 * Create a Translator instance with the specified configuration
 * @param options - Configuration options for the translator (source and target languages required)
 * @returns Promise resolving to a Translator instance
 * @throws TranslatorError if creation fails
 * @see https://developer.chrome.com/docs/ai/translator-api
 */
export const createTranslator = async (
  options: AITranslatorCreateOptions
): Promise<AITranslator> => {
  try {
    if (typeof self === 'undefined') {
      throw new TranslatorError(ErrorMessages.Translator.browserOnly(), 'NOT_SUPPORTED')
    }

    if (!('Translator' in self) || typeof Translator === 'undefined') {
      throw new TranslatorError(ErrorMessages.Translator.notAvailable(), 'NOT_AVAILABLE')
    }

    // Validate required options
    if (!options.sourceLanguage || !options.targetLanguage) {
      throw new TranslatorError(ErrorMessages.Translator.missingLanguages(), 'INVALID_INPUT')
    }

    // Translator.availability() requires the language pair as an argument
    const availability = await Translator.availability({
      sourceLanguage: options.sourceLanguage,
      targetLanguage: options.targetLanguage,
    })

    if (availability === 'unavailable') {
      throw new TranslatorError(ErrorMessages.Translator.notSupported(), 'NOT_SUPPORTED')
    }

    // Log the options being used for debugging
    console.log('[Translator] Creating translator with options:', options)
    console.log('[Translator] Availability status:', availability)

    const translator = await Translator.create(options)

    return translator
  } catch (error) {
    if (isTranslatorError(error)) {
      reportError({
        error,
        context: { operation: 'createTranslator', options },
        severity: 'error',
        source: 'chrome-ai:translator',
      })
      throw error
    }

    if (isTranslatorAbortError(error)) {
      const abortError = new TranslatorError(
        ErrorMessages.Translator.aborted(),
        'ABORTED',
        error
      )
      reportError({
        error: abortError,
        context: { operation: 'createTranslator', options },
        severity: 'info',
        source: 'chrome-ai:translator',
      })
      throw abortError
    }

    // Log the actual error for debugging
    console.error('[Translator] Create failed with error:', error)
    console.error('[Translator] Error details:', {
      name: error instanceof Error ? error.name : 'Unknown',
      message: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined,
    })

    const wrappedError = new TranslatorError(
      ErrorMessages.Translator.initFailed('create') +
        (error instanceof Error ? `: ${error.message}` : ''),
      'INITIALIZATION_FAILED',
      error
    )
    reportError({
      error: wrappedError,
      context: { operation: 'createTranslator', options },
      severity: 'error',
      source: 'chrome-ai:translator',
    })
    throw wrappedError
  }
}

/**
 * Create a Language Detector instance
 * @param options - Configuration options for the language detector
 * @returns Promise resolving to a Language Detector instance
 * @throws TranslatorError if creation fails
 * @see https://developer.chrome.com/docs/ai/language-detection
 */
export const createLanguageDetector = async (
  options?: AILanguageDetectorCreateOptions
): Promise<AILanguageDetector> => {
  try {
    if (typeof self === 'undefined') {
      throw new TranslatorError(ErrorMessages.LanguageDetector.browserOnly(), 'NOT_SUPPORTED')
    }

    if (!('LanguageDetector' in self) || typeof LanguageDetector === 'undefined') {
      throw new TranslatorError(ErrorMessages.LanguageDetector.notAvailable(), 'NOT_AVAILABLE')
    }

    const availability = await LanguageDetector.availability()

    if (availability === 'unavailable') {
      throw new TranslatorError(ErrorMessages.LanguageDetector.notSupported(), 'NOT_SUPPORTED')
    }

    const detector = await LanguageDetector.create(options)

    return detector
  } catch (error) {
    if (isTranslatorError(error)) {
      reportError({
        error,
        context: { operation: 'createLanguageDetector', options },
        severity: 'error',
        source: 'chrome-ai:translator',
      })
      throw error
    }

    if (isTranslatorAbortError(error)) {
      const abortError = new TranslatorError(
        ErrorMessages.LanguageDetector.aborted(),
        'ABORTED',
        error
      )
      reportError({
        error: abortError,
        context: { operation: 'createLanguageDetector', options },
        severity: 'info',
        source: 'chrome-ai:translator',
      })
      throw abortError
    }

    const wrappedError = new TranslatorError(
      ErrorMessages.LanguageDetector.initFailed('create'),
      'INITIALIZATION_FAILED',
      error
    )
    reportError({
      error: wrappedError,
      context: { operation: 'createLanguageDetector', options },
      severity: 'error',
      source: 'chrome-ai:translator',
    })
    throw wrappedError
  }
}

/**
 * Translate text using a translator instance (non-streaming)
 * @param translator - The translator instance
 * @param input - The text to translate
 * @returns Promise resolving to the translated text
 * @throws TranslatorError if translation fails
 */
export const translateText = async (
  translator: AITranslator,
  input: string
): Promise<string> => {
  try {
    if (!input || input.trim().length === 0) {
      throw new TranslatorError(ErrorMessages.Translator.emptyInput(), 'INVALID_INPUT')
    }

    const result = await translator.translate(input)
    return result
  } catch (error) {
    if (isTranslatorError(error)) {
      reportError({
        error,
        context: { operation: 'translateText', inputLength: input.length },
        severity: error.code === 'ABORTED' ? 'info' : 'error',
        source: 'chrome-ai:translator',
      })
      throw error
    }

    if (isTranslatorAbortError(error)) {
      const abortError = new TranslatorError(
        ErrorMessages.Translator.aborted(),
        'ABORTED',
        error
      )
      reportError({
        error: abortError,
        context: { operation: 'translateText', inputLength: input.length },
        severity: 'info',
        source: 'chrome-ai:translator',
      })
      throw abortError
    }

    const wrappedError = new TranslatorError(
      ErrorMessages.Translator.translationFailed(),
      'TRANSLATION_FAILED',
      error
    )
    reportError({
      error: wrappedError,
      context: { operation: 'translateText', inputLength: input.length },
      severity: 'error',
      source: 'chrome-ai:translator',
    })
    throw wrappedError
  }
}

/**
 * Translate text using streaming output
 * @param translator - The translator instance
 * @param input - The text to translate
 * @returns AsyncIterable that yields chunks of translated text
 */
export const translateTextStreaming = async function* (
  translator: AITranslator,
  input: string
): AsyncIterable<string> {
  try {
    if (!input || input.trim().length === 0) {
      throw new TranslatorError(ErrorMessages.Translator.emptyInput(), 'INVALID_INPUT')
    }

    const stream = translator.translateStreaming(input)

    for await (const chunk of stream) {
      yield chunk
    }
  } catch (error) {
    if (isTranslatorError(error)) {
      reportError({
        error,
        context: { operation: 'translateTextStreaming', inputLength: input.length },
        severity: error.code === 'ABORTED' ? 'info' : 'error',
        source: 'chrome-ai:translator',
      })
      throw error
    }

    if (isTranslatorAbortError(error)) {
      const abortError = new TranslatorError(
        ErrorMessages.Translator.aborted(),
        'ABORTED',
        error
      )
      reportError({
        error: abortError,
        context: { operation: 'translateTextStreaming', inputLength: input.length },
        severity: 'info',
        source: 'chrome-ai:translator',
      })
      throw abortError
    }

    const wrappedError = new TranslatorError(
      ErrorMessages.Translator.translationFailed('streaming'),
      'TRANSLATION_FAILED',
      error
    )
    reportError({
      error: wrappedError,
      context: { operation: 'translateTextStreaming', inputLength: input.length },
      severity: 'error',
      source: 'chrome-ai:translator',
    })
    throw wrappedError
  }
}

/**
 * Detect the language of text
 * @param detector - The language detector instance
 * @param input - The text to analyze
 * @returns Promise resolving to array of detection results with confidence scores
 * @throws TranslatorError if detection fails
 */
export const detectLanguage = async (
  detector: AILanguageDetector,
  input: string
): Promise<AILanguageDetectionResult[]> => {
  try {
    if (!input || input.trim().length === 0) {
      throw new TranslatorError(ErrorMessages.Translator.emptyInput(), 'INVALID_INPUT')
    }

    const results = await detector.detect(input)
    return results
  } catch (error) {
    if (isTranslatorError(error)) {
      reportError({
        error,
        context: { operation: 'detectLanguage', inputLength: input.length },
        severity: error.code === 'ABORTED' ? 'info' : 'error',
        source: 'chrome-ai:translator',
      })
      throw error
    }

    if (isTranslatorAbortError(error)) {
      const abortError = new TranslatorError(
        ErrorMessages.LanguageDetector.aborted(),
        'ABORTED',
        error
      )
      reportError({
        error: abortError,
        context: { operation: 'detectLanguage', inputLength: input.length },
        severity: 'info',
        source: 'chrome-ai:translator',
      })
      throw abortError
    }

    const wrappedError = new TranslatorError(
      ErrorMessages.Translator.detectionFailed(),
      'LANGUAGE_DETECTION_FAILED',
      error
    )
    reportError({
      error: wrappedError,
      context: { operation: 'detectLanguage', inputLength: input.length },
      severity: 'error',
      source: 'chrome-ai:translator',
    })
    throw wrappedError
  }
}

/**
 * Destroy a translator instance and free resources
 * @param translator - The translator instance to destroy
 */
export const destroyTranslator = (translator: AITranslator): void => {
  try {
    translator.destroy()
  } catch (error) {
    reportError({
      error,
      context: { operation: 'destroyTranslator' },
      severity: 'warning',
      source: 'chrome-ai:translator',
    })
  }
}

/**
 * Destroy a language detector instance and free resources
 * @param detector - The language detector instance to destroy
 */
export const destroyLanguageDetector = (detector: AILanguageDetector): void => {
  try {
    detector.destroy()
  } catch (error) {
    reportError({
      error,
      context: { operation: 'destroyLanguageDetector' },
      severity: 'warning',
      source: 'chrome-ai:translator',
    })
  }
}
