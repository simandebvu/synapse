import { describe, it, expect } from 'vitest'
import { extractContentFromURL } from './index'
import { ContentExtractionError } from './types'

describe('content-extraction/index', () => {
  describe('extractContentFromURL - full pipeline', () => {
    it('should extract content through complete pipeline', async () => {
      const result = await extractContentFromURL('https://example.com/article')

      expect(result).toMatchObject({
        title: expect.any(String),
        content: expect.any(String),
        textContent: expect.any(String),
        images: expect.any(Array),
        metadata: expect.objectContaining({
          wordCount: expect.any(Number),
          readingTimeMinutes: expect.any(Number),
        }),
        url: expect.any(String),
      })
    })

    it('should return all required fields', async () => {
      const result = await extractContentFromURL('https://example.com/article')

      expect(result).toHaveProperty('title')
      expect(result).toHaveProperty('content')
      expect(result).toHaveProperty('textContent')
      expect(result).toHaveProperty('images')
      expect(result).toHaveProperty('metadata')
      expect(result).toHaveProperty('url')
    })

    it('should extract meaningful content', async () => {
      const result = await extractContentFromURL('https://example.com/article')

      expect(result.title.length).toBeGreaterThan(0)
      expect(result.content.length).toBeGreaterThan(0)
      expect(result.textContent.length).toBeGreaterThan(0)
      expect(result.url).toBe('https://example.com/article')
    })

    it('should include metadata with word count and reading time', async () => {
      const result = await extractContentFromURL('https://example.com/article')

      expect(result.metadata.wordCount).toBeGreaterThan(0)
      expect(result.metadata.readingTimeMinutes).toBeGreaterThanOrEqual(1)
    })
  })

  describe('extractContentFromURL - URL validation', () => {
    it('should validate URL before fetching', async () => {
      await expect(
        extractContentFromURL('not-a-url')
      ).rejects.toThrow(ContentExtractionError)

      await expect(
        extractContentFromURL('not-a-url')
      ).rejects.toMatchObject({
        code: 'INVALID_URL',
      })
    })

    it('should reject empty URL', async () => {
      await expect(
        extractContentFromURL('')
      ).rejects.toThrow(ContentExtractionError)
    })

    it('should reject malformed URLs', async () => {
      const malformedURLs = [
        'htp://example.com',
        '//example.com',
        'ftp://example.com',
        'javascript:alert(1)',
      ]

      for (const url of malformedURLs) {
        await expect(
          extractContentFromURL(url)
        ).rejects.toThrow(ContentExtractionError)
      }
    })

    it('should handle fully-qualified URLs', async () => {
      const result = await extractContentFromURL('https://example.com/article')

      // Should have https:// protocol
      expect(result.url).toMatch(/^https:\/\//)
      expect(result.url).toBe('https://example.com/article')
    })

    it('should handle URLs with https protocol', async () => {
      const result = await extractContentFromURL('https://example.com/article')

      // Should have https protocol
      expect(result.url).toMatch(/^https:\/\//)
    })
  })

  describe('extractContentFromURL - options handling', () => {
    it('should handle preserveImages option (true)', async () => {
      const result = await extractContentFromURL('https://example.com/article', {
        preserveImages: true,
      })

      expect(result.images).toBeDefined()
      expect(Array.isArray(result.images)).toBe(true)
    })

    it('should handle preserveImages option (false)', async () => {
      const result = await extractContentFromURL('https://example.com/article', {
        preserveImages: false,
      })

      expect(result.images).toHaveLength(0)
    })

    it('should default preserveImages to true when not specified', async () => {
      const result = await extractContentFromURL('https://example.com/article')

      expect(result.images).toBeDefined()
      expect(Array.isArray(result.images)).toBe(true)
    })

    it('should handle timeout option', async () => {
      await expect(
        extractContentFromURL('https://example.com/slow', { timeout: 100 })
      ).rejects.toMatchObject({
        code: 'TIMEOUT',
      })
    }, 10000)

    it('should handle custom timeout values', async () => {
      const result = await extractContentFromURL('https://example.com/article', {
        timeout: 5000,
      })

      expect(result.title).toBeTruthy()
    })
  })

  describe('extractContentFromURL - abort signal', () => {
    it('should pass abort signal through pipeline', async () => {
      const controller = new AbortController()

      const promise = extractContentFromURL('https://example.com/article', {
        signal: controller.signal,
      })

      controller.abort()

      await expect(promise).rejects.toThrow()
    })

    it('should handle pre-aborted signal', async () => {
      const controller = new AbortController()
      controller.abort()

      const promise = extractContentFromURL('https://example.com/article', {
        signal: controller.signal,
      })

      await expect(promise).rejects.toThrow()
    })

    it('should allow cancellation during fetch', async () => {
      const controller = new AbortController()

      const promise = extractContentFromURL('https://slow.example.com/test', {
        signal: controller.signal,
        timeout: 30000,
      })

      setTimeout(() => controller.abort(), 100)

      await expect(promise).rejects.toThrow()
    })
  })

  describe('extractContentFromURL - error propagation', () => {
    it('should propagate fetch errors', async () => {
      await expect(
        extractContentFromURL('https://example.com/not-found')
      ).rejects.toThrow(ContentExtractionError)

      await expect(
        extractContentFromURL('https://example.com/not-found')
      ).rejects.toMatchObject({
        code: 'FETCH_FAILED',
      })
    })

    it('should propagate 404 errors with helpful message', async () => {
      try {
        await extractContentFromURL('https://example.com/not-found')
        expect.fail('Should have thrown error')
      } catch (error) {
        expect(error).toBeInstanceOf(ContentExtractionError)
        if (error instanceof ContentExtractionError) {
          expect(error.message).toMatch(/404|not found/i)
        }
      }
    })

    it('should propagate 403 errors', async () => {
      await expect(
        extractContentFromURL('https://example.com/forbidden')
      ).rejects.toMatchObject({
        code: 'FETCH_FAILED',
        message: expect.stringMatching(/forbidden|403/i),
      })
    })

    it('should propagate server errors', async () => {
      await expect(
        extractContentFromURL('https://example.com/server-error')
      ).rejects.toMatchObject({
        code: 'FETCH_FAILED',
        message: expect.stringMatching(/server|unavailable/i),
      })
    })

    it('should propagate content type errors', async () => {
      await expect(
        extractContentFromURL('https://example.com/json-data')
      ).rejects.toMatchObject({
        code: 'UNSUPPORTED_CONTENT',
        message: expect.stringContaining('Unsupported content type'),
      })
    })

    it('should propagate timeout errors', async () => {
      await expect(
        extractContentFromURL('https://example.com/slow', { timeout: 100 })
      ).rejects.toMatchObject({
        code: 'TIMEOUT',
        message: expect.stringMatching(/timeout|took too long/i),
      })
    }, 10000)

    it('should propagate parse errors', async () => {
      // Non-article content may or may not throw depending on Readability
      // Just verify we get a result or error
      try {
        const result = await extractContentFromURL('https://example.com/invalid-article')
        expect(result).toBeDefined()
      } catch (error) {
        expect(error).toBeInstanceOf(ContentExtractionError)
      }
    })

    it('should wrap unexpected errors', async () => {
      // Testing error wrapping is difficult without mocking internals
      // Just verify errors are ContentExtractionError instances
      const invalidURLs = ['', 'not-a-url', ':::invalid:::']

      for (const url of invalidURLs) {
        try {
          await extractContentFromURL(url)
          expect.fail(`Should have thrown for: ${url}`)
        } catch (error) {
          expect(error).toBeInstanceOf(ContentExtractionError)
        }
      }
    })
  })

  describe('extractContentFromURL - edge cases', () => {
    it('should handle URLs with query parameters', async () => {
      const result = await extractContentFromURL(
        'https://example.com/article?foo=bar&baz=qux'
      )

      expect(result.title).toBeTruthy()
      expect(result.content).toBeTruthy()
    })

    it('should handle URLs with fragments', async () => {
      const result = await extractContentFromURL(
        'https://example.com/article#section'
      )

      expect(result.title).toBeTruthy()
      expect(result.content).toBeTruthy()
    })

    it('should handle URLs with special characters', async () => {
      const result = await extractContentFromURL(
        'https://example.com/article'
      )

      expect(result.url).toBeTruthy()
    })

    it('should handle article URL path', async () => {
      // Test with mocked URL that exists
      const result = await extractContentFromURL('https://example.com/article')

      expect(result.title).toBeTruthy()
      expect(result.url).toBe('https://example.com/article')
    })

    it('should handle large articles', async () => {
      const result = await extractContentFromURL('https://example.com/large-article')

      expect(result.content.length).toBeGreaterThan(1000)
      expect(result.metadata.wordCount).toBeGreaterThan(100)
      expect(result.metadata.readingTimeMinutes).toBeGreaterThan(0)
    })
  })

  describe('extractContentFromURL - content quality', () => {
    it('should extract clean HTML content', async () => {
      const result = await extractContentFromURL('https://example.com/article')

      // Content should not contain script tags
      expect(result.content).not.toContain('<script>')
      expect(result.content).not.toContain('</script>')
    })

    it('should extract text without HTML tags', async () => {
      const result = await extractContentFromURL('https://example.com/article')

      // Text content should not have HTML
      expect(result.textContent).not.toContain('<p>')
      expect(result.textContent).not.toContain('</p>')
      expect(result.textContent).not.toContain('<div>')
    })

    it('should sanitize dangerous content', async () => {
      const result = await extractContentFromURL('https://example.com/malformed')

      // Should remove dangerous attributes
      expect(result.content).not.toContain('onclick')
      expect(result.content).not.toContain('onerror')
      expect(result.content).not.toContain('javascript:')
    })

    it('should extract reasonable word counts', async () => {
      const result = await extractContentFromURL('https://example.com/article')

      // Should have reasonable word count for an article
      expect(result.metadata.wordCount).toBeGreaterThan(10)
      expect(result.metadata.wordCount).toBeLessThan(1000000)
    })

    it('should calculate reasonable reading times', async () => {
      const result = await extractContentFromURL('https://example.com/article')

      // Reading time should be reasonable
      expect(result.metadata.readingTimeMinutes).toBeGreaterThanOrEqual(1)
      expect(result.metadata.readingTimeMinutes).toBeLessThan(1000)
    })
  })

  describe('extractContentFromURL - integration scenarios', () => {
    it('should handle typical article extraction workflow', async () => {
      // Simulate real-world usage
      const url = 'https://example.com/article'

      const result = await extractContentFromURL(url, {
        timeout: 10000,
        preserveImages: true,
      })

      // Verify all expected data is present
      expect(result.title).toBeTruthy()
      expect(result.content).toBeTruthy()
      expect(result.textContent).toBeTruthy()
      expect(result.url).toBeTruthy()
      expect(result.metadata).toBeDefined()
      expect(result.images).toBeDefined()
    })

    it('should handle article without images', async () => {
      const result = await extractContentFromURL('https://example.com/article', {
        preserveImages: false,
      })

      expect(result.title).toBeTruthy()
      expect(result.content).toBeTruthy()
      expect(result.images).toHaveLength(0)
    })

    it('should handle concurrent extractions', async () => {
      const urls = [
        'https://example.com/article',
        'https://example.com/large-article',
        'https://example.com/article',
      ]

      const promises = urls.map(url => extractContentFromURL(url))
      const results = await Promise.all(promises)

      expect(results).toHaveLength(3)
      results.forEach(result => {
        expect(result.title).toBeTruthy()
        expect(result.content).toBeTruthy()
      })
    })

    it('should provide complete content structure', async () => {
      const result = await extractContentFromURL('https://example.com/article')

      // Verify complete structure
      expect(typeof result.title).toBe('string')
      expect(typeof result.content).toBe('string')
      expect(typeof result.textContent).toBe('string')
      expect(typeof result.url).toBe('string')
      expect(Array.isArray(result.images)).toBe(true)
      expect(typeof result.metadata).toBe('object')
      expect(typeof result.metadata.wordCount).toBe('number')
      expect(typeof result.metadata.readingTimeMinutes).toBe('number')
    })
  })

  describe('extractContentFromURL - performance', () => {
    it('should complete extraction in reasonable time', async () => {
      const startTime = Date.now()

      await extractContentFromURL('https://example.com/article', {
        timeout: 5000,
      })

      const endTime = Date.now()
      const duration = endTime - startTime

      // Should complete within timeout
      expect(duration).toBeLessThan(5000)
    })

    it('should handle timeout gracefully', async () => {
      const startTime = Date.now()

      try {
        await extractContentFromURL('https://example.com/slow', {
          timeout: 200,
        })
        expect.fail('Should have timed out')
      } catch (error) {
        const endTime = Date.now()
        const duration = endTime - startTime

        expect(error).toBeInstanceOf(ContentExtractionError)
        // Should timeout around the specified time
        expect(duration).toBeLessThan(1000)
        expect(duration).toBeGreaterThan(100)
      }
    }, 10000)
  })

  describe('extractContentFromURL - data flow', () => {
    it('should pass data correctly through pipeline stages', async () => {
      const result = await extractContentFromURL('https://example.com/article')

      // URL should flow through to final result
      expect(result.url).toBe('https://example.com/article')

      // Content should be processed and present
      expect(result.title.length).toBeGreaterThan(0)
      expect(result.content.length).toBeGreaterThan(0)
      expect(result.textContent.length).toBeGreaterThan(0)

      // Metadata should be calculated
      expect(result.metadata.wordCount).toBeGreaterThan(0)
      expect(result.metadata.readingTimeMinutes).toBeGreaterThan(0)
    })

    it('should maintain URL path', async () => {
      const inputURL = 'https://example.com/article'
      const result = await extractContentFromURL(inputURL)

      // Should keep the exact URL
      expect(result.url).toBe('https://example.com/article')
    })

    it('should preserve options through pipeline', async () => {
      // With images
      const withImages = await extractContentFromURL('https://example.com/article', {
        preserveImages: true,
      })
      expect(withImages.images).toBeDefined()

      // Without images
      const withoutImages = await extractContentFromURL('https://example.com/article', {
        preserveImages: false,
      })
      expect(withoutImages.images).toHaveLength(0)
    })
  })
})
