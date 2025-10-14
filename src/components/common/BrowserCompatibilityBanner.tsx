import { useState, useEffect } from 'react'
import {
  detectBrowser,
  isBrowserSupported,
  getCompatibilityRecommendations,
  formatBrowserInfo,
  type BrowserInfo,
} from '@/lib/chrome-ai'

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
}

/**
 * Banner component that displays browser compatibility information and recommendations
 * Automatically detects browser and shows appropriate messages
 */
export const BrowserCompatibilityBanner = ({
  compact = false,
  alwaysShow = false,
  title,
}: BrowserCompatibilityBannerProps) => {
  const [browser, setBrowser] = useState<BrowserInfo | null>(null)
  const [isSupported, setIsSupported] = useState(false)

  useEffect(() => {
    const browserInfo = detectBrowser()
    setBrowser(browserInfo)
    setIsSupported(isBrowserSupported())
  }, [])

  // Don't render until browser is detected
  if (!browser) {
    return null
  }

  // Don't show if browser is supported and alwaysShow is false
  if (isSupported && !alwaysShow) {
    return null
  }

  const recommendations = getCompatibilityRecommendations()

  if (compact) {
    return <CompactBanner browser={browser} isSupported={isSupported} title={title} />
  }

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

      {/* Recommendations */}
      <div className="space-y-3">
        {recommendations.map((rec, index) => (
          <RecommendationCard key={index} recommendation={rec} />
        ))}
      </div>

      {/* Help Link */}
      <div className="mt-4 border-t border-yellow-300 pt-4">
        <a
          href="https://developer.chrome.com/docs/ai/built-in-apis"
          target="_blank"
          rel="noopener noreferrer"
          className="text-sm font-semibold text-yellow-900 hover:underline"
        >
          View Official Setup Guide →
        </a>
      </div>
    </div>
  )
}

const CompactBanner = ({
  browser,
  isSupported,
  title,
}: {
  browser: BrowserInfo
  isSupported: boolean
  title?: string
}) => {
  const [isExpanded, setIsExpanded] = useState(false)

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
        <button
          onClick={() => setIsExpanded(!isExpanded)}
          className="rounded-lg border border-yellow-400 bg-white px-3 py-1.5 text-xs font-semibold text-yellow-900 hover:bg-yellow-100"
        >
          {isExpanded ? 'Hide Details' : 'Show Details'}
        </button>
      </div>

      {isExpanded && (
        <div className="mt-4 space-y-3 border-t border-yellow-300 pt-4">
          {getCompatibilityRecommendations().map((rec, index) => (
            <RecommendationCard key={index} recommendation={rec} compact />
          ))}
        </div>
      )}
    </div>
  )
}

interface RecommendationCardProps {
  recommendation: {
    title: string
    description: string
    action?: { text: string; url: string }
    steps?: string[]
  }
  compact?: boolean
}

const RecommendationCard = ({ recommendation, compact = false }: RecommendationCardProps) => {
  return (
    <div className="rounded-lg border border-yellow-300 bg-white p-3">
      <h4 className={`font-semibold text-yellow-900 ${compact ? 'text-sm' : 'text-base'}`}>
        {recommendation.title}
      </h4>
      <p className={`mt-1 text-yellow-800 ${compact ? 'text-xs' : 'text-sm'}`}>
        {recommendation.description}
      </p>

      {recommendation.action && (
        <a
          href={recommendation.action.url}
          target="_blank"
          rel="noopener noreferrer"
          className={`mt-2 inline-block font-semibold text-yellow-900 hover:underline ${compact ? 'text-xs' : 'text-sm'}`}
        >
          {recommendation.action.text} →
        </a>
      )}

      {recommendation.steps && (
        <ol className={`mt-2 space-y-1 ${compact ? 'text-xs' : 'text-sm'}`}>
          {recommendation.steps.map((step, i) => (
            <li key={i} className="flex gap-2 text-yellow-800">
              <span className="font-semibold">{i + 1}.</span>
              <span>{step}</span>
            </li>
          ))}
        </ol>
      )}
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
