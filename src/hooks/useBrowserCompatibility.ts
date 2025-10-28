import { useEffect, useState } from 'react'
import { detectBrowser, type BrowserInfo } from '@/lib/chrome-ai/browserCompatibility'
import { detectChromeAiCapabilities, type ChromeAiCapabilities } from '@/lib/chrome-ai/capabilities'

export interface BrowserCompatibilityStatus {
  browser: BrowserInfo
  capabilities: ChromeAiCapabilities
  isFullyCompatible: boolean
  hasAnyCapability: boolean
  criticalIssues: string[]
  warnings: string[]
}

/**
 * Combined hook for browser compatibility and API capability detection
 * Re-checks when window gains focus or becomes visible
 * @returns Complete compatibility status
 */
export const useBrowserCompatibility = (): BrowserCompatibilityStatus => {
  const [status, setStatus] = useState<BrowserCompatibilityStatus>(() =>
    checkCompatibility()
  )

  useEffect(() => {
    if (typeof window === 'undefined') return

    const handleCheck = () => {
      setStatus(checkCompatibility())
    }

    // Re-check when user returns to tab or window
    window.addEventListener('focus', handleCheck)
    window.addEventListener('visibilitychange', handleCheck)

    return () => {
      window.removeEventListener('focus', handleCheck)
      window.removeEventListener('visibilitychange', handleCheck)
    }
  }, [])

  return status
}

/**
 * Performs full compatibility check
 */
function checkCompatibility(): BrowserCompatibilityStatus {
  const browser = detectBrowser()
  const capabilities = detectChromeAiCapabilities()

  const criticalIssues: string[] = []
  const warnings: string[] = []

  // Critical issues (block AI features)
  if (!browser.isChrome) {
    criticalIssues.push('Google Chrome is required for AI features')
  } else if (!browser.meetsMinimumVersion) {
    criticalIssues.push(
      `Chrome ${browser.version} detected. Chrome 130+ is required for AI features.`
    )
  }

  // Check if any AI capability is available
  // capabilities is an object with boolean properties, not status strings
  const hasAnyCapability = capabilities.available

  // Warnings (non-blocking but important)
  // Only warn about stable channel if APIs are not available
  if (browser.isChrome && browser.channel === 'stable' && !hasAnyCapability) {
    warnings.push('Chrome Canary or Dev channel recommended for best AI compatibility')
  }

  if (browser.isSupported && !hasAnyCapability) {
    warnings.push('Chrome version is sufficient but AI APIs are not available. Check flags and model download.')
  }

  // Fully compatible = browser supported AND at least one capability available
  const isFullyCompatible = browser.isSupported && hasAnyCapability

  return {
    browser,
    capabilities,
    isFullyCompatible,
    hasAnyCapability,
    criticalIssues,
    warnings,
  }
}
