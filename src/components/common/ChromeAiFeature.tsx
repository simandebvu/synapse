import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useBrowserCompatibility } from '@/hooks/useBrowserCompatibility'

interface ChromeAiFeatureProps {
  /**
   * The feature content to render when compatible
   */
  children: ReactNode

  /**
   * Feature name to display in fallback messages
   * @example "Text Rewriting", "Translation", "Language Model"
   */
  featureName?: string

  /**
   * Custom fallback content to show when incompatible
   * If not provided, a default message will be shown
   */
  fallback?: ReactNode

  /**
   * If true, shows a compact inline message instead of full fallback
   * @default false
   */
  compact?: boolean

  /**
   * Specific API requirement for this feature
   * If specified, only that API needs to be available
   * If not specified, requires any Chrome AI capability
   */
  requiredApi?:
  | 'languageModel'
  | 'rewriter'
  | 'translator'
  | 'summarizer'
  | 'writer'
  | 'proofreader'
}

/**
 * Progressive enhancement wrapper for Chrome AI features
 * Shows feature content when browser is compatible, fallback when not
 * Allows browsing the app but blocks AI features on incompatible browsers
 */
export const ChromeAiFeature = ({
  children,
  featureName = 'AI Feature',
  fallback,
  compact = false,
  requiredApi,
}: ChromeAiFeatureProps) => {
  const compatibility = useBrowserCompatibility()

  // Check if required API is available (if specified)
  let apiAvailable = false
  if (requiredApi) {
    // Map requiredApi to the correct capability property
    const apiMap: Record<string, keyof typeof compatibility.capabilities> = {
      languageModel: 'prompt',
      rewriter: 'rewriter',
      translator: 'translator',
      summarizer: 'summarizer',
      writer: 'writer',
      proofreader: 'proofreader',
    }
    const capabilityKey = apiMap[requiredApi] || requiredApi
    apiAvailable = compatibility.capabilities[capabilityKey] === true
  } else {
    // If no specific API required, check if any capability is available
    apiAvailable = compatibility.hasAnyCapability
  }

  // Show feature if browser is compatible and API is available
  if (compatibility.browser.isSupported && apiAvailable) {
    return <>{children}</>
  }

  // Show custom fallback if provided
  if (fallback) {
    return <>{fallback}</>
  }

  // Show compact fallback
  if (compact) {
    return <CompactFallback featureName={featureName} compatibility={compatibility} />
  }

  // Show full fallback
  return <FullFallback featureName={featureName} compatibility={compatibility} />
}

/**
 * Compact inline fallback message
 */
const CompactFallback = ({
  featureName,
  compatibility,
}: {
  featureName: string
  compatibility: ReturnType<typeof useBrowserCompatibility>
}) => {
  return (
    <div className="rounded-lg border border-yellow-300 bg-yellow-50 p-3">
      <div className="flex items-center gap-2">
        <span className="text-sm">⚠️</span>
        <div className="flex-1">
          <p className="text-sm font-medium text-yellow-900">
            {featureName} requires Chrome AI
          </p>
          <p className="text-xs text-yellow-700">
            {!compatibility.browser.isChrome
              ? 'Chrome browser required'
              : !compatibility.browser.meetsMinimumVersion
                ? 'Chrome version too old'
                : 'Chrome AI not configured'}
          </p>
        </div>
        <Link
          to="/setup/origin-trial"
          className="text-xs font-semibold text-yellow-900 hover:underline"
        >
          Setup
        </Link>
      </div>
    </div>
  )
}

/**
 * Full fallback card with detailed information
 */
const FullFallback = ({
  featureName,
  compatibility,
}: {
  featureName: string
  compatibility: ReturnType<typeof useBrowserCompatibility>
}) => {
  const { criticalIssues, browser } = compatibility

  return (
    <div className="rounded-xl border-2 border-yellow-300 bg-yellow-50 p-6">
      {/* Header */}
      <div className="flex items-start gap-4">
        <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full bg-yellow-100">
          <span className="text-2xl">🔒</span>
        </div>
        <div className="flex-1">
          <h3 className="text-lg font-bold text-yellow-900">{featureName} Unavailable</h3>
          <p className="mt-1 text-sm text-yellow-800">
            This feature requires Chrome AI capabilities which are not currently available.
          </p>
        </div>
      </div>

      {/* Current Issues */}
      {criticalIssues.length > 0 && (
        <div className="mt-4 space-y-2 rounded-lg border border-yellow-300 bg-white p-4">
          <div className="text-sm font-semibold text-yellow-900">Current Issues:</div>
          <ul className="space-y-1">
            {criticalIssues.map((issue, index) => (
              <li key={index} className="flex items-start gap-2 text-sm text-yellow-800">
                <span className="mt-0.5">•</span>
                <span>{issue}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Browser Info */}
      <div className="mt-4 flex items-center justify-between rounded-lg border border-yellow-300 bg-white p-3 text-sm">
        <span className="font-semibold text-yellow-900">Your Browser:</span>
        <span className="text-yellow-800">
          {browser.isChrome
            ? `Chrome ${browser.version} (${browser.channel})`
            : browser.name || 'Unknown'}
        </span>
      </div>

      {/* Actions */}
      <div className="mt-6 flex flex-wrap items-center gap-3">
        <Link
          to="/setup/origin-trial"
          className="rounded-lg bg-primary-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-primary-700"
        >
          Setup Chrome AI
        </Link>
        {!browser.isSupported && (
          <Link
            to="/unsupported-browser"
            className="rounded-lg border-2 border-yellow-400 bg-white px-4 py-2 text-sm font-semibold text-yellow-900 transition hover:bg-yellow-100"
          >
            View Requirements
          </Link>
        )}
        <a
          href="https://developer.chrome.com/docs/ai/built-in-apis"
          target="_blank"
          rel="noopener noreferrer"
          className="text-sm font-semibold text-yellow-900 hover:underline"
        >
          Learn More →
        </a>
      </div>
    </div>
  )
}

/**
 * Inline badge to indicate a feature requires Chrome AI
 * Use this to mark features before the user tries to use them
 */
export const ChromeAiBadge = ({ variant = 'default' }: { variant?: 'default' | 'small' }) => {
  const sizeClasses = variant === 'small' ? 'px-1.5 py-0.5 text-xs' : 'px-2 py-1 text-xs'

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md bg-blue-100 font-semibold text-blue-700 ${sizeClasses}`}
    >
      <svg className="h-3 w-3" fill="currentColor" viewBox="0 0 20 20">
        <path
          fillRule="evenodd"
          d="M11.3 1.046A1 1 0 0112 2v5h4a1 1 0 01.82 1.573l-7 10A1 1 0 018 18v-5H4a1 1 0 01-.82-1.573l7-10a1 1 0 011.12-.38z"
          clipRule="evenodd"
        />
      </svg>
      Chrome AI
    </span>
  )
}
