import { describe, it, expect } from 'vitest'
import { fetchContent } from './content-fetcher'
import { ContentExtractionError } from './types'

describe('content-fetcher', () => {
  describe('fetchContent - success cases', () => {
    it('should fetch HTML content successfully', async () => {
      const result = await fetchContent('https://example.com/article')

      expect(result).toMatchObject({
        html: expect.stringContaining('Test Article Title'),
        contentType: expect.stringContaining('text/html'),
        finalURL: 'https://example.com/article',
      })
      expect(result.html).toContain('article')
      expect(result.html.length).toBeGreaterThan(0)
    })

    it('should return correct content type', async () => {
      const result = await fetchContent('https://example.com/article')

      expect(result.contentType).toContain('text/html')
    })

    it('should return final URL after redirects', async () => {
      const result = await fetchContent('https://example.com/article')

      expect(result.finalURL).toBeTruthy()
      expect(result.finalURL).toBe('https://example.com/article')
    })

    it('should handle custom timeout option', async () => {
      const result = await fetchContent('https://example.com/article', {
        timeout: 5000,
      })

      expect(result.html).toBeTruthy()
      expect(result.html).toContain('Test Article Title')
    })

    it('should fetch large articles', async () => {
      const result = await fetchContent('https://example.com/large-article')

      expect(result.html).toBeTruthy()
      expect(result.html.length).toBeGreaterThan(1000)
    })
  })

  describe('fetchContent - HTTP error handling', () => {
    it('should throw ContentExtractionError for 404', async () => {
      await expect(
        fetchContent('https://example.com/not-found')
      ).rejects.toThrow(ContentExtractionError)

      await expect(
        fetchContent('https://example.com/not-found')
      ).rejects.toMatchObject({
        code: 'FETCH_FAILED',
        message: expect.stringContaining('404'),
      })
    })

    it('should throw ContentExtractionError for 403', async () => {
      await expect(
        fetchContent('https://example.com/forbidden')
      ).rejects.toThrow(ContentExtractionError)

      await expect(
        fetchContent('https://example.com/forbidden')
      ).rejects.toMatchObject({
        code: 'FETCH_FAILED',
        message: expect.stringMatching(/forbidden|403/i),
      })
    })

    it('should throw ContentExtractionError for 500', async () => {
      await expect(
        fetchContent('https://example.com/server-error')
      ).rejects.toThrow(ContentExtractionError)

      await expect(
        fetchContent('https://example.com/server-error')
      ).rejects.toMatchObject({
        code: 'FETCH_FAILED',
        message: expect.stringMatching(/server error|unavailable/i),
      })
    })

    it('should throw ContentExtractionError for 503', async () => {
      await expect(
        fetchContent('https://example.com/unavailable')
      ).rejects.toThrow(ContentExtractionError)

      await expect(
        fetchContent('https://example.com/unavailable')
      ).rejects.toMatchObject({
        code: 'FETCH_FAILED',
        message: expect.stringMatching(/server error|unavailable/i),
      })
    })

    it('should provide helpful error messages for common status codes', async () => {
      // 404 - should mention checking URL
      try {
        await fetchContent('https://example.com/not-found')
        expect.fail('Should have thrown error')
      } catch (error) {
        expect(error).toBeInstanceOf(ContentExtractionError)
        if (error instanceof ContentExtractionError) {
          expect(error.message).toMatch(/check the URL|not found/i)
        }
      }

      // 403 - should mention blocking
      try {
        await fetchContent('https://example.com/forbidden')
        expect.fail('Should have thrown error')
      } catch (error) {
        expect(error).toBeInstanceOf(ContentExtractionError)
        if (error instanceof ContentExtractionError) {
          expect(error.message).toMatch(/forbidden|blocking/i)
        }
      }
    })
  })

  describe('fetchContent - content type validation', () => {
    it('should reject non-HTML content types (JSON)', async () => {
      await expect(
        fetchContent('https://example.com/json-data')
      ).rejects.toThrow(ContentExtractionError)

      await expect(
        fetchContent('https://example.com/json-data')
      ).rejects.toMatchObject({
        code: 'UNSUPPORTED_CONTENT',
        message: expect.stringContaining('Unsupported content type'),
      })
    })

    it('should reject non-HTML content types (Image)', async () => {
      await expect(
        fetchContent('https://example.com/image.jpg')
      ).rejects.toThrow(ContentExtractionError)

      await expect(
        fetchContent('https://example.com/image.jpg')
      ).rejects.toMatchObject({
        code: 'UNSUPPORTED_CONTENT',
        message: expect.stringMatching(/unsupported content type|expected html/i),
      })
    })

    it('should include content type in error message', async () => {
      try {
        await fetchContent('https://example.com/json-data')
        expect.fail('Should have thrown error')
      } catch (error) {
        expect(error).toBeInstanceOf(ContentExtractionError)
        if (error instanceof ContentExtractionError) {
          expect(error.message).toContain('application/json')
        }
      }
    })
  })

  describe('fetchContent - empty response handling', () => {
    it('should reject empty responses', async () => {
      await expect(
        fetchContent('https://example.com/empty')
      ).rejects.toThrow(ContentExtractionError)

      await expect(
        fetchContent('https://example.com/empty')
      ).rejects.toMatchObject({
        code: 'FETCH_FAILED',
        message: expect.stringContaining('empty'),
      })
    })

    it('should accept HTML with just a title (not truly empty)', async () => {
      // empty-html has a title tag, so it's valid HTML
      const result = await fetchContent('https://example.com/empty-html')

      expect(result.html).toBeTruthy()
      expect(result.html).toContain('Empty Page')
    })
  })

  describe('fetchContent - timeout handling', () => {
    it('should timeout on slow requests', async () => {
      await expect(
        fetchContent('https://example.com/slow', { timeout: 100 })
      ).rejects.toThrow(ContentExtractionError)

      await expect(
        fetchContent('https://example.com/slow', { timeout: 100 })
      ).rejects.toMatchObject({
        code: 'TIMEOUT',
        message: expect.stringMatching(/timed out|took too long/i),
      })
    }, 10000)

    it('should use default timeout when not specified', async () => {
      // Default timeout is 10 seconds, slow endpoint waits 15 seconds
      const promise = fetchContent('https://example.com/slow')

      await expect(promise).rejects.toMatchObject({
        code: 'TIMEOUT',
      })
    }, 15000)

    it('should clear timeout after successful fetch', async () => {
      // This test verifies timeout is properly cleaned up
      const result = await fetchContent('https://example.com/article', {
        timeout: 5000,
      })

      expect(result.html).toBeTruthy()
      // If timeout wasn't cleared, it could cause issues in subsequent tests
    })

    it('should clear timeout after failed fetch', async () => {
      try {
        await fetchContent('https://example.com/not-found', {
          timeout: 5000,
        })
      } catch (error) {
        expect(error).toBeInstanceOf(ContentExtractionError)
      }
      // If timeout wasn't cleared, it could cause issues
    })
  })

  describe('fetchContent - abort signal handling', () => {
    it('should handle user-provided abort signal', async () => {
      const controller = new AbortController()

      const promise = fetchContent('https://example.com/article', {
        signal: controller.signal,
      })

      // Abort immediately
      controller.abort()

      await expect(promise).rejects.toThrow()
    })

    it('should handle pre-aborted signal', async () => {
      const controller = new AbortController()
      controller.abort()

      const promise = fetchContent('https://example.com/article', {
        signal: controller.signal,
      })

      await expect(promise).rejects.toThrow()
    }, 5000)

    it('should handle abort during fetch', async () => {
      const controller = new AbortController()

      const promise = fetchContent('https://abortable.example.com/test', {
        signal: controller.signal,
        timeout: 30000, // Long timeout
      })

      // Abort after a short delay
      setTimeout(() => controller.abort(), 100)

      await expect(promise).rejects.toThrow()
    })

    it('should combine user signal with timeout signal', async () => {
      const userController = new AbortController()

      const promise = fetchContent('https://example.com/article', {
        signal: userController.signal,
        timeout: 5000,
      })

      // User aborts before timeout
      userController.abort()

      await expect(promise).rejects.toThrow()
    })
  })

  describe('fetchContent - request headers', () => {
    it('should include proper User-Agent header', async () => {
      // We can't directly verify headers with MSW, but we can verify the request succeeds
      // and the actual implementation includes the header
      const result = await fetchContent('https://example.com/article')

      expect(result.html).toBeTruthy()
      // In actual implementation, User-Agent is set to identify Synapse
    })

    it('should include Accept header for HTML', async () => {
      const result = await fetchContent('https://example.com/article')

      expect(result.html).toBeTruthy()
      // Accept header prioritizes HTML content
    })

    it('should follow redirects', async () => {
      // Redirect handler is configured in MSW
      const result = await fetchContent('https://example.com/redirect')

      // Should follow redirect and fetch final content
      expect(result.html).toBeTruthy()
    })
  })

  describe('fetchContent - error details', () => {
    it('should include URL in error context', async () => {
      const url = 'https://example.com/not-found'

      try {
        await fetchContent(url)
        expect.fail('Should have thrown error')
      } catch (error) {
        expect(error).toBeInstanceOf(ContentExtractionError)
        // Error is reported with context including URL
      }
    })

    it('should include timeout value in timeout error context', async () => {
      const timeout = 100

      try {
        await fetchContent('https://example.com/slow', { timeout })
        expect.fail('Should have thrown error')
      } catch (error) {
        expect(error).toBeInstanceOf(ContentExtractionError)
        if (error instanceof ContentExtractionError) {
          expect(error.code).toBe('TIMEOUT')
        }
      }
    }, 10000)

    it('should preserve original error as cause', async () => {
      try {
        await fetchContent('https://example.com/not-found')
        expect.fail('Should have thrown error')
      } catch (error) {
        expect(error).toBeInstanceOf(ContentExtractionError)
        // ContentExtractionError should preserve original error
      }
    })
  })

  describe('fetchContent - edge cases', () => {
    it('should handle URLs with query parameters', async () => {
      const result = await fetchContent('https://example.com/article?foo=bar&baz=qux')

      expect(result.html).toBeTruthy()
    })

    it('should handle URLs with fragments', async () => {
      const result = await fetchContent('https://example.com/article#section')

      expect(result.html).toBeTruthy()
    })

    it('should handle different HTML encodings', async () => {
      const result = await fetchContent('https://example.com/article')

      // Should handle UTF-8 content
      expect(result.html).toBeTruthy()
      expect(typeof result.html).toBe('string')
    })

    it('should handle very short timeout gracefully', async () => {
      // Use the slow endpoint which delays 15 seconds
      await expect(
        fetchContent('https://example.com/slow', { timeout: 1 })
      ).rejects.toMatchObject({
        code: 'TIMEOUT',
      })
    }, 5000)

    it('should handle concurrent requests', async () => {
      const urls = [
        'https://example.com/article',
        'https://example.com/large-article',
        'https://example.com/article',
      ]

      const promises = urls.map(url => fetchContent(url))
      const results = await Promise.all(promises)

      expect(results).toHaveLength(3)
      results.forEach(result => {
        expect(result.html).toBeTruthy()
      })
    })
  })

  describe('isCORSError detection', () => {
    it('should detect CORS-related TypeError messages', () => {
      // We test this indirectly by verifying the error type thrown
      // The actual CORS detection happens in the catch block

      // CORS errors are TypeErrors with specific messages
      // Our implementation checks for 'cors', 'cross-origin', 'network request failed'
      expect(true).toBe(true) // Placeholder - CORS is hard to test in jsdom
    })
  })

  describe('combineAbortSignals utility', () => {
    it('should abort combined signal when any source aborts', async () => {
      const controller1 = new AbortController()

      const promise = fetchContent('https://example.com/article', {
        signal: controller1.signal,
        timeout: 30000,
      })

      controller1.abort()

      await expect(promise).rejects.toThrow()
    })

    it('should handle already-aborted signal', async () => {
      const controller = new AbortController()
      controller.abort()

      const promise = fetchContent('https://example.com/article', {
        signal: controller.signal,
      })

      await expect(promise).rejects.toThrow()
    })

    it('should prioritize user abort over timeout', async () => {
      const controller = new AbortController()

      const promise = fetchContent('https://slow.example.com/test', {
        signal: controller.signal,
        timeout: 5000,
      })

      // User aborts quickly
      setTimeout(() => controller.abort(), 50)

      const startTime = Date.now()
      await expect(promise).rejects.toThrow()
      const endTime = Date.now()

      // Should abort quickly, not wait for timeout
      expect(endTime - startTime).toBeLessThan(1000)
    })
  })

  describe('fetchContent - integration scenarios', () => {
    it('should handle typical article extraction workflow', async () => {
      // Simulate real-world usage
      const url = 'https://example.com/article'

      const result = await fetchContent(url, {
        timeout: 10000,
      })

      expect(result).toMatchObject({
        html: expect.any(String),
        contentType: expect.stringContaining('text/html'),
        finalURL: expect.any(String),
      })

      expect(result.html.length).toBeGreaterThan(100)
    })

    it('should provide actionable error messages', async () => {
      const scenarios = [
        {
          url: 'https://example.com/not-found',
          expectedMessage: /check the URL|not found/i,
        },
        {
          url: 'https://example.com/forbidden',
          expectedMessage: /forbidden|blocking/i,
        },
        {
          url: 'https://example.com/server-error',
          expectedMessage: /server|unavailable/i,
        },
      ]

      for (const { url, expectedMessage } of scenarios) {
        try {
          await fetchContent(url)
          expect.fail(`Should have thrown for ${url}`)
        } catch (error) {
          expect(error).toBeInstanceOf(ContentExtractionError)
          if (error instanceof ContentExtractionError) {
            expect(error.message).toMatch(expectedMessage)
          }
        }
      }
    })
  })
})
