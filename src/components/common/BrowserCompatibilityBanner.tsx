import { useEffect, useState } from 'react'
import { detectBrowser, isBrowserSupported, formatBrowserInfo, type BrowserInfo } from '@/lib/chrome-ai'

interface BrowserCompatibilityBannerProps {
  /**
   * Show compact version of the banner
   * @default false
   */
  compact?: boolean

  /**
   * Show even if browser is supported (useful for setup instructions)
   * @default false
   */
  alwaysShow?: boolean

  /**
   * Custom title for the banner
   */
  title?: string

  /**
   * Allow the banner to be dismissed
   * @default true
   */
  dismissible?: boolean

  /**
   * localStorage key for persisting dismissed state
   * @default 'browser-compatibility-banner-dismissed'
   */
  storageKey?: string
}

/**
 * Banner component that displays browser compatibility information and recommendations
 * Automatically detects browser and shows appropriate messages
 */
export const BrowserCompatibilityBanner = ({
  compact = false,
  alwaysShow = false,
  title,
  dismissible = true,
  storageKey = 'browser-compatibility-banner-dismissed',
}: BrowserCompatibilityBannerProps) => {
  const [browser, setBrowser] = useState<BrowserInfo | null>(null)
  const [isSupported, setIsSupported] = useState(false)
  const [isDismissed, setIsDismissed] = useState(false)

  useEffect(() => {
    const browserInfo = detectBrowser()
    setBrowser(browserInfo)
    setIsSupported(isBrowserSupported())

    // Check if banner was previously dismissed
    if (dismissible && typeof window !== 'undefined') {
      const dismissed = localStorage.getItem(storageKey)
      setIsDismissed(dismissed === 'true')
    }
  }, [dismissible, storageKey])

  const handleDismiss = () => {
    if (typeof window !== 'undefined') {
      localStorage.setItem(storageKey, 'true')
      setIsDismissed(true)
    }
  }

  const handleRestore = () => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem(storageKey)
      setIsDismissed(false)
    }
  }

  // Don't render until browser is detected
  if (!browser) {
    return null
  }

  // Don't show if browser is supported and alwaysShow is false
  if (isSupported && !alwaysShow) {
    return null
  }

<<<<<<< HEAD
  // Show minimized restore button if dismissed
  if (isDismissed && dismissible) {
    return (
      <div className="rounded-lg border border-yellow-300 bg-yellow-50 p-2">
        <div className="flex items-center justify-between">
          <span className="text-xs text-yellow-800">Browser compatibility notice hidden</span>
          <button
            onClick={handleRestore}
            className="text-xs font-semibold text-yellow-900 hover:underline"
          >
            Show
          </button>
        </div>
      </div>
    )
  }

  const recommendations = getCompatibilityRecommendations()

=======
>>>>>>> main
  if (compact) {
    return (
      <CompactBanner
        browser={browser}
        isSupported={isSupported}
        title={title}
        dismissible={dismissible}
        onDismiss={handleDismiss}
      />
    )
  }

  const tips = isSupported
    ? [
        'Open Chrome settings and ensure built-in AI features are switched on.',
        'If you are on a managed device, ask your IT administrator to enable Chrome’s built-in AI.',
        'After turning on the feature, give Chrome a moment to finish preparing the on-device model, then refresh Synapse.',
      ]
    : [
        'Update Chrome to the latest version from Settings → About Chrome.',
        'The built-in AI features roll out gradually—use Chrome Dev or Canary if your stable build does not offer them yet.',
        'Once the feature is available, enable it in Chrome settings and reopen Synapse.',
      ]

  return (
    <div className="rounded-lg border-2 border-yellow-300 bg-yellow-50 p-6">
      {/* Header */}
      <div className="mb-4 flex items-start gap-3">
        <span className="text-2xl">⚠️</span>
        <div className="flex-1">
          <h3 className="text-lg font-bold text-yellow-900">
            {title || (isSupported ? 'Setup Required' : 'Browser Not Supported')}
          </h3>
          <p className="mt-1 text-sm text-yellow-800">
            {isSupported
              ? 'Your browser is compatible, but additional setup is required.'
              : 'Chrome AI APIs require specific browser configuration.'}
          </p>
        </div>
        {dismissible && (
          <button
            onClick={handleDismiss}
            className="rounded-lg p-1 text-yellow-600 hover:bg-yellow-100 hover:text-yellow-900"
            aria-label="Dismiss banner"
          >
            <svg
              className="h-5 w-5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        )}
      </div>

      {/* Current Browser Info */}
      <div className="mb-4 rounded-lg border border-yellow-300 bg-white p-3">
        <div className="flex items-center justify-between text-sm">
          <span className="font-semibold text-yellow-900">Detected Browser:</span>
          <span className="text-yellow-800">{formatBrowserInfo(browser)}</span>
        </div>
        <div className="mt-2 flex items-center gap-2">
          <div
            className={`h-2.5 w-2.5 rounded-full ${isSupported ? 'bg-green-500' : 'bg-red-500'}`}
          />
          <span className="text-xs text-yellow-700">
            {isSupported ? 'Compatible version' : 'Incompatible version'}
          </span>
        </div>
      </div>

      {/* Tips */}
      <ul className="space-y-2 text-sm text-yellow-800">
        {tips.map((tip) => (
          <li key={tip} className="flex gap-2">
            <span className="mt-1 h-2 w-2 rounded-full bg-yellow-500" aria-hidden />
            <span>{tip}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

const CompactBanner = ({
  browser,
  isSupported,
  title,
  dismissible,
  onDismiss,
}: {
  browser: BrowserInfo
  isSupported: boolean
  title?: string
  dismissible?: boolean
  onDismiss?: () => void
}) => {
  return (
    <div className="rounded-lg border-2 border-yellow-300 bg-yellow-50 p-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="text-xl">⚠️</span>
          <div>
            <h4 className="font-semibold text-yellow-900">
              {title || (isSupported ? 'Setup Required' : 'Browser Not Supported')}
            </h4>
            <p className="text-xs text-yellow-700">{formatBrowserInfo(browser)}</p>
          </div>
        </div>
<<<<<<< HEAD
        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="rounded-lg border border-yellow-400 bg-white px-3 py-1.5 text-xs font-semibold text-yellow-900 hover:bg-yellow-100"
          >
            {isExpanded ? 'Hide Details' : 'Show Details'}
          </button>
          {dismissible && onDismiss && (
            <button
              onClick={onDismiss}
              className="rounded-lg p-1.5 text-yellow-600 hover:bg-yellow-100 hover:text-yellow-900"
              aria-label="Dismiss banner"
            >
              <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>
          )}
        </div>
=======
>>>>>>> main
      </div>

      <p className="mt-3 text-xs text-yellow-800">
        {isSupported
          ? 'Enable built-in AI under Chrome settings to unlock Synapse features.'
          : 'Update Chrome to a build with built-in AI enabled, then refresh Synapse.'}
      </p>
    </div>
  )
}

/**
 * Simple unsupported browser message for inline use
 */
export const UnsupportedBrowserMessage = () => {
  const [browser, setBrowser] = useState<BrowserInfo | null>(null)

  useEffect(() => {
    setBrowser(detectBrowser())
  }, [])

  if (!browser || browser.isSupported) {
    return null
  }

  return (
    <div className="rounded-lg border border-red-300 bg-red-50 p-4">
      <div className="flex items-start gap-3">
        <span className="text-xl">❌</span>
        <div>
          <h4 className="font-semibold text-red-900">Browser Not Supported</h4>
          <p className="mt-1 text-sm text-red-800">
            Chrome AI APIs require Chrome {browser.version ? `${browser.version}+` : '137+'}.
            {!browser.isChrome && ' You are not using Chrome.'}
          </p>
          <a
            href="https://www.google.com/chrome/canary/"
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2 inline-block text-sm font-semibold text-red-900 hover:underline"
          >
            Download Chrome Canary →
          </a>
        </div>
      </div>
    </div>
  )
}
