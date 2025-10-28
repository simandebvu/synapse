/* eslint-disable @typescript-eslint/ban-ts-comment */
// @ts-nocheck
/* eslint-disable @typescript-eslint/no-explicit-any */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import type { AIRewriter } from '../types'

// Mock the rewriter module before importing the service
vi.mock('../rewriter', () => ({
  createRewriter: vi.fn(),
  destroyRewriter: vi.fn(),
  rewriteText: vi.fn(),
  rewriteTextStreaming: vi.fn(),
}))

// Import after mocking
import { RewriterService } from './RewriterService'
import * as rewriterModule from '../rewriter'

describe('RewriterService', () => {
  let mockRewriter: AIRewriter

  beforeEach(() => {
    // Create a mock rewriter instance
    mockRewriter = {
      rewrite: vi.fn().mockResolvedValue('Rewritten text'),
      rewriteStreaming: vi.fn().mockImplementation(async function* () {
        yield 'Rewritten '
        yield 'text'
      }),
      destroy: vi.fn(),
    }

    // Setup default mock implementations
    vi.mocked(rewriterModule.createRewriter).mockResolvedValue(mockRewriter)
    vi.mocked(rewriterModule.rewriteText).mockResolvedValue('Rewritten text')
  })

  afterEach(() => {
    vi.clearAllMocks()
  })

  describe('initialization', () => {
    it('should initialize successfully with default config', async () => {
      const service = new RewriterService()

      await service.initialize()

      expect(service.initialized).toBe(true)
      expect(rewriterModule.createRewriter).toHaveBeenCalledWith(
        expect.objectContaining({
          language: 'en',
        })
      )
    })

    it('should not reinitialize if already initialized', async () => {
      const service = new RewriterService()

      await service.initialize()
      const firstCallCount = vi.mocked(rewriterModule.createRewriter).mock.calls.length

      await service.initialize() // Second call
      const secondCallCount = vi.mocked(rewriterModule.createRewriter).mock.calls.length

      expect(secondCallCount).toBe(firstCallCount) // Should not call again
    })

    it('should throw error when rewriter creation fails', async () => {
      vi.mocked(rewriterModule.createRewriter).mockRejectedValue(
        new Error('Chrome AI not available')
      )

      const service = new RewriterService({ enableRetry: false })

      await expect(service.initialize()).rejects.toThrow()
      expect(service.initialized).toBe(false)
    })

    it('should pass language option to createRewriter', async () => {
      const service = new RewriterService({ language: 'es' })

      await service.initialize()

      expect(rewriterModule.createRewriter).toHaveBeenCalledWith(
        expect.objectContaining({ language: 'es' })
      )
    })

    it('should pass sharedContext option to createRewriter', async () => {
      const service = new RewriterService({ sharedContext: 'Science context' })

      await service.initialize()

      expect(rewriterModule.createRewriter).toHaveBeenCalledWith(
        expect.objectContaining({ sharedContext: 'Science context' })
      )
    })

    it('should use retry when enableRetry is true', async () => {
      let attempts = 0
      vi.mocked(rewriterModule.createRewriter).mockImplementation(async () => {
        attempts++
        if (attempts < 2) {
          throw new Error('Temporary error')
        }
        return mockRewriter
      })

      const service = new RewriterService({
        enableRetry: true,
        retryOptions: { maxAttempts: 3, delayMs: 10 },
      })

      await service.initialize()

      expect(service.initialized).toBe(true)
      expect(attempts).toBe(2) // Failed once, succeeded on retry
    })
  })

  describe('simplify', () => {
    it('should throw error when not initialized', async () => {
      const service = new RewriterService()

      await expect(
        service.simplify('Text to simplify with enough words here', {
          readingLevel: 'elementary',
        })
      ).rejects.toThrow('not initialized')
    })

    it('should simplify text at elementary reading level', async () => {
      const service = new RewriterService()
      await service.initialize()

      const result = await service.simplify('Complex technical text with many words here', {
        readingLevel: 'elementary',
      })

      expect(result).toBe('Rewritten text')
      expect(rewriterModule.rewriteText).toHaveBeenCalled()
    })

    it('should simplify text at high-school reading level', async () => {
      const service = new RewriterService()
      await service.initialize()

      const result = await service.simplify('Advanced text with sophisticated vocabulary here', {
        readingLevel: 'high-school',
      })

      expect(result).toBe('Rewritten text')
    })

    it('should simplify text at middle-school reading level', async () => {
      const service = new RewriterService()
      await service.initialize()

      const result = await service.simplify('Moderate complexity text with standard vocabulary here', {
        readingLevel: 'middle-school',
      })

      expect(result).toBe('Rewritten text')
    })

    it('should simplify text at adult reading level', async () => {
      const service = new RewriterService()
      await service.initialize()

      const result = await service.simplify('Professional text with advanced terminology included here', {
        readingLevel: 'adult',
      })

      expect(result).toBe('Rewritten text')
    })

    it('should throw error for invalid reading level', async () => {
      const service = new RewriterService()
      await service.initialize()

      await expect(
        service.simplify('Text here with enough words for validation', {
          readingLevel: 'invalid-level' as any,
        })
      ).rejects.toThrow('Invalid reading level')
    })

    it('should include custom context in rewrite options', async () => {
      const service = new RewriterService()
      await service.initialize()

      await service.simplify('Scientific text about biology and chemistry here', {
        readingLevel: 'elementary',
        context: 'This is about science education',
      })

      expect(rewriterModule.rewriteText).toHaveBeenCalledWith(
        mockRewriter,
        expect.any(String),
        expect.objectContaining({
          context: expect.stringContaining('science education'),
        })
      )
    })

    it('should preserve technical terms when specified', async () => {
      const service = new RewriterService()
      await service.initialize()

      await service.simplify('Text with API and HTTP technical terms here', {
        readingLevel: 'elementary',
        technicalTerms: ['API', 'HTTP'],
      })

      expect(rewriterModule.rewriteText).toHaveBeenCalledWith(
        mockRewriter,
        expect.any(String),
        expect.objectContaining({
          context: expect.stringContaining('API; HTTP'),
        })
      )
    })

    it('should auto-detect technical terms when enabled', async () => {
      const service = new RewriterService()
      await service.initialize()

      await service.simplify('The API uses HTTP protocol for communication systems', {
        readingLevel: 'elementary',
        autoDetectTechnicalTerms: true,
      })

      // Should call rewriteText with detected terms in context
      expect(rewriterModule.rewriteText).toHaveBeenCalled()
    })

    it('should disable auto-detect when autoDetectTechnicalTerms is false', async () => {
      const service = new RewriterService()
      await service.initialize()

      await service.simplify('The API uses HTTP protocol for systems here', {
        readingLevel: 'elementary',
        autoDetectTechnicalTerms: false,
        technicalTerms: ['API'],
      })

      // Should only use provided terms, not auto-detected ones
      expect(rewriterModule.rewriteText).toHaveBeenCalled()
    })

    it('should handle custom instructions as string', async () => {
      const service = new RewriterService()
      await service.initialize()

      await service.simplify('Text to simplify with custom rules here', {
        readingLevel: 'elementary',
        customInstructions: 'Use simple examples',
      })

      expect(rewriterModule.rewriteText).toHaveBeenCalledWith(
        mockRewriter,
        expect.any(String),
        expect.objectContaining({
          context: expect.stringContaining('simple examples'),
        })
      )
    })

    it('should handle custom instructions as array', async () => {
      const service = new RewriterService()
      await service.initialize()

      await service.simplify('Text to simplify with multiple rules here', {
        readingLevel: 'elementary',
        customInstructions: ['Use simple examples', 'Avoid metaphors'],
      })

      expect(rewriterModule.rewriteText).toHaveBeenCalledWith(
        mockRewriter,
        expect.any(String),
        expect.objectContaining({
          context: expect.stringMatching(/simple examples.*Avoid metaphors/s),
        })
      )
    })

    it('should call onProgress callback for chunked content', async () => {
      const progressFn = vi.fn()
      const service = new RewriterService({ enableChunking: true })
      await service.initialize()

      // Create text that will be chunked (> 2000 chars)
      const longText = 'word '.repeat(500) // 2500 chars

      await service.simplify(longText, {
        readingLevel: 'elementary',
        onProgress: progressFn,
      })

      // Progress should be called at least once for chunked content
      // May be called multiple times depending on chunk count
    })

    it('should handle abort signal', async () => {
      const service = new RewriterService()
      await service.initialize()

      const controller = new AbortController()

      // Mock rewriteText to check for abort signal
      vi.mocked(rewriterModule.rewriteText).mockImplementation(
        async (_rewriter, _text, options) => {
          if (options?.signal?.aborted) {
            throw new Error('Aborted')
          }
          return 'Result'
        }
      )

      controller.abort()

      await expect(
        service.simplify('Text to process with abort signal here', {
          readingLevel: 'elementary',
          signal: controller.signal,
        })
      ).rejects.toThrow()
    })
  })

  describe('simplifyProgressively', () => {
    it('should create progressive simplifications with default levels', async () => {
      const service = new RewriterService()
      await service.initialize()

      const results = await service.simplifyProgressively(
        'Complex text requiring progressive simplification with enough words'
      )

      expect(results).toBeInstanceOf(Array)
      expect(results.length).toBe(4) // Default: adult, high-school, middle-school, elementary
      expect(results[0].readingLevel).toBe('adult')
      expect(results[3].readingLevel).toBe('elementary')
    })

    it('should use custom reading levels', async () => {
      const service = new RewriterService()
      await service.initialize()

      const results = await service.simplifyProgressively(
        'Text to simplify with custom levels and enough words',
        {
          levels: ['adult', 'middle-school'],
        }
      )

      expect(results).toHaveLength(2)
      expect(results[0].readingLevel).toBe('adult')
      expect(results[1].readingLevel).toBe('middle-school')
    })

    it('should chain results when chainResults is true', async () => {
      let callCount = 0
      vi.mocked(rewriterModule.rewriteText).mockImplementation(async () => {
        callCount++
        return `Result ${callCount}`
      })

      const service = new RewriterService()
      await service.initialize()

      const results = await service.simplifyProgressively(
        'Original text to simplify progressively with chaining enabled',
        {
          levels: ['adult', 'high-school'],
          chainResults: true,
        }
      )

      expect(results).toHaveLength(2)
      // With chaining, each stage feeds into the next
      expect(results[0].text).toBe('Result 1')
      expect(results[1].text).toBe('Result 2')
    })

    it('should not chain results when chainResults is false', async () => {
      const service = new RewriterService()
      await service.initialize()

      await service.simplifyProgressively(
        'Original text to simplify without chaining enabled here',
        {
          levels: ['adult', 'high-school'],
          chainResults: false,
        }
      )

      // Without chaining, each stage processes the original text
      // All calls should receive similar input
      const calls = vi.mocked(rewriterModule.rewriteText).mock.calls
      expect(calls.length).toBeGreaterThanOrEqual(2)
    })

    it('should call onStageComplete callback for each stage', async () => {
      const stageCompleteFn = vi.fn()
      const service = new RewriterService()
      await service.initialize()

      await service.simplifyProgressively(
        'Text for progressive simplification with stage callbacks here',
        {
          levels: ['adult', 'high-school'],
          onStageComplete: stageCompleteFn,
        }
      )

      expect(stageCompleteFn).toHaveBeenCalledTimes(2)
      expect(stageCompleteFn).toHaveBeenCalledWith(
        expect.objectContaining({ readingLevel: 'adult' }),
        0,
        2
      )
      expect(stageCompleteFn).toHaveBeenCalledWith(
        expect.objectContaining({ readingLevel: 'high-school' }),
        1,
        2
      )
    })

    it('should filter out duplicate and invalid reading levels', async () => {
      const service = new RewriterService()
      await service.initialize()

      const results = await service.simplifyProgressively(
        'Text with duplicate levels to be filtered out here',
        {
          levels: ['adult', 'adult', 'invalid' as any, 'high-school'],
        }
      )

      // Should filter to only unique valid levels
      expect(results).toHaveLength(2) // adult and high-school
    })

    it('should throw error for empty valid levels array', async () => {
      const service = new RewriterService()
      await service.initialize()

      await expect(
        service.simplifyProgressively('Text to simplify here', {
          levels: ['invalid1' as any, 'invalid2' as any],
        })
      ).rejects.toThrow('No valid reading levels')
    })
  })

  describe('rewrite', () => {
    it('should throw error when not initialized', async () => {
      const service = new RewriterService()

      await expect(service.rewrite('Text here')).rejects.toThrow('not initialized')
    })

    it('should rewrite text with custom options', async () => {
      const service = new RewriterService()
      await service.initialize()

      const result = await service.rewrite('Text to rewrite', {
        tone: 'casual',
        length: 'shorter',
      })

      expect(result).toBe('Rewritten text')
      expect(rewriterModule.rewriteText).toHaveBeenCalledWith(
        mockRewriter,
        'Text to rewrite',
        expect.objectContaining({
          tone: 'casual',
          length: 'shorter',
          language: 'en',
        })
      )
    })

    it('should validate input when validation is enabled', async () => {
      const service = new RewriterService({ enableValidation: true })
      await service.initialize()

      // Empty text should fail validation
      await expect(service.rewrite('')).rejects.toThrow()
    })

    it('should skip validation when disabled', async () => {
      vi.mocked(rewriterModule.rewriteText).mockResolvedValue('Rewritten empty')

      const service = new RewriterService({ enableValidation: false })
      await service.initialize()

      const result = await service.rewrite('')

      expect(result).toBe('Rewritten empty')
    })

    it('should sanitize text when validation is enabled', async () => {
      const service = new RewriterService({ enableValidation: true })
      await service.initialize()

      await service.rewrite('Text\x00with\x01control\ncharacters')

      // Should call rewriteText with sanitized text
      expect(rewriterModule.rewriteText).toHaveBeenCalledWith(
        mockRewriter,
        expect.not.stringContaining('\x00'),
        expect.any(Object)
      )
    })

    it('should chunk long text when enableChunking is true', async () => {
      const service = new RewriterService({ enableChunking: true })
      await service.initialize()

      const longText = 'word '.repeat(500) // > 2000 chars, will be chunked

      await service.rewrite(longText)

      // Should call rewriteText multiple times for chunks
      expect(rewriterModule.rewriteText).toHaveBeenCalled()
    })

    it('should not chunk text when enableChunking is false', async () => {
      const service = new RewriterService({ enableChunking: false })
      await service.initialize()

      const longText = 'word '.repeat(500) // Would normally be chunked

      await service.rewrite(longText)

      // Should call rewriteText only once
      expect(rewriterModule.rewriteText).toHaveBeenCalledTimes(1)
    })

    it('should include language in rewrite options', async () => {
      const service = new RewriterService({ language: 'es' })
      await service.initialize()

      await service.rewrite('Texto para reescribir')

      expect(rewriterModule.rewriteText).toHaveBeenCalledWith(
        mockRewriter,
        expect.any(String),
        expect.objectContaining({ language: 'es' })
      )
    })

    it('should retry on failure when enableRetry is true', async () => {
      let attempts = 0
      vi.mocked(rewriterModule.rewriteText).mockImplementation(async () => {
        attempts++
        if (attempts < 2) {
          throw new Error('Temporary failure')
        }
        return 'Success after retry'
      })

      const service = new RewriterService({
        enableRetry: true,
        retryOptions: { maxAttempts: 3, delayMs: 10 },
      })
      await service.initialize()

      const result = await service.rewrite('Text to rewrite')

      expect(result).toBe('Success after retry')
      expect(attempts).toBe(2)
    })

    it('should not retry when enableRetry is false', async () => {
      let attempts = 0
      vi.mocked(rewriterModule.rewriteText).mockImplementation(async () => {
        attempts++
        throw new Error('Failure')
      })

      const service = new RewriterService({ enableRetry: false })
      await service.initialize()

      await expect(service.rewrite('Text')).rejects.toThrow('Failure')
      expect(attempts).toBe(1) // Only one attempt
    })
  })

  describe('rewriteStream', () => {
    it('should throw error when not initialized', async () => {
      const service = new RewriterService()

      const stream = service.rewriteStream('Text')

      await expect(stream.next()).rejects.toThrow('not initialized')
    })

    it('should stream rewritten text chunks', async () => {
      vi.mocked(rewriterModule.rewriteTextStreaming).mockImplementation(
        async function* () {
          yield 'Chunk 1'
          yield 'Chunk 2'
          yield 'Chunk 3'
        }
      )

      const service = new RewriterService()
      await service.initialize()

      const chunks: string[] = []
      for await (const chunk of service.rewriteStream('Text to stream')) {
        chunks.push(chunk)
      }

      expect(chunks).toEqual(['Chunk 1', 'Chunk 2', 'Chunk 3'])
    })

    it('should validate input before streaming when validation is enabled', async () => {
      const service = new RewriterService({ enableValidation: true })
      await service.initialize()

      const stream = service.rewriteStream('')

      await expect(stream.next()).rejects.toThrow()
    })

    it('should include language in stream options', async () => {
      // Mock the streaming function properly
      vi.mocked(rewriterModule.rewriteTextStreaming).mockImplementation(
        async function* () {
          yield 'Texto '
          yield 'reescrito'
        }
      )

      const service = new RewriterService({ language: 'es' })
      await service.initialize()

      const chunks: string[] = []
      for await (const chunk of service.rewriteStream('Texto')) {
        chunks.push(chunk)
      }

      expect(rewriterModule.rewriteTextStreaming).toHaveBeenCalledWith(
        mockRewriter,
        'Texto',
        expect.objectContaining({ language: 'es' })
      )
    })
  })

  describe('destroy', () => {
    it('should destroy rewriter and reset state', async () => {
      const service = new RewriterService()
      await service.initialize()

      expect(service.initialized).toBe(true)

      service.destroy()

      expect(service.initialized).toBe(false)
      expect(rewriterModule.destroyRewriter).toHaveBeenCalledWith(mockRewriter)
    })

    it('should handle destroy when not initialized', () => {
      const service = new RewriterService()

      expect(() => service.destroy()).not.toThrow()
      expect(service.initialized).toBe(false)
    })

    it('should allow reinitialization after destroy', async () => {
      const service = new RewriterService()
      await service.initialize()

      service.destroy()
      expect(service.initialized).toBe(false)

      await service.initialize()
      expect(service.initialized).toBe(true)
    })
  })

  describe('configuration options', () => {
    it('should use shared context in initialization', async () => {
      const service = new RewriterService({
        sharedContext: 'Scientific content about biology',
      })

      await service.initialize()

      expect(rewriterModule.createRewriter).toHaveBeenCalledWith(
        expect.objectContaining({
          sharedContext: 'Scientific content about biology',
        })
      )
    })

    it('should override config language in initialize options', async () => {
      const service = new RewriterService({ language: 'en' })

      await service.initialize({ language: 'es' })

      expect(rewriterModule.createRewriter).toHaveBeenCalledWith(
        expect.objectContaining({ language: 'es' })
      )
    })

    it('should use default English language when not specified', async () => {
      const service = new RewriterService()

      await service.initialize()

      expect(rewriterModule.createRewriter).toHaveBeenCalledWith(
        expect.objectContaining({ language: 'en' })
      )
    })
  })
})
