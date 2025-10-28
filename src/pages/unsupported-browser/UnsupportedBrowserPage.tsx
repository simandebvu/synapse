import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  detectBrowser,
  formatBrowserInfo,
  getCompatibilityRecommendations,
  CHROME_AI_REQUIREMENTS,
  type BrowserInfo,
} from '@/lib/chrome-ai'

export const UnsupportedBrowserPage = () => {
  const [browser, setBrowser] = useState<BrowserInfo | null>(null)

  useEffect(() => {
    setBrowser(detectBrowser())
  }, [])

  if (!browser) {
    return null
  }

  const recommendations = getCompatibilityRecommendations()
  const isWrongBrowser = !browser.isChrome
  const isOldVersion = browser.isChrome && !browser.meetsMinimumVersion

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-8">
      {/* Header */}
      <div className="flex flex-col items-center gap-6 text-center">
        <div className="flex h-20 w-20 items-center justify-center rounded-full bg-red-100">
          <span className="text-4xl">⚠️</span>
        </div>

        <div>
          <h1 className="font-display text-3xl font-semibold text-neutral-900">
            {isWrongBrowser ? 'Chrome Required' : 'Browser Update Needed'}
          </h1>
          <p className="mt-3 text-neutral-600">
            {isWrongBrowser
              ? 'Chrome AI features require Google Chrome browser'
              : `Your current Chrome version (${browser.version}) is below the minimum required version`}
          </p>
        </div>

        {/* Current Browser Info */}
        <div className="w-full rounded-xl border-2 border-neutral-200 bg-neutral-50 p-4">
          <div className="flex items-center justify-between">
            <div className="text-left">
              <div className="text-sm font-semibold text-neutral-700">Detected Browser</div>
              <div className="mt-1 text-base font-medium text-neutral-900">
                {formatBrowserInfo(browser)}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <div className="h-3 w-3 rounded-full bg-red-500" />
              <span className="text-sm text-neutral-600">Incompatible</span>
            </div>
          </div>
        </div>
      </div>

      {/* Requirements */}
      <div className="rounded-xl border-2 border-blue-200 bg-blue-50 p-6">
        <h2 className="text-lg font-bold text-blue-900">System Requirements</h2>
        <div className="mt-4 space-y-3">
          <div className="flex items-start gap-3">
            <svg
              className="mt-0.5 h-5 w-5 flex-shrink-0 text-blue-600"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
            <div>
              <div className="font-semibold text-blue-900">
                Chrome {CHROME_AI_REQUIREMENTS.minimumChromeVersion}+
              </div>
              <div className="text-sm text-blue-700">
                Chrome Canary or Dev channel recommended for best compatibility
              </div>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <svg
              className="mt-0.5 h-5 w-5 flex-shrink-0 text-blue-600"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
            <div>
              <div className="font-semibold text-blue-900">Chrome AI Flags Enabled</div>
              <div className="text-sm text-blue-700">
                Required flags must be configured in chrome://flags
              </div>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <svg
              className="mt-0.5 h-5 w-5 flex-shrink-0 text-blue-600"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
            <div>
              <div className="font-semibold text-blue-900">AI Model Downloaded</div>
              <div className="text-sm text-blue-700">
                ~2GB model download required via chrome://components
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Setup Instructions */}
      <div className="space-y-4">
        <h2 className="text-xl font-bold text-neutral-900">Setup Instructions</h2>
        {recommendations.map((rec, index) => (
          <div
            key={index}
            className="rounded-xl border border-neutral-200 bg-white p-6 shadow-sm"
          >
            <div className="flex items-start gap-4">
              <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-primary-100 text-sm font-bold text-primary-700">
                {index + 1}
              </div>
              <div className="flex-1">
                <h3 className="text-lg font-semibold text-neutral-900">{rec.title}</h3>
                <p className="mt-2 text-sm text-neutral-600">{rec.description}</p>

                {rec.action && (
                  <a
                    href={rec.action.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-4 inline-flex items-center gap-2 rounded-lg bg-primary-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-primary-700"
                  >
                    {rec.action.text}
                    <svg
                      className="h-4 w-4"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"
                      />
                    </svg>
                  </a>
                )}

                {rec.steps && rec.steps.length > 0 && (
                  <ol className="mt-4 space-y-2 rounded-lg bg-neutral-50 p-4">
                    {rec.steps.map((step, stepIndex) => (
                      <li key={stepIndex} className="flex gap-3 text-sm">
                        <span className="font-semibold text-neutral-700">
                          {stepIndex + 1}.
                        </span>
                        <span className="text-neutral-600">{step}</span>
                      </li>
                    ))}
                  </ol>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Help Links */}
      <div className="rounded-xl border-2 border-neutral-200 bg-neutral-50 p-6">
        <h3 className="font-semibold text-neutral-900">Need Help?</h3>
        <div className="mt-4 space-y-3">
          <a
            href="https://developer.chrome.com/docs/ai/built-in-apis"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 text-sm font-medium text-primary-600 hover:text-primary-700 hover:underline"
          >
            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
              />
            </svg>
            Official Chrome AI Documentation
          </a>
          <Link
            to="/setup/origin-trial"
            className="flex items-center gap-2 text-sm font-medium text-primary-600 hover:text-primary-700 hover:underline"
          >
            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"
              />
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
              />
            </svg>
            Detailed Setup Guide
          </Link>
        </div>
      </div>

      {/* Action Footer */}
      <div className="flex items-center justify-center gap-4 border-t border-neutral-200 pt-8">
        <button
          onClick={() => window.location.reload()}
          className="rounded-lg border-2 border-neutral-300 bg-white px-6 py-3 text-sm font-semibold text-neutral-700 transition hover:border-neutral-400 hover:bg-neutral-50"
        >
          Check Again
        </button>
        <Link
          to="/"
          className="rounded-lg bg-primary-600 px-6 py-3 text-sm font-semibold text-white shadow-soft transition hover:bg-primary-700"
        >
          Continue Anyway
        </Link>
      </div>
    </div>
  )
}
