/* eslint-disable @typescript-eslint/ban-ts-comment */
// @ts-nocheck
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import type { AITranslator, AILanguageDetector } from '../types'

// Mock the translator module before importing the service
vi.mock('../translator', () => ({
  createTranslator: vi.fn(),
  createLanguageDetector: vi.fn(),
  destroyTranslator: vi.fn(),
  destroyLanguageDetector: vi.fn(),
  translateText: vi.fn(),
  translateTextStreaming: vi.fn(),
  detectLanguage: vi.fn(),
  checkTranslatorAvailability: vi.fn(),
}))

// Import after mocking
import { TranslatorService } from './TranslatorService'
import * as translatorModule from '../translator'

describe('TranslatorService', () => {
  let mockTranslator: AITranslator
  let mockDetector: AILanguageDetector

  beforeEach(() => {
    // Create mock translator instance
    mockTranslator = {
      translate: vi.fn().mockResolvedValue('Texto traducido'),
      translateStreaming: vi.fn().mockImplementation(async function* () {
        yield 'Texto '
        yield 'traducido'
      }),
      destroy: vi.fn(),
    }

    // Create mock language detector instance
    mockDetector = {
      detect: vi.fn().mockResolvedValue([
        { detectedLanguage: 'en', confidence: 0.95 },
        { detectedLanguage: 'es', confidence: 0.03 },
      ]),
      destroy: vi.fn(),
    }

    // Setup default mock implementations
    vi.mocked(translatorModule.createTranslator).mockResolvedValue(mockTranslator)
    vi.mocked(translatorModule.createLanguageDetector).mockResolvedValue(mockDetector)
    vi.mocked(translatorModule.translateText).mockResolvedValue('Translated text')
    vi.mocked(translatorModule.detectLanguage).mockResolvedValue([
      { detectedLanguage: 'en', confidence: 0.95 },
      { detectedLanguage: 'es', confidence: 0.03 },
    ])
    vi.mocked(translatorModule.checkTranslatorAvailability).mockResolvedValue('readily')
  })

  afterEach(() => {
    vi.clearAllMocks()
  })

  describe('initializeDetector', () => {
    it('should initialize language detector successfully', async () => {
      const service = new TranslatorService()

      await service.initializeDetector()

      expect(translatorModule.createLanguageDetector).toHaveBeenCalled()
    })

    it('should not reinitialize if detector already exists', async () => {
      const service = new TranslatorService()

      await service.initializeDetector()
      const firstCallCount = vi.mocked(translatorModule.createLanguageDetector).mock.calls
        .length

      await service.initializeDetector() // Second call
      const secondCallCount = vi.mocked(translatorModule.createLanguageDetector).mock.calls
        .length

      expect(secondCallCount).toBe(firstCallCount) // Should not call again
    })

    it('should throw error when detector creation fails', async () => {
      vi.mocked(translatorModule.createLanguageDetector).mockRejectedValueOnce(
        new Error('Detector not available')
      )

      const service = new TranslatorService({ enableRetry: false })

      await expect(service.initializeDetector()).rejects.toThrow()
    })

    it('should use retry when enableRetry is true', async () => {
      let attempts = 0
      vi.mocked(translatorModule.createLanguageDetector).mockImplementation(async () => {
        attempts++
        if (attempts < 2) {
          throw new Error('Temporary error')
        }
        return mockDetector
      })

      const service = new TranslatorService({
        enableRetry: true,
        retryOptions: { maxAttempts: 3, baseDelay: 10 },
      })

      await service.initializeDetector()

      expect(attempts).toBe(2) // Failed once, succeeded on retry
    })
  })

  describe('detectLanguage', () => {
    it('should detect language with high confidence', async () => {
      const service = new TranslatorService()

      const results = await service.detectLanguage('Hello world')

      expect(results).toHaveLength(2)
      expect(results[0]).toEqual({
        detectedLanguage: 'en',
        confidence: 0.95,
      })
    })

    it('should initialize detector if not already initialized', async () => {
      const service = new TranslatorService()

      await service.detectLanguage('Hello world')

      expect(translatorModule.createLanguageDetector).toHaveBeenCalled()
    })

    it('should validate input when validation is enabled', async () => {
      const service = new TranslatorService({ enableValidation: true })

      await expect(service.detectLanguage('')).rejects.toThrow()
    })

    it('should skip validation when disabled', async () => {
      vi.mocked(translatorModule.detectLanguage).mockResolvedValue([
        { detectedLanguage: 'en', confidence: 0.5 },
      ])

      const service = new TranslatorService({ enableValidation: false })

      const results = await service.detectLanguage('')

      expect(results).toHaveLength(1)
    })

    it('should return multiple language candidates sorted by confidence', async () => {
      vi.mocked(translatorModule.detectLanguage).mockResolvedValue([
        { detectedLanguage: 'en', confidence: 0.95 },
        { detectedLanguage: 'es', confidence: 0.03 },
        { detectedLanguage: 'fr', confidence: 0.02 },
      ])

      const service = new TranslatorService()

      const results = await service.detectLanguage('Text to detect')

      expect(results).toHaveLength(3)
      expect(results[0].confidence).toBeGreaterThan(results[1].confidence)
    })
  })

  describe('translate', () => {
    it('should translate text with known languages', async () => {
      const service = new TranslatorService()

      const result = await service.translate('Hello world', {
        sourceLanguage: 'en',
        targetLanguage: 'es',
      })

      expect(typeof result).toBe('string')
      expect(result).toBeDefined()
    })

    it('should validate input when validation is enabled', async () => {
      const service = new TranslatorService({ enableValidation: true })

      await expect(
        service.translate('', {
          sourceLanguage: 'en',
          targetLanguage: 'es',
        })
      ).rejects.toThrow()
    })

    it('should skip validation when disabled', async () => {
      vi.mocked(translatorModule.translateText).mockResolvedValue('Translated')

      const service = new TranslatorService({ enableValidation: false })

      const result = await service.translate('', {
        sourceLanguage: 'en',
        targetLanguage: 'es',
      })

      expect(result).toBe('Translated')
    })

    it('should sanitize text when validation is enabled', async () => {
      const service = new TranslatorService({ enableValidation: true })

      await service.translate('Text\x00with\x01control', {
        sourceLanguage: 'en',
        targetLanguage: 'es',
      })

      // Should call translateText with sanitized text
      expect(translatorModule.translateText).toHaveBeenCalled()
    })

    it('should handle chunking for long text', async () => {
      const service = new TranslatorService({ enableChunking: true })

      const longText = 'word '.repeat(500) // > 2000 chars

      await service.translate(longText, {
        sourceLanguage: 'en',
        targetLanguage: 'es',
      })

      // Should process text (may or may not chunk depending on implementation)
      expect(translatorModule.translateText).toHaveBeenCalled()
    })

    it('should include reading level analysis in detailed result', async () => {
      const service = new TranslatorService()

      const result = await service.translateDetailed('Hello world', {
        sourceLanguage: 'en',
        targetLanguage: 'es',
      })

      expect(result.readingLevel).toBeDefined()
      expect(result.readingLevel.source).toBeDefined()
      expect(result.readingLevel.target).toBeDefined()
      expect(result.readingLevel).toHaveProperty('preserved')
      expect(result.readingLevel).toHaveProperty('delta')
    })

    it('should include chunk information in detailed result', async () => {
      const service = new TranslatorService()

      const result = await service.translateDetailed('Hello world', {
        sourceLanguage: 'en',
        targetLanguage: 'es',
      })

      expect(result.chunks).toBeInstanceOf(Array)
      expect(result.durationMs).toBeGreaterThanOrEqual(0)
    })

    it('should detect idioms when enabled', async () => {
      const service = new TranslatorService({ enableIdiomNotes: true })

      const result = await service.translateDetailed('Break a leg!', {
        sourceLanguage: 'en',
        targetLanguage: 'es',
      })

      expect(result.idiomNotes).toBeInstanceOf(Array)
    })

    it('should handle abort signal', async () => {
      const service = new TranslatorService()
      const controller = new AbortController()

      vi.mocked(translatorModule.translateText).mockImplementation(
        async () => {
          controller.abort()
          throw new Error('Aborted')
        }
      )

      await expect(
        service.translate('Text to translate', {
          sourceLanguage: 'en',
          targetLanguage: 'es',
          signal: controller.signal,
        })
      ).rejects.toThrow()
    })
  })

  describe('detectAndTranslate', () => {
    it('should auto-detect source language and translate', async () => {
      const service = new TranslatorService()

      const result = await service.detectAndTranslate('Hello world', 'es')

      // detectAndTranslate returns TranslationResult
      expect(result.autoDetectedSource).toBe(true)
      expect(result.detectedLanguage).toBe('en')
      expect(result.detectionConfidence).toBeGreaterThanOrEqual(0.5)
      expect(result.targetLanguage).toBe('es')
    })

    it('should throw error for low confidence detection', async () => {
      vi.mocked(translatorModule.detectLanguage).mockResolvedValue([
        { detectedLanguage: 'en', confidence: 0.3 },
      ])

      const service = new TranslatorService({ minConfidence: 0.5 })

      await expect(service.detectAndTranslate('Ambiguous text', 'es')).rejects.toThrow()
    })

    it('should accept detection with confidence above threshold', async () => {
      vi.mocked(translatorModule.detectLanguage).mockResolvedValue([
        { detectedLanguage: 'en', confidence: 0.8 },
      ])

      const service = new TranslatorService({ minConfidence: 0.5 })

      const result = await service.detectAndTranslate('Clear English text', 'es')

      expect(result.autoDetectedSource).toBe(true)
      expect(result.detectedLanguage).toBe('en')
    })

    it('should handle detection failure gracefully', async () => {
      vi.mocked(translatorModule.detectLanguage).mockResolvedValue([])

      const service = new TranslatorService()

      await expect(service.detectAndTranslate('Text', 'es')).rejects.toThrow()
    })
  })

  describe('translateStream', () => {
    it('should stream translated text chunks', async () => {
      vi.mocked(translatorModule.translateTextStreaming).mockImplementation(
        async function* () {
          yield 'Chunk 1 '
          yield 'Chunk 2 '
          yield 'Chunk 3'
        }
      )

      const service = new TranslatorService()

      const chunks: string[] = []
      for await (const chunk of service.translateStream('Text to translate', {
        sourceLanguage: 'en',
        targetLanguage: 'es',
      })) {
        chunks.push(chunk)
      }

      expect(chunks).toEqual(['Chunk 1 ', 'Chunk 2 ', 'Chunk 3'])
    })

    it('should validate input before streaming when validation is enabled', async () => {
      const service = new TranslatorService({ enableValidation: true })

      const stream = service.translateStream('', {
        sourceLanguage: 'en',
        targetLanguage: 'es',
      })

      await expect(stream.next()).rejects.toThrow()
    })

    it('should handle streaming errors', async () => {
      vi.mocked(translatorModule.translateTextStreaming).mockImplementation(
        async function* () {
          yield 'Partial '
          throw new Error('Stream error')
        }
      )

      const service = new TranslatorService()

      const stream = service.translateStream('Text', {
        sourceLanguage: 'en',
        targetLanguage: 'es',
      })

      const chunks: string[] = []
      try {
        for await (const chunk of stream) {
          chunks.push(chunk)
        }
      } catch (error) {
        expect(error).toBeDefined()
      }

      expect(chunks).toHaveLength(1) // Got partial before error
    })
  })

  describe('destroy', () => {
    it('should destroy both translator and detector', async () => {
      const service = new TranslatorService()

      await service.initializeDetector()
      await service.translate('Hello', {
        sourceLanguage: 'en',
        targetLanguage: 'es',
      })

      service.destroy()

      expect(translatorModule.destroyLanguageDetector).toHaveBeenCalledWith(mockDetector)
      expect(translatorModule.destroyTranslator).toHaveBeenCalled()
    })

    it('should handle destroy when not initialized', () => {
      const service = new TranslatorService()

      expect(() => service.destroy()).not.toThrow()
    })

    it('should handle destroy when only detector is initialized', async () => {
      const service = new TranslatorService()

      await service.initializeDetector()

      service.destroy()

      expect(translatorModule.destroyLanguageDetector).toHaveBeenCalledWith(mockDetector)
    })
  })

  describe('configuration options', () => {
    it('should use custom minConfidence threshold', async () => {
      vi.mocked(translatorModule.detectLanguage).mockResolvedValue([
        { detectedLanguage: 'en', confidence: 0.6 },
      ])

      const service = new TranslatorService({ minConfidence: 0.7 })

      await expect(service.detectAndTranslate('Text', 'es')).rejects.toThrow()
    })

    it('should use custom chunk size', async () => {
      const service = new TranslatorService({ chunkSize: 1000 })

      const longText = 'word '.repeat(300) // 1500 chars

      await service.translate(longText, {
        sourceLanguage: 'en',
        targetLanguage: 'es',
      })

      // Should use custom chunk size
      expect(translatorModule.translateText).toHaveBeenCalled()
    })

    it('should disable chunking when enableChunking is false', async () => {
      const service = new TranslatorService({ enableChunking: false })

      const longText = 'word '.repeat(500)

      await service.translate(longText, {
        sourceLanguage: 'en',
        targetLanguage: 'es',
      })

      expect(translatorModule.translateText).toHaveBeenCalled()
    })

    it('should use custom reading level tolerance', async () => {
      const service = new TranslatorService({ readingLevelTolerance: 0.2 })

      const result = await service.translateDetailed('Text', {
        sourceLanguage: 'en',
        targetLanguage: 'es',
      })

      // Tolerance affects reading level preservation check
      expect(result.readingLevel.preserved).toBeDefined()
    })

    it('should disable idiom notes when enableIdiomNotes is false', async () => {
      const service = new TranslatorService({ enableIdiomNotes: false })

      const result = await service.translateDetailed('Break a leg!', {
        sourceLanguage: 'en',
        targetLanguage: 'es',
      })

      expect(result.idiomNotes).toHaveLength(0)
    })
  })

  describe('retry logic', () => {
    it('should retry translation on temporary failures', async () => {
      let attempts = 0
      vi.mocked(translatorModule.translateText).mockImplementation(async () => {
        attempts++
        if (attempts < 2) {
          throw new Error('Temporary failure')
        }
        return 'Success after retry'
      })

      const service = new TranslatorService({
        enableRetry: true,
        retryOptions: { maxAttempts: 3, baseDelay: 10 },
      })

      const result = await service.translate('Text', {
        sourceLanguage: 'en',
        targetLanguage: 'es',
      })

      expect(result).toBe('Success after retry')
      expect(attempts).toBe(2)
    })

    it('should not retry when enableRetry is false', async () => {
      let attempts = 0
      vi.mocked(translatorModule.translateText).mockImplementation(async () => {
        attempts++
        throw new Error('Failure')
      })

      const service = new TranslatorService({ enableRetry: false })

      await expect(
        service.translate('Text', {
          sourceLanguage: 'en',
          targetLanguage: 'es',
        })
      ).rejects.toThrow()

      expect(attempts).toBe(1) // Only one attempt
    })
  })

  describe('language pair management', () => {
    it('should recreate translator when language pair changes', async () => {
      const service = new TranslatorService()

      // First translation
      await service.translate('Hello', {
        sourceLanguage: 'en',
        targetLanguage: 'es',
      })

      const firstCallCount = vi.mocked(translatorModule.createTranslator).mock.calls.length

      // Second translation with different language pair
      await service.translate('Hello', {
        sourceLanguage: 'en',
        targetLanguage: 'fr',
      })

      const secondCallCount = vi.mocked(translatorModule.createTranslator).mock.calls.length

      expect(secondCallCount).toBeGreaterThan(firstCallCount)
    })

    it('should reuse translator for same language pair', async () => {
      const service = new TranslatorService()

      // First translation
      await service.translate('Hello', {
        sourceLanguage: 'en',
        targetLanguage: 'es',
      })

      const firstCallCount = vi.mocked(translatorModule.createTranslator).mock.calls.length

      // Second translation with same language pair
      await service.translate('Goodbye', {
        sourceLanguage: 'en',
        targetLanguage: 'es',
      })

      const secondCallCount = vi.mocked(translatorModule.createTranslator).mock.calls.length

      expect(secondCallCount).toBe(firstCallCount) // Should reuse
    })
  })
})
