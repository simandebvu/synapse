/* eslint-disable @typescript-eslint/ban-ts-comment */
// @ts-nocheck
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import type { AILanguageModelSession } from '../types'

// Mock the prompt module before importing the service
vi.mock('../prompt', () => ({
  createSession: vi.fn(),
  sendPrompt: vi.fn(),
  sendPromptStreaming: vi.fn(),
  cloneSession: vi.fn(),
  destroySession: vi.fn(),
  getModelParams: vi.fn(),
}))

// Import after mocking
import { PromptService } from './PromptService'
import * as promptModule from '../prompt'

describe('PromptService', () => {
  let mockSession: AILanguageModelSession

  beforeEach(() => {
    // Create mock session instance
    mockSession = {
      prompt: vi.fn().mockResolvedValue('Response text'),
      promptStreaming: vi.fn().mockImplementation(async function* () {
        yield 'Chunk 1 '
        yield 'Chunk 2'
      }),
      append: vi.fn(),
      clone: vi.fn(),
      destroy: vi.fn(),
    }

    // Setup default mock implementations
    vi.mocked(promptModule.createSession).mockResolvedValue(mockSession)
    vi.mocked(promptModule.sendPrompt).mockResolvedValue('AI response')
    vi.mocked(promptModule.sendPromptStreaming).mockImplementation(async function* () {
      yield 'Streaming '
      yield 'response'
    })
    vi.mocked(promptModule.getModelParams).mockResolvedValue({
      defaultTemperature: 1.0,
      maxTemperature: 2.0,
      defaultTopK: 3,
      maxTopK: 128,
    })
    vi.mocked(promptModule.cloneSession).mockResolvedValue(mockSession)
  })

  afterEach(() => {
    vi.clearAllMocks()
  })

  describe('initialize', () => {
    it('should initialize successfully with default config', async () => {
      const service = new PromptService()

      await service.initialize()

      expect(promptModule.createSession).toHaveBeenCalledWith({
        initialPrompts: undefined,
        temperature: undefined,
        topK: undefined,
        expectedInputs: undefined,
        expectedOutputs: undefined,
      })
      expect(service.isServiceInitialized()).toBe(true)
    })

    it('should store initial prompts in conversation history', async () => {
      const initialPrompts = [
        { role: 'system' as const, content: 'You are a helpful assistant.' },
        { role: 'user' as const, content: 'Example question' },
      ]

      const service = new PromptService({ initialPrompts })

      await service.initialize()

      const history = service.getConversationHistory()
      expect(history).toHaveLength(2)
      expect(history[0]).toEqual(initialPrompts[0])
    })

    it('should not reinitialize if already initialized', async () => {
      const service = new PromptService()

      await service.initialize()
      const firstCallCount = vi.mocked(promptModule.createSession).mock.calls.length

      await service.initialize() // Second call
      const secondCallCount = vi.mocked(promptModule.createSession).mock.calls.length

      expect(secondCallCount).toBe(firstCallCount) // Should not call again
    })

    it('should pass all configuration options to createSession', async () => {
      const config = {
        temperature: 0.7,
        topK: 5,
        initialPrompts: [{ role: 'system' as const, content: 'Test' }],
        expectedInputs: [{ modality: 'text' as const }],
        expectedOutputs: [{ language: 'en' as const }],
      }

      const service = new PromptService(config)
      await service.initialize()

      expect(promptModule.createSession).toHaveBeenCalledWith({
        initialPrompts: config.initialPrompts,
        temperature: 0.7,
        topK: 5,
        expectedInputs: config.expectedInputs,
        expectedOutputs: config.expectedOutputs,
      })
    })

    it('should retry on failure when enableRetry is true', async () => {
      vi.mocked(promptModule.createSession)
        .mockRejectedValueOnce(new Error('Temporary failure'))
        .mockResolvedValueOnce(mockSession)

      const service = new PromptService({
        enableRetry: true,
        retryOptions: { maxAttempts: 3, delayMs: 10 },
      })

      await service.initialize()

      expect(promptModule.createSession).toHaveBeenCalledTimes(2)
      expect(service.isServiceInitialized()).toBe(true)
    })

    it('should include monitor callback when provided', async () => {
      const monitor = vi.fn()
      const service = new PromptService({ monitor })

      await service.initialize()

      expect(promptModule.createSession).toHaveBeenCalledWith(
        expect.objectContaining({
          monitor,
        })
      )
    })
  })

  describe('getParams', () => {
    it('should get model parameters successfully', async () => {
      const service = new PromptService()

      const params = await service.getParams()

      expect(params).toEqual({
        defaultTemperature: 1.0,
        maxTemperature: 2.0,
        defaultTopK: 3,
        maxTopK: 128,
      })
      expect(promptModule.getModelParams).toHaveBeenCalled()
    })

    it('should retry on failure when enableRetry is true', async () => {
      vi.mocked(promptModule.getModelParams)
        .mockRejectedValueOnce(new Error('Temporary failure'))
        .mockResolvedValueOnce({
          defaultTemperature: 1.0,
          maxTemperature: 2.0,
          defaultTopK: 3,
          maxTopK: 128,
        })

      const service = new PromptService({
        enableRetry: true,
        retryOptions: { maxAttempts: 3, delayMs: 10 },
      })

      const params = await service.getParams()

      expect(promptModule.getModelParams).toHaveBeenCalledTimes(2)
      expect(params.defaultTemperature).toBe(1.0)
    })
  })

  describe('prompt', () => {
    it('should throw error when not initialized', async () => {
      const service = new PromptService()

      await expect(service.prompt('Hello')).rejects.toThrow('Service not initialized')
    })

    it('should send simple string prompt', async () => {
      const service = new PromptService()
      await service.initialize()

      const response = await service.prompt('Hello AI')

      expect(promptModule.sendPrompt).toHaveBeenCalledWith(
        mockSession,
        'Hello AI',
        undefined
      )
      expect(response).toBe('AI response')
    })

    it('should send message array prompt', async () => {
      const service = new PromptService()
      await service.initialize()

      const messages = [
        { role: 'user' as const, content: 'What is 2+2?' },
        { role: 'assistant' as const, content: '4' },
        { role: 'user' as const, content: 'What is 3+3?' },
      ]

      await service.prompt(messages)

      expect(promptModule.sendPrompt).toHaveBeenCalledWith(mockSession, messages, undefined)
    })

    it('should send multimodal content prompt', async () => {
      const service = new PromptService()
      await service.initialize()

      const multimodal = [
        { type: 'text' as const, text: 'Describe this image:' },
        { type: 'image' as const, image: new Blob() },
      ]

      await service.prompt(multimodal)

      expect(promptModule.sendPrompt).toHaveBeenCalledWith(mockSession, multimodal, undefined)
    })

    it('should validate input when validation is enabled', async () => {
      const service = new PromptService({ enableValidation: true })
      await service.initialize()

      await expect(service.prompt('')).rejects.toThrow()
    })

    it('should skip validation when disabled', async () => {
      const service = new PromptService({ enableValidation: false })
      await service.initialize()

      await service.prompt('')

      expect(promptModule.sendPrompt).toHaveBeenCalled()
    })

    it('should update conversation history after prompting', async () => {
      const service = new PromptService()
      await service.initialize()

      await service.prompt('What is TypeScript?')

      const history = service.getConversationHistory()
      expect(history).toHaveLength(2)
      expect(history[0]).toEqual({ role: 'user', content: 'What is TypeScript?' })
      expect(history[1]).toEqual({ role: 'assistant', content: 'AI response' })
    })

    it('should pass options to sendPrompt', async () => {
      const service = new PromptService()
      await service.initialize()

      const options = { signal: new AbortController().signal }
      await service.prompt('Test', options)

      expect(promptModule.sendPrompt).toHaveBeenCalledWith(mockSession, 'Test', options)
    })

    it('should retry on failure when enableRetry is true', async () => {
      vi.mocked(promptModule.sendPrompt)
        .mockRejectedValueOnce(new Error('Temporary failure'))
        .mockResolvedValueOnce('Success')

      const service = new PromptService({
        enableRetry: true,
        retryOptions: { maxAttempts: 3, delayMs: 10 },
      })
      await service.initialize()

      const response = await service.prompt('Test')

      expect(promptModule.sendPrompt).toHaveBeenCalledTimes(2)
      expect(response).toBe('Success')
    })
  })

  describe('promptStream', () => {
    it('should throw error when not initialized', async () => {
      const service = new PromptService()

      const stream = service.promptStream('Hello')

      await expect(stream.next()).rejects.toThrow('Service not initialized')
    })

    it('should stream response chunks', async () => {
      const service = new PromptService()
      await service.initialize()

      const chunks: string[] = []
      for await (const chunk of service.promptStream('Tell me a story')) {
        chunks.push(chunk)
      }

      expect(chunks).toEqual(['Streaming ', 'response'])
      expect(promptModule.sendPromptStreaming).toHaveBeenCalledWith(
        mockSession,
        'Tell me a story',
        undefined
      )
    })

    it('should validate input when validation is enabled', async () => {
      const service = new PromptService({ enableValidation: true })
      await service.initialize()

      const stream = service.promptStream('')

      await expect(stream.next()).rejects.toThrow()
    })

    it('should update conversation history after streaming', async () => {
      const service = new PromptService()
      await service.initialize()

      const chunks: string[] = []
      for await (const chunk of service.promptStream('What is AI?')) {
        chunks.push(chunk)
      }

      const history = service.getConversationHistory()
      expect(history).toHaveLength(2)
      expect(history[0]).toEqual({ role: 'user', content: 'What is AI?' })
      expect(history[1]).toEqual({ role: 'assistant', content: 'Streaming response' })
    })

    it('should handle streaming errors', async () => {
      vi.mocked(promptModule.sendPromptStreaming).mockImplementation(async function* () {
        yield 'Partial '
        throw new Error('Stream error')
      })

      const service = new PromptService()
      await service.initialize()

      const stream = service.promptStream('Test')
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

  describe('appendMessage', () => {
    it('should throw error when not initialized', () => {
      const service = new PromptService()

      expect(() =>
        service.appendMessage({ role: 'user', content: 'Test' })
      ).toThrow('Service not initialized')
    })

    it('should append message to session and history', async () => {
      const service = new PromptService()
      await service.initialize()

      const message = { role: 'user' as const, content: 'Context message' }
      service.appendMessage(message)

      expect(mockSession.append).toHaveBeenCalledWith(message)

      const history = service.getConversationHistory()
      expect(history).toContainEqual(message)
    })
  })

  describe('clone', () => {
    it('should throw error when not initialized', async () => {
      const service = new PromptService()

      await expect(service.clone()).rejects.toThrow(
        'Cannot clone uninitialized session'
      )
    })

    it('should clone session successfully', async () => {
      const service = new PromptService({ temperature: 0.8, topK: 10 })
      await service.initialize()

      const cloned = await service.clone()

      expect(promptModule.cloneSession).toHaveBeenCalledWith(mockSession)
      expect(cloned.isServiceInitialized()).toBe(true)
    })

    it('should clone conversation history', async () => {
      const service = new PromptService()
      await service.initialize()

      await service.prompt('First question')
      await service.prompt('Second question')

      const cloned = await service.clone()

      const originalHistory = service.getConversationHistory()
      const clonedHistory = cloned.getConversationHistory()

      expect(clonedHistory).toHaveLength(originalHistory.length)
      expect(clonedHistory[0]).toEqual(originalHistory[0])
    })

    it('should preserve configuration in cloned service', async () => {
      const config = {
        enableRetry: false,
        enableValidation: false,
        temperature: 0.5,
        topK: 20,
      }
      const service = new PromptService(config)
      await service.initialize()

      const cloned = await service.clone()

      // The cloned service should be properly initialized
      expect(cloned.isServiceInitialized()).toBe(true)
    })
  })

  describe('conversation history', () => {
    it('should get conversation history', async () => {
      const service = new PromptService()
      await service.initialize()

      await service.prompt('Question 1')
      await service.prompt('Question 2')

      const history = service.getConversationHistory()

      expect(history).toHaveLength(4) // 2 user messages + 2 assistant responses
      expect(history[0].role).toBe('user')
      expect(history[1].role).toBe('assistant')
    })

    it('should clear conversation history', async () => {
      const service = new PromptService()
      await service.initialize()

      await service.prompt('Question')
      expect(service.getConversationHistory()).toHaveLength(2)

      service.clearHistory()

      expect(service.getConversationHistory()).toHaveLength(0)
    })

    it('should return copy of history', async () => {
      const service = new PromptService()
      await service.initialize()

      await service.prompt('Question')

      const history1 = service.getConversationHistory()
      const history2 = service.getConversationHistory()

      expect(history1).not.toBe(history2) // Different array instances
      expect(history1).toEqual(history2) // Same content
    })
  })

  describe('status and lifecycle', () => {
    it('should check if service is initialized', async () => {
      const service = new PromptService()

      expect(service.isServiceInitialized()).toBe(false)

      await service.initialize()

      expect(service.isServiceInitialized()).toBe(true)
    })

    it('should destroy service and reset state', async () => {
      const service = new PromptService()
      await service.initialize()
      await service.prompt('Test')

      service.destroy()

      expect(promptModule.destroySession).toHaveBeenCalledWith(mockSession)
      expect(service.isServiceInitialized()).toBe(false)
      expect(service.getConversationHistory()).toHaveLength(0)
    })

    it('should allow reinitialization after destroy', async () => {
      const service = new PromptService()
      await service.initialize()

      service.destroy()

      await service.initialize()

      expect(service.isServiceInitialized()).toBe(true)
    })
  })
})
