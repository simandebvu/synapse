/* eslint-disable @typescript-eslint/ban-ts-comment */
// @ts-nocheck
/* eslint-disable @typescript-eslint/no-explicit-any */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'

// Create mock service objects that will be returned by constructors
const mockPromptService = {
  initialize: vi.fn().mockResolvedValue(undefined),
  prompt: vi.fn().mockResolvedValue('AI response'),
  destroy: vi.fn(),
}

const mockRewriterService = {
  initialize: vi.fn().mockResolvedValue(undefined),
  rewrite: vi.fn().mockResolvedValue('Rewritten text'),
  destroy: vi.fn(),
}

// Mock the services before importing - use constructor functions that return mock instances
vi.mock('./PromptService', () => ({
  PromptService: vi.fn(function (this: any) {
    return Object.assign(this, mockPromptService)
  }),
}))

vi.mock('./RewriterService', () => ({
  RewriterService: vi.fn(function (this: any) {
    return Object.assign(this, mockRewriterService)
  }),
}))

// Import after mocking
import { WritingToolsService } from './WritingToolsService'

describe('WritingToolsService', () => {
  beforeEach(() => {
    // Reset all mock function calls and implementations
    vi.clearAllMocks()

    // Reset mock return values
    mockPromptService.initialize.mockResolvedValue(undefined)
    mockPromptService.prompt.mockResolvedValue('AI response')
    mockRewriterService.initialize.mockResolvedValue(undefined)
    mockRewriterService.rewrite.mockResolvedValue('Rewritten text')
  })

  afterEach(() => {
    vi.clearAllMocks()
  })

  describe('initialize', () => {
    it('should initialize successfully with default config', async () => {
      const service = new WritingToolsService()

      await service.initialize()

      expect(mockPromptService.initialize).toHaveBeenCalled()
      expect(mockRewriterService.initialize).toHaveBeenCalled()
      expect(service.initialized).toBe(true)
    })

    it('should initialize both prompt and rewriter services with config', async () => {
      const config = {
        enableValidation: false,
        enableRetry: false,
        language: 'es' as const,
      }
      const service = new WritingToolsService(config)

      await service.initialize()

      expect(service.initialized).toBe(true)
      expect(mockPromptService.initialize).toHaveBeenCalled()
      expect(mockRewriterService.initialize).toHaveBeenCalled()
    })

    it('should not reinitialize if already initialized', async () => {
      const service = new WritingToolsService()

      await service.initialize()
      const firstCallCount = mockPromptService.initialize.mock.calls.length

      await service.initialize() // Second call
      const secondCallCount = mockPromptService.initialize.mock.calls.length

      expect(secondCallCount).toBe(firstCallCount) // Should not call again
    })

    it('should prevent race conditions during concurrent initialization', async () => {
      const service = new WritingToolsService()

      // Start multiple concurrent initializations
      const promises = [service.initialize(), service.initialize(), service.initialize()]

      await Promise.all(promises)

      // Should only initialize once
      expect(mockPromptService.initialize).toHaveBeenCalledTimes(1)
      expect(mockRewriterService.initialize).toHaveBeenCalledTimes(1)
    })

    it('should handle initialization failure', async () => {
      mockPromptService.initialize.mockRejectedValueOnce(new Error('Init failed'))

      const service = new WritingToolsService()

      await expect(service.initialize()).rejects.toThrow()
      expect(service.initialized).toBe(false)
    })

    it('should pass monitor callback to services', async () => {
      const monitor = vi.fn()
      const service = new WritingToolsService({ monitor })

      await service.initialize()

      expect(service.initialized).toBe(true)
    })
  })

  describe('proofread', () => {
    it('should throw error when not initialized', async () => {
      const service = new WritingToolsService()

      await expect(service.proofread('Test text')).rejects.toThrow(
        'WritingToolsService not initialized'
      )
    })

    it('should proofread text successfully', async () => {
      const jsonResponse = {
        corrected: 'There are many errors here.',
        changes: [
          {
            type: 'spelling',
            original: 'Their',
            suggestion: 'There',
            position: { start: 0, end: 5 },
            explanation: 'Incorrect usage of "their" vs "there"',
          },
          {
            type: 'spelling',
            original: 'erors',
            suggestion: 'errors',
            position: { start: 15, end: 20 },
            explanation: 'Spelling error',
          },
        ],
      }

      mockPromptService.prompt.mockResolvedValue(JSON.stringify(jsonResponse))

      const service = new WritingToolsService()
      await service.initialize()

      const result = await service.proofread('Their are many erors here.')

      expect(result.original).toBe('Their are many erors here.')
      expect(result.corrected).toBe('There are many errors here.')
      expect(result.changes).toHaveLength(2)
      expect(result.statistics.errorsFound).toBe(2)
    })

    it('should parse JSON from markdown code blocks', async () => {
      const jsonResponse = {
        corrected: 'Corrected text',
        changes: [],
      }
      const markdownResponse = `Here is the result:\n\`\`\`json\n${JSON.stringify(jsonResponse)}\n\`\`\``

      mockPromptService.prompt.mockResolvedValue(markdownResponse)

      const service = new WritingToolsService()
      await service.initialize()

      const result = await service.proofread('Test text')

      expect(result.corrected).toBe('Corrected text')
    })

    it('should validate input when validation is enabled', async () => {
      const service = new WritingToolsService({ enableValidation: true })
      await service.initialize()

      await expect(service.proofread('')).rejects.toThrow()
    })

    it('should handle text length limits', async () => {
      const service = new WritingToolsService()
      await service.initialize()

      const longText = 'a'.repeat(50001) // Exceeds limit

      await expect(service.proofread(longText)).rejects.toThrow('exceeds maximum length')
    })

    it('should call progress callback', async () => {
      mockPromptService.prompt.mockResolvedValue(
        JSON.stringify({ corrected: 'text', changes: [] })
      )

      const service = new WritingToolsService()
      await service.initialize()

      const progressCallback = vi.fn()
      await service.proofread('Test', { onProgress: progressCallback })

      expect(progressCallback).toHaveBeenCalled()
      expect(progressCallback.mock.calls[0][0]).toBeGreaterThanOrEqual(0)
      expect(progressCallback.mock.calls[progressCallback.mock.calls.length - 1][0]).toBe(1.0)
    })

    it('should handle JSON parsing errors', async () => {
      mockPromptService.prompt.mockResolvedValue('Invalid JSON response')

      const service = new WritingToolsService()
      await service.initialize()

      await expect(service.proofread('Test')).rejects.toThrow('Failed to parse')
    })
  })

  describe('adjustTone', () => {
    it('should throw error when not initialized', async () => {
      const service = new WritingToolsService()

      await expect(service.adjustTone('Test', 'professional')).rejects.toThrow(
        'WritingToolsService not initialized'
      )
    })

    it('should adjust to professional tone', async () => {
      mockRewriterService.rewrite.mockResolvedValue(
        'Please send me the report at your earliest convenience.'
      )

      const service = new WritingToolsService()
      await service.initialize()

      const result = await service.adjustTone('Send me that report now!', 'professional')

      expect(result.tone).toBe('professional')
      expect(result.adjusted).toBe('Please send me the report at your earliest convenience.')
      expect(mockRewriterService.rewrite).toHaveBeenCalledWith(
        'Send me that report now!',
        expect.objectContaining({
          tone: 'more-formal',
        }),
        expect.any(Function)
      )
    })

    it('should adjust to casual tone', async () => {
      mockRewriterService.rewrite.mockResolvedValue('Hey, can you send me that report?')

      const service = new WritingToolsService()
      await service.initialize()

      const result = await service.adjustTone(
        'I would appreciate if you could provide the report.',
        'casual'
      )

      expect(result.tone).toBe('casual')
      expect(mockRewriterService.rewrite).toHaveBeenCalledWith(
        'I would appreciate if you could provide the report.',
        expect.objectContaining({
          tone: 'more-casual',
        }),
        expect.any(Function)
      )
    })

    it('should adjust to friendly tone', async () => {
      mockRewriterService.rewrite.mockResolvedValue('Thanks so much for your help!')

      const service = new WritingToolsService()
      await service.initialize()

      const result = await service.adjustTone('Thank you for assistance.', 'friendly')

      expect(result.tone).toBe('friendly')
      expect(mockRewriterService.rewrite).toHaveBeenCalledWith(
        'Thank you for assistance.',
        expect.objectContaining({
          tone: 'as-is',
          context: expect.stringContaining('warm, friendly'),
        }),
        expect.any(Function)
      )
    })

    it('should adjust to confident tone', async () => {
      mockRewriterService.rewrite.mockResolvedValue('I will deliver the project on time.')

      const service = new WritingToolsService()
      await service.initialize()

      const result = await service.adjustTone('I think I can finish the project.', 'confident')

      expect(result.tone).toBe('confident')
      expect(mockRewriterService.rewrite).toHaveBeenCalledWith(
        'I think I can finish the project.',
        expect.objectContaining({
          tone: 'more-formal',
          context: expect.stringContaining('assertive, confident'),
        }),
        expect.any(Function)
      )
    })

    it('should calculate text differences', async () => {
      mockRewriterService.rewrite.mockResolvedValue('The quick brown fox jumps')

      const service = new WritingToolsService()
      await service.initialize()

      const result = await service.adjustTone('The slow brown fox walks', 'confident')

      expect(result.differences).toBeDefined()
      expect(Array.isArray(result.differences)).toBe(true)
    })

    it('should call progress callback', async () => {
      mockRewriterService.rewrite.mockImplementation(
        async (_text: string, _options: any, progressCallback: any) => {
          if (progressCallback) {
            progressCallback(1, 2)
            progressCallback(2, 2)
          }
          return 'Adjusted text'
        }
      )

      const service = new WritingToolsService()
      await service.initialize()

      const progressCallback = vi.fn()
      await service.adjustTone('Test', 'professional', { onProgress: progressCallback })

      expect(progressCallback).toHaveBeenCalled()
    })
  })

  describe('summarize', () => {
    it('should throw error when not initialized', async () => {
      const service = new WritingToolsService()

      await expect(service.summarize('Long text')).rejects.toThrow(
        'WritingToolsService not initialized'
      )
    })

    it('should summarize text successfully', async () => {
      const longText = 'This is a very long article about many things. '.repeat(20)
      mockRewriterService.rewrite.mockResolvedValue('Brief summary of the article.')

      const service = new WritingToolsService()
      await service.initialize()

      const summary = await service.summarize(longText)

      expect(summary).toBe('Brief summary of the article.')
      expect(mockRewriterService.rewrite).toHaveBeenCalledWith(
        longText.trim(),
        expect.objectContaining({
          length: 'shorter',
        }),
        expect.any(Function)
      )
    })

    it('should validate input when validation is enabled', async () => {
      const service = new WritingToolsService({ enableValidation: true })
      await service.initialize()

      await expect(service.summarize('')).rejects.toThrow()
    })

    it('should call progress callback', async () => {
      mockRewriterService.rewrite.mockImplementation(
        async (_text: string, _options: any, progressCallback: any) => {
          if (progressCallback) {
            progressCallback(1, 1)
          }
          return 'Summary'
        }
      )

      const service = new WritingToolsService()
      await service.initialize()

      const progressCallback = vi.fn()
      await service.summarize('Long text', { onProgress: progressCallback })

      expect(progressCallback).toHaveBeenCalled()
    })
  })

  describe('expand', () => {
    it('should throw error when not initialized', async () => {
      const service = new WritingToolsService()

      await expect(service.expand('Short text')).rejects.toThrow(
        'WritingToolsService not initialized'
      )
    })

    it('should expand text successfully', async () => {
      const shortText = 'AI is powerful.'
      const expandedText =
        'Artificial Intelligence is an incredibly powerful technology that has transformed many industries. It enables computers to learn from data and make intelligent decisions.'

      mockPromptService.prompt.mockResolvedValue(expandedText)

      const service = new WritingToolsService()
      await service.initialize()

      const result = await service.expand(shortText)

      expect(result.original).toBe(shortText)
      expect(result.expanded).toBe(expandedText)
    })

    it('should calculate expansion ratio', async () => {
      const shortText = 'AI is powerful.' // 3 words
      const expandedText = 'AI is very powerful and useful for many applications.' // 9 words

      mockPromptService.prompt.mockResolvedValue(expandedText)

      const service = new WritingToolsService()
      await service.initialize()

      const result = await service.expand(shortText)

      expect(result.expansionRatio).toBeGreaterThan(1)
      expect(result.expansionRatio).toBeCloseTo(9 / 3, 1)
    })

    it('should identify added content', async () => {
      const shortText = 'AI is powerful.'
      const expandedText = 'AI is powerful. It transforms industries. Machine learning enables predictions.'

      mockPromptService.prompt.mockResolvedValue(expandedText)

      const service = new WritingToolsService()
      await service.initialize()

      const result = await service.expand(shortText)

      expect(result.addedContent).toBeDefined()
      expect(Array.isArray(result.addedContent)).toBe(true)
    })

    it('should call progress callback', async () => {
      mockPromptService.prompt.mockResolvedValue('Expanded text')

      const service = new WritingToolsService()
      await service.initialize()

      const progressCallback = vi.fn()
      await service.expand('Short text', { onProgress: progressCallback })

      expect(progressCallback).toHaveBeenCalled()
      expect(progressCallback.mock.calls[progressCallback.mock.calls.length - 1][0]).toBe(1.0)
    })

    it('should validate input when validation is enabled', async () => {
      const service = new WritingToolsService({ enableValidation: true })
      await service.initialize()

      await expect(service.expand('')).rejects.toThrow()
    })
  })

  describe('extractKeyPoints', () => {
    it('should throw error when not initialized', async () => {
      const service = new WritingToolsService()

      await expect(service.extractKeyPoints('Text to analyze')).rejects.toThrow(
        'WritingToolsService not initialized'
      )
    })

    it('should extract key points successfully', async () => {
      const jsonResponse = {
        keyPoints: [
          {
            point: 'AI is transforming industries',
            importance: 'high' as const,
            category: 'main-idea' as const,
          },
          {
            point: 'Machine learning requires data',
            importance: 'medium' as const,
            category: 'supporting-detail' as const,
          },
        ],
      }

      mockPromptService.prompt.mockResolvedValue(JSON.stringify(jsonResponse))

      const service = new WritingToolsService()
      await service.initialize()

      const keyPoints = await service.extractKeyPoints('Long article about AI...')

      expect(keyPoints).toHaveLength(2)
      expect(keyPoints[0].point).toBe('AI is transforming industries')
      expect(keyPoints[0].importance).toBe('high')
    })

    it('should parse JSON from markdown code blocks', async () => {
      const jsonResponse = { keyPoints: [] }
      const markdownResponse = `\`\`\`json\n${JSON.stringify(jsonResponse)}\n\`\`\``

      mockPromptService.prompt.mockResolvedValue(markdownResponse)

      const service = new WritingToolsService()
      await service.initialize()

      const keyPoints = await service.extractKeyPoints('Text')

      expect(Array.isArray(keyPoints)).toBe(true)
    })

    it('should handle JSON parsing errors', async () => {
      mockPromptService.prompt.mockResolvedValue('Invalid JSON')

      const service = new WritingToolsService()
      await service.initialize()

      await expect(service.extractKeyPoints('Text')).rejects.toThrow('Failed to parse')
    })

    it('should call progress callback', async () => {
      mockPromptService.prompt.mockResolvedValue(JSON.stringify({ keyPoints: [] }))

      const service = new WritingToolsService()
      await service.initialize()

      const progressCallback = vi.fn()
      await service.extractKeyPoints('Text', { onProgress: progressCallback })

      expect(progressCallback).toHaveBeenCalled()
    })
  })

  describe('getWritingSuggestions', () => {
    it('should throw error when not initialized', async () => {
      const service = new WritingToolsService()

      await expect(service.getWritingSuggestions('Text to analyze')).rejects.toThrow(
        'WritingToolsService not initialized'
      )
    })

    it('should get writing suggestions successfully', async () => {
      const jsonResponse = {
        suggestions: [
          {
            type: 'clarity' as const,
            suggestion: 'Break long sentences into shorter ones',
            priority: 'high' as const,
            affectedText: 'This is a very long sentence...',
          },
          {
            type: 'conciseness' as const,
            suggestion: 'Remove redundant words',
            priority: 'medium' as const,
            affectedText: 'very very important',
          },
        ],
      }

      mockPromptService.prompt.mockResolvedValue(JSON.stringify(jsonResponse))

      const service = new WritingToolsService()
      await service.initialize()

      const suggestions = await service.getWritingSuggestions('Text with issues...')

      expect(suggestions).toHaveLength(2)
      expect(suggestions[0].type).toBe('clarity')
      expect(suggestions[0].priority).toBe('high')
    })

    it('should parse JSON from markdown code blocks', async () => {
      const jsonResponse = { suggestions: [] }
      const markdownResponse = `\`\`\`json\n${JSON.stringify(jsonResponse)}\n\`\`\``

      mockPromptService.prompt.mockResolvedValue(markdownResponse)

      const service = new WritingToolsService()
      await service.initialize()

      const suggestions = await service.getWritingSuggestions('Text')

      expect(Array.isArray(suggestions)).toBe(true)
    })

    it('should handle JSON parsing errors', async () => {
      mockPromptService.prompt.mockResolvedValue('Invalid JSON')

      const service = new WritingToolsService()
      await service.initialize()

      await expect(service.getWritingSuggestions('Text')).rejects.toThrow('Failed to parse')
    })

    it('should call progress callback', async () => {
      mockPromptService.prompt.mockResolvedValue(JSON.stringify({ suggestions: [] }))

      const service = new WritingToolsService()
      await service.initialize()

      const progressCallback = vi.fn()
      await service.getWritingSuggestions('Text', { onProgress: progressCallback })

      expect(progressCallback).toHaveBeenCalled()
    })
  })

  describe('lifecycle', () => {
    it('should check initialized property', async () => {
      const service = new WritingToolsService()

      expect(service.initialized).toBe(false)

      await service.initialize()

      expect(service.initialized).toBe(true)
    })

    it('should destroy service and reset state', async () => {
      const service = new WritingToolsService()
      await service.initialize()

      service.destroy()

      expect(mockPromptService.destroy).toHaveBeenCalled()
      expect(mockRewriterService.destroy).toHaveBeenCalled()
      expect(service.initialized).toBe(false)
    })

    it('should destroy both services', async () => {
      const service = new WritingToolsService()
      await service.initialize()

      service.destroy()

      expect(mockPromptService.destroy).toHaveBeenCalled()
      expect(mockRewriterService.destroy).toHaveBeenCalled()
    })
  })
})
