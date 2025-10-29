/**
 * Centralized test constants and timeouts
 *
 * This file contains shared timeout values and constants used across
 * the test suite to eliminate magic numbers and improve maintainability.
 */

/**
 * Network operation timeouts (in milliseconds)
 *
 * These values are tuned for test performance while remaining generous
 * enough to avoid flakiness in CI environments.
 */
export const TEST_TIMEOUTS = {
  /**
   * Very short timeout for testing timeout behavior itself
   * Used when we want to ensure a request times out quickly
   */
  IMMEDIATE: 100,

  /**
   * Short timeout for fast operations that should complete quickly
   * Used for: URL validation, simple transformations
   */
  FAST: 1000,

  /**
   * Default timeout for most async operations
   * Used for: Content fetching, parsing, most API calls
   */
  DEFAULT: 5000,

  /**
   * Extended timeout for operations that may take longer
   * Used for: Large content processing, slow network operations
   */
  EXTENDED: 10000,

  /**
   * Maximum timeout for complex operations
   * Used for: Full pipeline tests, integration tests
   */
  MAXIMUM: 30000,

  /**
   * Timeout for slow endpoint simulation
   * Used in: MSW handlers that simulate slow servers
   */
  SLOW_ENDPOINT: 15000,
} as const

/**
 * Vitest test timeouts (passed as second argument to test())
 *
 * Format: test('name', async () => { ... }, TEST_SUITE_TIMEOUTS.SLOW)
 */
export const TEST_SUITE_TIMEOUTS = {
  /**
   * Very fast tests that complete in under 1 second
   * Most unit tests should use this (or no explicit timeout)
   */
  FAST: 2000,

  /**
   * Standard timeout for tests with network/async operations
   */
  STANDARD: 5000,

  /**
   * Slow tests with complex operations or multiple async calls
   */
  SLOW: 10000,

  /**
   * Very slow tests (integration tests, E2E-like scenarios)
   */
  VERY_SLOW: 15000,
} as const

/**
 * Mock delay values for simulating async operations
 */
export const MOCK_DELAYS = {
  /**
   * Instant response (no delay)
   */
  INSTANT: 0,

  /**
   * Very short delay for UI responsiveness tests
   */
  SHORT: 50,

  /**
   * Medium delay for simulating realistic network latency
   */
  MEDIUM: 500,

  /**
   * Long delay for testing loading states
   */
  LONG: 1000,

  /**
   * Very long delay for timeout testing
   */
  VERY_LONG: 5000,
} as const

/**
 * Character limits for testing text processing
 */
export const TEST_LIMITS = {
  /**
   * Minimum text length for testing chunking logic
   */
  MIN_CHUNK_SIZE: 2000,

  /**
   * Maximum text length for most operations
   */
  MAX_TEXT_LENGTH: 10000,

  /**
   * Large text threshold for performance tests
   */
  LARGE_TEXT_THRESHOLD: 1000,
} as const

/**
 * Test URLs for content extraction tests
 */
export const TEST_URLS = {
  /**
   * Valid article URL (mocked in MSW)
   */
  VALID_ARTICLE: 'https://example.com/article',

  /**
   * URL that returns 404
   */
  NOT_FOUND: 'https://example.com/not-found',

  /**
   * URL that simulates slow response
   */
  SLOW_ENDPOINT: 'https://example.com/slow',

  /**
   * URL that returns 403 Forbidden
   */
  FORBIDDEN: 'https://example.com/forbidden',

  /**
   * URL that returns 500 Server Error
   */
  SERVER_ERROR: 'https://example.com/server-error',

  /**
   * URL that returns 503 Service Unavailable
   */
  UNAVAILABLE: 'https://example.com/unavailable',

  /**
   * Large article for performance testing
   */
  LARGE_ARTICLE: 'https://example.com/large-article',

  /**
   * Empty HTML response
   */
  EMPTY_HTML: 'https://example.com/empty-html',

  /**
   * JSON content (non-HTML)
   */
  JSON_DATA: 'https://example.com/json-data',

  /**
   * Image URL (non-HTML)
   */
  IMAGE: 'https://example.com/image.jpg',

  /**
   * Malformed HTML
   */
  MALFORMED: 'https://example.com/malformed',

  /**
   * Invalid article (not parseable by Readability)
   */
  INVALID_ARTICLE: 'https://example.com/invalid-article',
} as const
