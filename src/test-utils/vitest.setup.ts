import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach, beforeAll, afterAll, vi } from 'vitest'
import 'fake-indexeddb/auto'
import { setupServer } from 'msw/node'
import { allHandlers } from './msw-handlers'

// Setup MSW server for API mocking
export const server = setupServer(...allHandlers)

// Start MSW server before all tests
beforeAll(() => {
  server.listen({
    onUnhandledRequest: 'warn',
  })
})

// Cleanup after each test
afterEach(() => {
  cleanup()
  // Reset MSW handlers after each test
  server.resetHandlers()
})

// Mock Chrome AI APIs globally
beforeAll(() => {
  // Mock window.ai
  if (!('ai' in window)) {
    Object.defineProperty(window, 'ai', {
      writable: true,
      configurable: true,
      value: {
        languageModel: {
          capabilities: vi.fn(),
          create: vi.fn(),
        },
        rewriter: {
          capabilities: vi.fn(),
          create: vi.fn(),
        },
        summarizer: {
          capabilities: vi.fn(),
          create: vi.fn(),
        },
        translator: {
          capabilities: vi.fn(),
          create: vi.fn(),
        },
        writer: {
          capabilities: vi.fn(),
          create: vi.fn(),
        },
      },
    })
  }

  // Mock IntersectionObserver
  globalThis.IntersectionObserver = class IntersectionObserver {
    constructor() {}
    disconnect() {}
    observe() {}
    takeRecords() {
      return []
    }
    unobserve() {}
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
  } as any

  // Mock ResizeObserver
  globalThis.ResizeObserver = class ResizeObserver {
    constructor() {}
    disconnect() {}
    observe() {}
    unobserve() {}
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
  } as any

  // Mock matchMedia
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: vi.fn().mockImplementation((query) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  })
})

afterAll(() => {
  // Close MSW server after all tests
  server.close()
  vi.clearAllMocks()
})
