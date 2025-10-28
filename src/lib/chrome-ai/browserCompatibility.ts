/**
 * Browser compatibility detection for Chrome AI Built-in APIs
 * Provides utilities to check browser support and minimum requirements
 */

/**
 * TypeScript definitions for navigator.userAgentData (experimental API)
 */
interface NavigatorUABrand {
  brand: string
  version: string
}

interface NavigatorUAData {
  brands: NavigatorUABrand[]
  mobile: boolean
  platform: string
}

declare global {
  interface Navigator {
    userAgentData?: NavigatorUAData
  }
}

export interface BrowserInfo {
  name: string
  version: number | null
  channel: 'stable' | 'beta' | 'dev' | 'canary' | 'unknown'
  userAgent: string
  isChrome: boolean
  isSupported: boolean
  meetsMinimumVersion: boolean
}

export interface CompatibilityRequirements {
  minimumChromeVersion: number
  recommendedChannels: Array<'canary' | 'dev' | 'beta'>
  requiredFlags: Array<{
    name: string
    value: string
    description: string
  }>
}

/**
 * Minimum Chrome version required for Chrome AI APIs
 * @see https://developer.chrome.com/docs/ai/built-in-apis
 */
export const CHROME_AI_REQUIREMENTS: CompatibilityRequirements = {
  minimumChromeVersion: 130,
  recommendedChannels: ['canary', 'dev'],
  requiredFlags: [
    {
      name: 'optimization-guide-on-device-model',
      value: 'Enabled BypassPerfRequirement',
      description: 'Enables on-device AI model',
    },
    {
      name: 'prompt-api-for-gemini-nano',
      value: 'Enabled',
      description: 'Enables Prompt API (Language Model)',
    },
    {
      name: 'rewriter-api',
      value: 'Enabled',
      description: 'Enables Rewriter API',
    },
    {
      name: 'translator-api',
      value: 'Enabled',
      description: 'Enables Translator API',
    },
  ],
}

/**
 * Compare two version numbers
 * @param version - Version to check
 * @param minVersion - Minimum required version
 * @returns true if version meets or exceeds minVersion
 */
export const compareVersions = (version: number | null, minVersion: number): boolean => {
  return version !== null && version >= minVersion
}

/**
 * Detect Chrome channel from user agent
 * Uses navigator.userAgentData when available for better accuracy
 * Note: Chrome Canary/Dev often don't include channel info in user agent,
 * so this detection is best-effort and may show 'unknown' for these channels
 * @returns Channel name
 */
const detectChromeChannel = (): BrowserInfo['channel'] => {
  // Try userAgentData API first (more reliable)
  if ('userAgentData' in navigator && navigator.userAgentData?.brands) {
    const brands = navigator.userAgentData.brands
    for (const brand of brands) {
      const brandName = brand.brand.toLowerCase()
      if (brandName.includes('canary')) return 'canary'
      if (brandName.includes('dev')) return 'dev'
      if (brandName.includes('beta')) return 'beta'
    }
    // If we found Chrome but no special channel identifier
    // Check if it's a high version number (likely Canary/Dev)
    if (brands.some((b) => b.brand.toLowerCase().includes('chrome'))) {
      const version = parseInt(navigator.userAgent.match(/Chrome\/(\d+)/)?.[1] || '0')
      // If version is very high (140+), it's likely Canary/Dev, not stable
      // But we can't be sure, so return 'unknown' to avoid false positives
      return version >= 140 ? 'unknown' : 'stable'
    }
  }

  // Fall back to user agent string parsing
  const userAgent = navigator.userAgent
  if (userAgent.includes('Chrome')) {
    // Check for Edg (Edge) or other Chromium browsers first
    if (userAgent.includes('Edg/') || userAgent.includes('Edge/')) {
      return 'unknown'
    }
    if (userAgent.includes('Canary')) return 'canary'
    if (userAgent.includes('Dev')) return 'dev'
    if (userAgent.includes('Beta')) return 'beta'

    // For newer Chrome versions, channel detection is unreliable
    // Return 'unknown' to avoid false channel identification
    const version = parseInt(userAgent.match(/Chrome\/(\d+)/)?.[1] || '0')
    if (version >= 140) {
      return 'unknown'
    }

    return 'stable'
  }

  return 'unknown'
}

/**
 * Detect browser information from user agent
 * @returns Browser information object
 */
export const detectBrowser = (): BrowserInfo => {
  if (typeof navigator === 'undefined') {
    return {
      name: 'unknown',
      version: null,
      channel: 'unknown',
      userAgent: '',
      isChrome: false,
      isSupported: false,
      meetsMinimumVersion: false,
    }
  }

  const userAgent = navigator.userAgent

  // Detect Chrome (exclude Edge and other Chromium browsers)
  const isEdge = userAgent.includes('Edg/') || userAgent.includes('Edge/')
  const chromeMatch = userAgent.match(/Chrome\/(\d+)/)
  const isChrome = chromeMatch !== null && !isEdge
  const version = chromeMatch ? parseInt(chromeMatch[1]) : null

  // Detect channel
  const channel = isChrome ? detectChromeChannel() : 'unknown'

  // Check if meets requirements
  const meetsMinimumVersion = compareVersions(version, CHROME_AI_REQUIREMENTS.minimumChromeVersion)
  const isSupported = isChrome && meetsMinimumVersion

  return {
    name: isChrome ? 'chrome' : 'unknown',
    version,
    channel,
    userAgent,
    isChrome,
    isSupported,
    meetsMinimumVersion,
  }
}

/**
 * Check if the current browser supports Chrome AI APIs
 * @returns true if browser meets minimum requirements
 */
export const isBrowserSupported = (): boolean => {
  const browser = detectBrowser()
  return browser.isSupported
}

/**
 * Get a list of issues preventing Chrome AI from working
 * @returns Array of issue descriptions
 */
export const getCompatibilityIssues = (): string[] => {
  const browser = detectBrowser()
  const issues: string[] = []

  if (!browser.isChrome) {
    issues.push('Chrome browser is required. Other browsers are not supported.')
  } else {
    if (!browser.meetsMinimumVersion) {
      issues.push(
        `Chrome ${browser.version} detected. Chrome ${CHROME_AI_REQUIREMENTS.minimumChromeVersion}+ is required.`
      )
    }

    if (browser.channel === 'stable') {
      issues.push(
        'Using stable Chrome. Chrome Canary or Dev channel is recommended for best compatibility.'
      )
    }
  }

  return issues
}

/**
 * Get actionable recommendations for fixing compatibility issues
 * @returns Array of recommendation objects
 */
export const getCompatibilityRecommendations = (): Array<{
  title: string
  description: string
  action?: { text: string; url: string }
  steps?: string[]
}> => {
  const browser = detectBrowser()
  const recommendations = []

  if (!browser.isChrome) {
    recommendations.push({
      title: 'Install Google Chrome',
      description:
        'Chrome AI Built-in APIs only work in Google Chrome. Chrome Canary is recommended for the latest features.',
      action: {
        text: 'Download Chrome Canary',
        url: 'https://www.google.com/chrome/canary/',
      },
    })
  } else if (!browser.meetsMinimumVersion) {
    recommendations.push({
      title: 'Upgrade Chrome',
      description: `You're using Chrome ${browser.version}. Chrome ${CHROME_AI_REQUIREMENTS.minimumChromeVersion}+ is required. Install Chrome Canary for the latest version.`,
      action: {
        text: 'Download Chrome Canary',
        url: 'https://www.google.com/chrome/canary/',
      },
    })
  } else if (browser.channel === 'stable') {
    recommendations.push({
      title: 'Switch to Chrome Canary or Dev',
      description:
        'While your Chrome version meets minimum requirements, Chrome Canary or Dev channel provides better compatibility and the latest features.',
      action: {
        text: 'Download Chrome Canary',
        url: 'https://www.google.com/chrome/canary/',
      },
      steps: [
        'Chrome Canary runs alongside regular Chrome',
        'Both can be installed at the same time',
        'Chrome Canary has a yellow icon (vs regular blue/red)',
        'Enable flags in Canary after installation',
      ],
    })
  }

  // Always include setup instructions if browser is supported
  if (browser.isSupported) {
    recommendations.push({
      title: 'Enable Chrome AI Flags',
      description: 'Configure required Chrome flags to enable AI APIs.',
      steps: [
        'Open chrome://flags in Chrome',
        ...CHROME_AI_REQUIREMENTS.requiredFlags.map(
          (flag) => `Set "${flag.name}" to "${flag.value}"`
        ),
        'Click "Relaunch" button',
        'Fully restart Chrome (close all windows + kill processes)',
      ],
    })

    recommendations.push({
      title: 'Download AI Model',
      description: 'The AI model (~2GB) needs to be downloaded.',
      steps: [
        'Open chrome://components',
        'Find "Optimization Guide On Device Model"',
        'Click "Check for update"',
        'Wait for download to complete',
        'Refresh the page',
      ],
    })
  }

  return recommendations
}

/**
 * Format browser info as a user-friendly string
 * @param browser - Browser information
 * @returns Formatted string
 */
export const formatBrowserInfo = (browser: BrowserInfo): string => {
  if (!browser.isChrome) {
    return 'Non-Chrome browser detected'
  }

  const channelName = browser.channel.charAt(0).toUpperCase() + browser.channel.slice(1)
  return `Chrome ${browser.version} (${channelName})`
}
