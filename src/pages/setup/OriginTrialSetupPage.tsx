import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  detectBrowser,
  formatBrowserInfo,
  CHROME_AI_REQUIREMENTS,
} from '@/lib/chrome-ai/browserCompatibility'
import {
  detectChromeAiAvailabilityStatus,
  type ChromeAiAvailabilityStatus,
} from '@/lib/chrome-ai/capabilities'

interface SetupStep {
  id: string
  title: string
  description: string
  status: 'pending' | 'complete' | 'error'
  instructions?: string[]
  action?: {
    text: string
    url: string
  }
}

export const OriginTrialSetupPage = () => {
  const [isChecking, setIsChecking] = useState(true)
  const [steps, setSteps] = useState<SetupStep[]>([])
  const [availabilityStatus, setAvailabilityStatus] =
    useState<ChromeAiAvailabilityStatus | null>(null)

  useEffect(() => {
    checkSetupStatus()
  }, [])

  const checkSetupStatus = async () => {
    setIsChecking(true)

    const browser = detectBrowser()
    const availability = await detectChromeAiAvailabilityStatus()
    setAvailabilityStatus(availability)

    const newSteps: SetupStep[] = [
      // Step 1: Browser Version
      {
        id: 'browser-version',
        title: 'Chrome Version',
        description: `Chrome ${CHROME_AI_REQUIREMENTS.minimumChromeVersion}+ is required`,
        status: browser.meetsMinimumVersion ? 'complete' : 'error',
        action: !browser.meetsMinimumVersion
          ? {
            text: 'Download Chrome Canary',
            url: 'https://www.google.com/chrome/canary/',
          }
          : undefined,
      },

      // Step 2: Chrome Channel
      {
        id: 'chrome-channel',
        title: 'Chrome Channel',
        description: 'Chrome Canary or Dev recommended for best compatibility',
        status:
          browser.channel === 'canary' || browser.channel === 'dev'
            ? 'complete'
            : browser.channel === 'unknown' && browser.version && browser.version >= 140
              ? 'complete' // High version + unknown channel = likely Canary/Dev
              : browser.channel === 'beta' || browser.channel === 'stable'
                ? 'pending'
                : 'pending',
        action:
          browser.channel === 'stable' || browser.channel === 'beta'
            ? {
              text: 'Download Chrome Canary (Optional)',
              url: 'https://www.google.com/chrome/canary/',
            }
            : undefined,
      },

      // Step 3: Flags Configuration
      {
        id: 'flags',
        title: 'Enable Chrome Flags',
        description: 'Configure required flags in chrome://flags',
        status: availability.prompt !== 'unavailable' ? 'complete' : 'pending',
        instructions: [
          'Open chrome://flags in Chrome',
          ...CHROME_AI_REQUIREMENTS.requiredFlags.map(
            (flag) => `Set "${flag.name}" to "${flag.value}"`
          ),
          'Click "Relaunch" button at the bottom',
          'Close all Chrome windows and restart',
        ],
      },

      // Step 4: Model Download
      {
        id: 'model',
        title: 'Download AI Model',
        description: 'Download the on-device AI model (~2GB)',
        status:
          availability.prompt === 'readily' || availability.prompt === 'available'
            ? 'complete'
            : availability.prompt === 'downloadable'
              ? 'pending'
              : 'pending',
        instructions: [
          'Open chrome://components in Chrome',
          'Find "Optimization Guide On Device Model"',
          'Click "Check for update" button',
          'Wait for download to complete (may take several minutes)',
          'Refresh this page to verify',
        ],
      },

      // Step 5: API Availability
      {
        id: 'api-availability',
        title: 'API Availability',
        description: 'At least one Chrome AI API should be available',
        status:
          availability.prompt === 'readily' ||
            availability.prompt === 'available' ||
            availability.rewriter === 'readily' ||
            availability.rewriter === 'available' ||
            availability.translator === 'readily' ||
            availability.translator === 'available' ||
            availability.writer === 'readily' ||
            availability.writer === 'available'
            ? 'complete'
            : 'pending',
      },
    ]

    setSteps(newSteps)
    setIsChecking(false)
  }

  const browser = detectBrowser()
  const allStepsComplete = steps.every((step) => step.status === 'complete')
  const hasErrors = steps.some((step) => step.status === 'error')

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-8">
      {/* Header */}
      <div className="flex flex-col gap-6">
        <div className="flex items-center gap-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary-100">
            <svg
              className="h-8 w-8 text-primary-600"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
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
          </div>
          <div>
            <h1 className="font-display text-3xl font-semibold text-neutral-900">
              Chrome AI Setup Guide
            </h1>
            <p className="mt-2 text-neutral-600">
              Follow these steps to enable Chrome AI features
            </p>
          </div>
        </div>

        {/* Current Status Banner */}
        <div
          className={`rounded-xl border-2 p-4 ${allStepsComplete
            ? 'border-green-300 bg-green-50'
            : hasErrors
              ? 'border-red-300 bg-red-50'
              : 'border-blue-300 bg-blue-50'
            }`}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="text-2xl">
                {allStepsComplete ? '✅' : hasErrors ? '❌' : 'ℹ️'}
              </span>
              <div>
                <div
                  className={`font-semibold ${allStepsComplete
                    ? 'text-green-900'
                    : hasErrors
                      ? 'text-red-900'
                      : 'text-blue-900'
                    }`}
                >
                  {allStepsComplete
                    ? 'Setup Complete!'
                    : hasErrors
                      ? 'Action Required'
                      : 'Setup In Progress'}
                </div>
                <div
                  className={`text-sm ${allStepsComplete
                    ? 'text-green-700'
                    : hasErrors
                      ? 'text-red-700'
                      : 'text-blue-700'
                    }`}
                >
                  {formatBrowserInfo(browser)}
                </div>
              </div>
            </div>
            <button
              onClick={checkSetupStatus}
              disabled={isChecking}
              className="flex items-center gap-2 rounded-lg bg-white px-4 py-2 text-sm font-semibold text-neutral-700 shadow-sm transition hover:bg-neutral-50 disabled:opacity-50"
            >
              {isChecking ? (
                <>
                  <svg
                    className="h-4 w-4 animate-spin"
                    fill="none"
                    viewBox="0 0 24 24"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    />
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    />
                  </svg>
                  Checking...
                </>
              ) : (
                <>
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
                      d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                    />
                  </svg>
                  Refresh Status
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Setup Steps */}
      <div className="space-y-4">
        {steps.map((step, index) => (
          <div
            key={step.id}
            className={`rounded-xl border-2 bg-white p-6 transition ${step.status === 'complete'
              ? 'border-green-200'
              : step.status === 'error'
                ? 'border-red-200'
                : 'border-neutral-200'
              }`}
          >
            <div className="flex items-start gap-4">
              {/* Step Number / Status Icon */}
              <div
                className={`flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full text-sm font-bold ${step.status === 'complete'
                  ? 'bg-green-100 text-green-700'
                  : step.status === 'error'
                    ? 'bg-red-100 text-red-700'
                    : 'bg-neutral-100 text-neutral-700'
                  }`}
              >
                {step.status === 'complete' ? (
                  <svg
                    className="h-6 w-6"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M5 13l4 4L19 7"
                    />
                  </svg>
                ) : step.status === 'error' ? (
                  <svg
                    className="h-6 w-6"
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
                ) : (
                  index + 1
                )}
              </div>

              {/* Step Content */}
              <div className="flex-1">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="text-lg font-semibold text-neutral-900">{step.title}</h3>
                    <p className="mt-1 text-sm text-neutral-600">{step.description}</p>
                  </div>
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${step.status === 'complete'
                      ? 'bg-green-100 text-green-700'
                      : step.status === 'error'
                        ? 'bg-red-100 text-red-700'
                        : 'bg-yellow-100 text-yellow-700'
                      }`}
                  >
                    {step.status === 'complete'
                      ? 'Complete'
                      : step.status === 'error'
                        ? 'Required'
                        : 'Pending'}
                  </span>
                </div>

                {/* Instructions */}
                {step.instructions && step.instructions.length > 0 && (
                  <ol className="mt-4 space-y-2 rounded-lg bg-neutral-50 p-4">
                    {step.instructions.map((instruction, idx) => (
                      <li key={idx} className="flex gap-3 text-sm">
                        <span className="font-semibold text-neutral-700">{idx + 1}.</span>
                        <span className="text-neutral-600">{instruction}</span>
                      </li>
                    ))}
                  </ol>
                )}

                {/* Action Button */}
                {step.action && (
                  <a
                    href={step.action.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-4 inline-flex items-center gap-2 rounded-lg bg-primary-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-primary-700"
                  >
                    {step.action.text}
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
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* API Status Details */}
      {availabilityStatus && (
        <div className="rounded-xl border-2 border-neutral-200 bg-neutral-50 p-6">
          <h2 className="text-lg font-bold text-neutral-900">API Availability Status</h2>
          <div className="mt-4 grid grid-cols-2 gap-4 md:grid-cols-3">
            {Object.entries(availabilityStatus).map(([api, status]) => (
              <div key={api} className="flex items-center gap-3">
                <div
                  className={`h-3 w-3 rounded-full ${status === 'readily' || status === 'available'
                    ? 'bg-green-500'
                    : status === 'downloadable'
                      ? 'bg-yellow-500'
                      : 'bg-red-500'
                    }`}
                />
                <div className="flex-1">
                  <div className="text-sm font-medium text-neutral-900">
                    {api.charAt(0).toUpperCase() + api.slice(1)}
                  </div>
                  <div className="text-xs text-neutral-600">{status}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Help Section */}
      <div className="rounded-xl border-2 border-neutral-200 bg-white p-6">
        <h3 className="font-semibold text-neutral-900">Additional Resources</h3>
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
          <a
            href="https://developer.chrome.com/blog/august-2024-new-in-chrome-ai"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 text-sm font-medium text-primary-600 hover:text-primary-700 hover:underline"
          >
            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
            What's New in Chrome AI
          </a>
        </div>
      </div>

      {/* Action Footer */}
      <div className="flex items-center justify-between border-t border-neutral-200 pt-8">
        <Link
          to="/"
          className="rounded-lg border-2 border-neutral-300 bg-white px-6 py-3 text-sm font-semibold text-neutral-700 transition hover:border-neutral-400 hover:bg-neutral-50"
        >
          ← Back to Home
        </Link>
        {allStepsComplete && (
          <Link
            to="/"
            className="rounded-lg bg-primary-600 px-6 py-3 text-sm font-semibold text-white shadow-soft transition hover:bg-primary-700"
          >
            Get Started →
          </Link>
        )}
      </div>
    </div>
  )
}
