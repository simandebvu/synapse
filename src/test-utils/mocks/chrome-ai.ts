import { vi } from 'vitest'
import type {
  AIRewriter,
  AITranslator,
  AIModelDownloadProgress,
} from '@/lib/chrome-ai/types'

/**
 * Mock Chrome AI API objects and factories
 * Use these to test services without relying on actual Chrome AI APIs
 */

// Mock download progress
export const createMockDownloadProgress = (
  overrides?: Partial<AIModelDownloadProgress>
): AIModelDownloadProgress => ({
  loaded: 1024000,
  total: 10240000,
  ...overrides,
})

// Mock AI Rewriter
export const createMockRewriter = (overrides?: Partial<AIRewriter>): AIRewriter => ({
  rewrite: vi.fn().mockResolvedValue('Rewritten text'),
  rewriteStreaming: vi.fn().mockImplementation(async function* () {
    yield 'Rewritten '
    yield 'text'
  }),
  destroy: vi.fn(),
  ...overrides,
})

// Mock AI Translator
export const createMockTranslator = (overrides?: Partial<AITranslator>): AITranslator => ({
  translate: vi.fn().mockResolvedValue('Translated text'),
  translateStreaming: vi.fn().mockImplementation(async function* () {
    yield 'Translated '
    yield 'text'
  }),
  destroy: vi.fn(),
  ...overrides,
})

// Mock Chrome AI capabilities
export const mockRewriterCapabilities = {
  available: 'readily' as const,
  languageAvailable: vi.fn().mockResolvedValue('readily' as const),
  maxLength: 4096,
  supportsContext: true,
}

export const mockTranslatorCapabilities = {
  available: 'readily' as const,
  languageAvailable: vi.fn().mockResolvedValue('readily' as const),
  canTranslate: vi.fn().mockResolvedValue('readily' as const),
  maxLength: 4096,
}

export const mockSummarizerCapabilities = {
  available: 'readily' as const,
  languageAvailable: vi.fn().mockResolvedValue('readily' as const),
  type: 'tl;dr' as const,
  format: 'plain-text' as const,
  length: 'short' as const,
  maxLength: 4096,
}

export const mockWriterCapabilities = {
  available: 'readily' as const,
  languageAvailable: vi.fn().mockResolvedValue('readily' as const),
  maxLength: 4096,
  supportsSharedContext: true,
}

export const mockLanguageModelCapabilities = {
  available: 'readily' as const,
  defaultTopK: 40,
  maxTopK: 128,
  defaultTemperature: 0.7,
}

/**
 * Mock window.ai object
 * Use this to replace window.ai in tests
 *
 * NOTE: Commented out until we need these mock types
 */
/* export const createMockWindowAI = () => ({
  languageModel: {
    capabilities: vi.fn().mockResolvedValue(mockLanguageModelCapabilities),
    create: vi.fn().mockResolvedValue(createMockLanguageModel()),
  },
  rewriter: {
    capabilities: vi.fn().mockResolvedValue(mockRewriterCapabilities),
    create: vi.fn().mockResolvedValue(createMockRewriter()),
  },
  summarizer: {
    capabilities: vi.fn().mockResolvedValue(mockSummarizerCapabilities),
    create: vi.fn().mockResolvedValue(createMockSummarizer()),
  },
  translator: {
    capabilities: vi.fn().mockResolvedValue(mockTranslatorCapabilities),
    create: vi.fn().mockResolvedValue(createMockTranslator()),
  },
  writer: {
    capabilities: vi.fn().mockResolvedValue(mockWriterCapabilities),
    create: vi.fn().mockResolvedValue(createMockWriter()),
  },
}) */

/**
 * Helper to mock Chrome AI as unavailable
 * NOTE: Commented out until we need these mock types
 */
/* export const mockChromeAIUnavailable = () => {
  const unavailableError = new Error('Chrome AI API not available')
  return {
    languageModel: {
      capabilities: vi.fn().mockResolvedValue({ available: 'no' }),
      create: vi.fn().mockRejectedValue(unavailableError),
    },
    rewriter: {
      capabilities: vi.fn().mockResolvedValue({ available: 'no' }),
      create: vi.fn().mockRejectedValue(unavailableError),
    },
    summarizer: {
      capabilities: vi.fn().mockResolvedValue({ available: 'no' }),
      create: vi.fn().mockRejectedValue(unavailableError),
    },
    translator: {
      capabilities: vi.fn().mockResolvedValue({ available: 'no' }),
      create: vi.fn().mockRejectedValue(unavailableError),
    },
    writer: {
      capabilities: vi.fn().mockResolvedValue({ available: 'no' }),
      create: vi.fn().mockRejectedValue(unavailableError),
    },
  }
} */

/**
 * Helper to mock Chrome AI with download required
 * NOTE: Commented out until we need these mock types
 */
/* export const mockChromeAIDownloadRequired = () => ({
  languageModel: {
    capabilities: vi.fn().mockResolvedValue({ available: 'after-download' }),
    create: vi.fn().mockImplementation(async (options) => {
      // Simulate download progress
      if (options?.monitor) {
        options.monitor(createMockDownloadProgress({ loaded: 5120000, total: 10240000 }))
        options.monitor(createMockDownloadProgress({ loaded: 10240000, total: 10240000 }))
      }
      return createMockLanguageModel()
    }),
  },
  rewriter: {
    capabilities: vi.fn().mockResolvedValue({ available: 'after-download' }),
    create: vi.fn().mockImplementation(async (options) => {
      if (options?.monitor) {
        options.monitor(createMockDownloadProgress({ loaded: 10240000, total: 10240000 }))
      }
      return createMockRewriter()
    }),
  },
  summarizer: {
    capabilities: vi.fn().mockResolvedValue({ available: 'after-download' }),
    create: vi.fn().mockResolvedValue(createMockSummarizer()),
  },
  translator: {
    capabilities: vi.fn().mockResolvedValue({ available: 'after-download' }),
    create: vi.fn().mockResolvedValue(createMockTranslator()),
  },
  writer: {
    capabilities: vi.fn().mockResolvedValue({ available: 'after-download' }),
    create: vi.fn().mockResolvedValue(createMockWriter()),
  },
}) */

/**
 * Setup function to mock window.ai for tests
 * Call this in your test setup or individual tests
 * NOTE: Commented out until we need these mock types
 */
/* export const setupMockChromeAI = (mockAI = createMockWindowAI()) => {
  Object.defineProperty(window, 'ai', {
    writable: true,
    configurable: true,
    value: mockAI,
  })
  return mockAI
} */

/**
 * Clear Chrome AI mocks
 */
export const clearMockChromeAI = () => {
  if ('ai' in window) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    delete (window as any).ai
  }
}
