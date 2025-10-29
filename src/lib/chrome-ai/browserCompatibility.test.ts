import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import {
  detectBrowser,
  isBrowserSupported,
  getCompatibilityIssues,
  getCompatibilityRecommendations,
  compareVersions,
  formatBrowserInfo,
  CHROME_AI_REQUIREMENTS,
} from './browserCompatibility'

describe('browserCompatibility', () => {
  let originalNavigator: Navigator

  beforeEach(() => {
    originalNavigator = globalThis.navigator
  })

  afterEach(() => {
    globalThis.navigator = originalNavigator
  })

  const mockNavigator = (
    userAgent: string,
    userAgentData?: {
      brands?: Array<{ brand: string; version: string }>
      mobile?: boolean
      platform?: string
    }
  ) => {
    Object.defineProperty(globalThis, 'navigator', {
      value: {
        userAgent,
        userAgentData,
      },
      writable: true,
      configurable: true,
    })
  }

  describe('compareVersions', () => {
    it('should return true when version equals minimum', () => {
      expect(compareVersions(130, 130)).toBe(true)
    })

    it('should return true when version exceeds minimum', () => {
      expect(compareVersions(131, 130)).toBe(true)
      expect(compareVersions(145, 130)).toBe(true)
      expect(compareVersions(200, 130)).toBe(true)
    })

    it('should return false when version is below minimum', () => {
      expect(compareVersions(129, 130)).toBe(false)
      expect(compareVersions(100, 130)).toBe(false)
      expect(compareVersions(1, 130)).toBe(false)
    })

    it('should return false when version is null', () => {
      expect(compareVersions(null, 130)).toBe(false)
    })

    it('should handle large version numbers', () => {
      expect(compareVersions(999, 130)).toBe(true)
      expect(compareVersions(1000, 999)).toBe(true)
    })

    it('should handle zero values', () => {
      expect(compareVersions(0, 130)).toBe(false)
      expect(compareVersions(130, 0)).toBe(true)
    })
  })

  describe('detectBrowser - Chrome detection', () => {
    it('should detect Chrome stable', () => {
      mockNavigator(
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36'
      )

      const browser = detectBrowser()

      expect(browser.name).toBe('chrome')
      expect(browser.version).toBe(130)
      expect(browser.isChrome).toBe(true)
      expect(browser.channel).toBe('stable')
    })

    it('should detect Chrome Canary', () => {
      mockNavigator(
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/145.0.0.0 Safari/537.36 Canary'
      )

      const browser = detectBrowser()

      expect(browser.name).toBe('chrome')
      expect(browser.isChrome).toBe(true)
      expect(browser.channel).toBe('canary')
    })

    it('should detect Chrome Dev', () => {
      mockNavigator(
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/145.0.0.0 Safari/537.36 Dev'
      )

      const browser = detectBrowser()

      expect(browser.channel).toBe('dev')
    })

    it('should detect Chrome Beta', () => {
      mockNavigator(
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/145.0.0.0 Safari/537.36 Beta'
      )

      const browser = detectBrowser()

      expect(browser.channel).toBe('beta')
    })

    it('should extract version number correctly', () => {
      const versions = [
        { ua: 'Chrome/100.0.0.0', expected: 100 },
        { ua: 'Chrome/130.0.0.0', expected: 130 },
        { ua: 'Chrome/145.0.0.0', expected: 145 },
      ]

      versions.forEach(({ ua, expected }) => {
        mockNavigator(`Mozilla/5.0 ... ${ua} Safari/537.36`)
        const browser = detectBrowser()
        expect(browser.version).toBe(expected)
      })
    })

    it('should handle high version numbers as unknown channel', () => {
      mockNavigator('Mozilla/5.0 ... Chrome/999.0.0.0 Safari/537.36')

      const browser = detectBrowser()

      expect(browser.isChrome).toBe(true)
      expect(browser.channel).toBe('unknown')
    })
  })

  describe('detectBrowser - Edge exclusion', () => {
    it('should not detect Edge as Chrome', () => {
      mockNavigator(
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36 Edg/130.0.0.0'
      )

      const browser = detectBrowser()

      expect(browser.isChrome).toBe(false)
      expect(browser.name).not.toBe('chrome')
    })

    it('should detect Edge-specific user agent', () => {
      mockNavigator(
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36 Edg/130.0.2849.68'
      )

      const browser = detectBrowser()

      expect(browser.isChrome).toBe(false)
    })
  })

  describe('detectBrowser - other browsers', () => {
    it('should detect Firefox', () => {
      mockNavigator('Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:120.0) Gecko/20100101 Firefox/120.0')

      const browser = detectBrowser()

      expect(browser.isChrome).toBe(false)
      expect(browser.name).not.toBe('chrome')
    })

    it('should detect Safari', () => {
      mockNavigator(
        'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15'
      )

      const browser = detectBrowser()

      expect(browser.isChrome).toBe(false)
    })

    it('should handle unknown browsers', () => {
      mockNavigator('Mozilla/5.0 UnknownBrowser/1.0')

      const browser = detectBrowser()

      expect(browser.name).toBe('unknown')
      expect(browser.isChrome).toBe(false)
      expect(browser.version).toBeNull()
    })
  })

  describe('detectBrowser - userAgentData API', () => {
    it('should use userAgentData when available', () => {
      mockNavigator('Mozilla/5.0 Chrome/145.0.0.0', {
        brands: [
          { brand: 'Chromium', version: '145' },
          { brand: 'Google Chrome', version: '145' },
        ],
        mobile: false,
        platform: 'Windows',
      })

      const browser = detectBrowser()

      expect(browser.isChrome).toBe(true)
    })

    it('should detect Canary from userAgentData', () => {
      mockNavigator(
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/145.0.0.0 Safari/537.36',
        {
          brands: [
            { brand: 'Chromium', version: '145' },
            { brand: 'Google Chrome Canary', version: '145' },
          ],
        }
      )

      const browser = detectBrowser()

      expect(browser.channel).toBe('canary')
    })

    it('should detect Dev from userAgentData', () => {
      mockNavigator(
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/145.0.0.0 Safari/537.36',
        {
          brands: [{ brand: 'Google Chrome Dev', version: '145' }],
        }
      )

      const browser = detectBrowser()

      expect(browser.channel).toBe('dev')
    })

    it('should detect Beta from userAgentData', () => {
      mockNavigator(
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/144.0.0.0 Safari/537.36',
        {
          brands: [{ brand: 'Google Chrome Beta', version: '144' }],
        }
      )

      const browser = detectBrowser()

      expect(browser.channel).toBe('beta')
    })
  })

  describe('detectBrowser - missing navigator', () => {
    it('should handle missing navigator gracefully', () => {
      // @ts-expect-error - intentionally testing undefined
      global.navigator = undefined

      const browser = detectBrowser()

      expect(browser.name).toBe('unknown')
      expect(browser.isChrome).toBe(false)
      expect(browser.isSupported).toBe(false)
      expect(browser.version).toBeNull()
    })

    it('should return safe default values', () => {
      // @ts-expect-error - intentionally testing undefined
      global.navigator = undefined

      const browser = detectBrowser()

      expect(browser).toMatchObject({
        name: 'unknown',
        version: null,
        channel: 'unknown',
        isChrome: false,
        isSupported: false,
        meetsMinimumVersion: false,
      })
    })
  })

  describe('isBrowserSupported', () => {
    it('should return true for supported Chrome version', () => {
      mockNavigator('Mozilla/5.0 ... Chrome/130.0.0.0 Safari/537.36')

      expect(isBrowserSupported()).toBe(true)
    })

    it('should return true for higher Chrome versions', () => {
      mockNavigator('Mozilla/5.0 ... Chrome/145.0.0.0 Safari/537.36')

      expect(isBrowserSupported()).toBe(true)
    })

    it('should return false for unsupported Chrome version', () => {
      mockNavigator('Mozilla/5.0 ... Chrome/100.0.0.0 Safari/537.36')

      expect(isBrowserSupported()).toBe(false)
    })

    it('should return false for Chrome version just below minimum', () => {
      mockNavigator('Mozilla/5.0 ... Chrome/129.0.0.0 Safari/537.36')

      expect(isBrowserSupported()).toBe(false)
    })

    it('should return false for non-Chrome browsers', () => {
      mockNavigator('Mozilla/5.0 ... Firefox/120.0')

      expect(isBrowserSupported()).toBe(false)
    })

    it('should return false for Edge', () => {
      mockNavigator('Mozilla/5.0 ... Chrome/130.0.0.0 ... Edg/130.0.0.0')

      expect(isBrowserSupported()).toBe(false)
    })
  })

  describe('getCompatibilityIssues', () => {
    it('should return issue for non-Chrome browser', () => {
      mockNavigator('Mozilla/5.0 ... Firefox/120.0')

      const issues = getCompatibilityIssues()

      expect(issues.length).toBeGreaterThan(0)
      expect(issues[0]).toMatch(/chrome.*required/i)
    })

    it('should return issue for old Chrome version', () => {
      mockNavigator('Mozilla/5.0 ... Chrome/100.0.0.0 Safari/537.36')

      const issues = getCompatibilityIssues()

      expect(issues).toEqual(
        expect.arrayContaining([expect.stringMatching(/chrome 100/i)])
      )
      expect(issues).toEqual(
        expect.arrayContaining([expect.stringMatching(/130/i)])
      )
    })

    it('should suggest Canary/Dev for stable channel', () => {
      mockNavigator('Mozilla/5.0 ... Chrome/130.0.0.0 Safari/537.36')

      const issues = getCompatibilityIssues()

      expect(issues).toEqual(
        expect.arrayContaining([
          expect.stringMatching(/canary|dev/i),
        ])
      )
    })

    it('should return empty array for Canary with good version', () => {
      mockNavigator('Mozilla/5.0 ... Chrome/145.0.0.0 Safari/537.36 Canary')

      const issues = getCompatibilityIssues()

      expect(issues).toHaveLength(0)
    })

    it('should return empty array for Dev with good version', () => {
      mockNavigator('Mozilla/5.0 ... Chrome/145.0.0.0 Safari/537.36 Dev')

      const issues = getCompatibilityIssues()

      expect(issues).toHaveLength(0)
    })

    it('should return multiple issues for very old Chrome', () => {
      mockNavigator('Mozilla/5.0 ... Chrome/90.0.0.0 Safari/537.36')

      const issues = getCompatibilityIssues()

      expect(issues.length).toBeGreaterThan(0)
    })
  })

  describe('getCompatibilityRecommendations', () => {
    it('should recommend installing Chrome for non-Chrome browser', () => {
      mockNavigator('Mozilla/5.0 ... Firefox/120.0')

      const recommendations = getCompatibilityRecommendations()

      expect(recommendations).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            title: expect.stringMatching(/install.*chrome/i),
          }),
        ])
      )
    })

    it('should include download URL for Chrome', () => {
      mockNavigator('Mozilla/5.0 ... Firefox/120.0')

      const recommendations = getCompatibilityRecommendations()

      const chromeRec = recommendations.find(r =>
        r.title.toLowerCase().includes('chrome')
      )
      expect(chromeRec).toBeDefined()
      if (chromeRec?.action) {
        expect(chromeRec.action.url).toContain('chrome')
      }
    })

    it('should recommend upgrading for old Chrome', () => {
      mockNavigator('Mozilla/5.0 ... Chrome/100.0.0.0 Safari/537.36')

      const recommendations = getCompatibilityRecommendations()

      expect(recommendations).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            title: expect.stringMatching(/upgrade/i),
          }),
        ])
      )
    })

    it('should include flag setup instructions for supported browsers', () => {
      mockNavigator('Mozilla/5.0 ... Chrome/145.0.0.0 Safari/537.36 Canary')

      const recommendations = getCompatibilityRecommendations()

      expect(recommendations).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            title: expect.stringMatching(/flag/i),
            steps: expect.arrayContaining([
              expect.stringMatching(/chrome:\/\/flags/i),
            ]),
          }),
        ])
      )
    })

    it('should include model download instructions', () => {
      mockNavigator('Mozilla/5.0 ... Chrome/145.0.0.0 Safari/537.36 Canary')

      const recommendations = getCompatibilityRecommendations()

      expect(recommendations).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            title: expect.stringMatching(/model/i),
            steps: expect.arrayContaining([
              expect.stringMatching(/chrome:\/\/components/i),
            ]),
          }),
        ])
      )
    })

    it('should return non-empty recommendations for any browser', () => {
      const browsers = [
        'Mozilla/5.0 ... Firefox/120.0',
        'Mozilla/5.0 ... Chrome/100.0.0.0 Safari/537.36',
        'Mozilla/5.0 ... Chrome/145.0.0.0 Safari/537.36 Canary',
      ]

      browsers.forEach(ua => {
        mockNavigator(ua)
        const recommendations = getCompatibilityRecommendations()
        expect(recommendations.length).toBeGreaterThan(0)
      })
    })
  })

  describe('formatBrowserInfo', () => {
    it('should format Chrome browser info', () => {
      const browser = {
        name: 'chrome',
        version: 145,
        channel: 'canary' as const,
        userAgent: '',
        isChrome: true,
        isSupported: true,
        meetsMinimumVersion: true,
      }

      const formatted = formatBrowserInfo(browser)

      expect(formatted).toBe('Chrome 145 (Canary)')
    })

    it('should format Chrome stable', () => {
      const browser = {
        name: 'chrome',
        version: 130,
        channel: 'stable' as const,
        userAgent: '',
        isChrome: true,
        isSupported: true,
        meetsMinimumVersion: true,
      }

      const formatted = formatBrowserInfo(browser)

      expect(formatted).toBe('Chrome 130 (Stable)')
    })

    it('should format Chrome dev', () => {
      const browser = {
        name: 'chrome',
        version: 145,
        channel: 'dev' as const,
        userAgent: '',
        isChrome: true,
        isSupported: true,
        meetsMinimumVersion: true,
      }

      const formatted = formatBrowserInfo(browser)

      expect(formatted).toBe('Chrome 145 (Dev)')
    })

    it('should format Chrome beta', () => {
      const browser = {
        name: 'chrome',
        version: 144,
        channel: 'beta' as const,
        userAgent: '',
        isChrome: true,
        isSupported: true,
        meetsMinimumVersion: true,
      }

      const formatted = formatBrowserInfo(browser)

      expect(formatted).toBe('Chrome 144 (Beta)')
    })

    it('should format non-Chrome browser', () => {
      const browser = {
        name: 'unknown',
        version: null,
        channel: 'unknown' as const,
        userAgent: '',
        isChrome: false,
        isSupported: false,
        meetsMinimumVersion: false,
      }

      const formatted = formatBrowserInfo(browser)

      expect(formatted).toMatch(/non-chrome/i)
    })

    it('should capitalize channel names', () => {
      const channels: Array<'canary' | 'dev' | 'beta' | 'stable'> = [
        'canary',
        'dev',
        'beta',
        'stable',
      ]

      channels.forEach(channel => {
        const browser = {
          name: 'chrome',
          version: 145,
          channel,
          userAgent: '',
          isChrome: true,
          isSupported: true,
          meetsMinimumVersion: true,
        }

        const formatted = formatBrowserInfo(browser)
        expect(formatted).toMatch(
          new RegExp(channel.charAt(0).toUpperCase() + channel.slice(1))
        )
      })
    })
  })

  describe('CHROME_AI_REQUIREMENTS constant', () => {
    it('should have correct minimum version', () => {
      expect(CHROME_AI_REQUIREMENTS.minimumChromeVersion).toBe(130)
    })

    it('should include required channels', () => {
      expect(CHROME_AI_REQUIREMENTS.recommendedChannels).toContain('canary')
      expect(CHROME_AI_REQUIREMENTS.recommendedChannels).toContain('dev')
      // Note: 'beta' is intentionally not included in recommended channels
      expect(CHROME_AI_REQUIREMENTS.recommendedChannels).toHaveLength(2)
    })

    it('should have all required flags', () => {
      expect(CHROME_AI_REQUIREMENTS.requiredFlags).toHaveLength(4)
    })

    it('should include specific required flags', () => {
      const flagNames = CHROME_AI_REQUIREMENTS.requiredFlags.map(f => f.name)

      expect(flagNames).toContain('optimization-guide-on-device-model')
      expect(flagNames).toContain('prompt-api-for-gemini-nano')
    })

    it('should have flag descriptions', () => {
      CHROME_AI_REQUIREMENTS.requiredFlags.forEach(flag => {
        expect(flag.name).toBeTruthy()
        expect(flag.value).toBeTruthy()
        expect(flag.description).toBeTruthy()
      })
    })
  })
})
