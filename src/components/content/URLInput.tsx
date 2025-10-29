import { useState, useCallback, type FormEvent } from 'react'
import { InlineHelp } from '@/components/common/InlineHelp'
import { isLikelyURL } from '@/lib/content-extraction'

export interface URLInputProps {
  /**
   * Callback when URL is submitted
   */
  onSubmit: (url: string) => void

  /**
   * Whether extraction is in progress
   */
  isLoading?: boolean

  /**
   * Error message to display
   */
  error?: string | null

  /**
   * Placeholder text for input
   */
  placeholder?: string

  /**
   * Initial URL value
   */
  initialURL?: string
}

/**
 * URL input component with validation and submit functionality
 */
export const URLInput = ({
  onSubmit,
  isLoading = false,
  error = null,
  placeholder = 'Enter a URL to extract content (e.g., https://example.com/article)',
  initialURL = '',
}: URLInputProps) => {
  const [url, setURL] = useState(initialURL)
  const [touched, setTouched] = useState(false)

  // Check if URL is likely valid (for UI feedback)
  // Trim the URL before validation to handle leading/trailing whitespace
  const isValid = url.trim().length > 0 && isLikelyURL(url.trim())
  const showError = touched && !isValid && url.trim().length > 0

  const handleSubmit = useCallback(
    (e: FormEvent) => {
      e.preventDefault()

      if (!url.trim() || !isValid || isLoading) {
        return
      }

      onSubmit(url.trim())
    },
    [url, isValid, isLoading, onSubmit]
  )

  const handleBlur = useCallback(() => {
    setTouched(true)
  }, [])

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3">
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-2">
          <label htmlFor="url-input" className="text-sm font-semibold text-neutral-700">
            Article URL
          </label>
          <InlineHelp label="What types of URLs work best?">
            Use public pages that expose readable article content. Some sites block cross-origin
            requests; if extraction fails, try a different source or the file upload mode.
          </InlineHelp>
        </div>
        <div className="relative">
          <input
            id="url-input"
            type="text"
            value={url}
            onChange={(e) => setURL(e.target.value)}
            onBlur={handleBlur}
            placeholder={placeholder}
            disabled={isLoading}
            aria-invalid={showError || !!error}
            aria-describedby={showError || error ? 'url-error' : undefined}
            className={`w-full rounded-xl border px-4 py-3 text-sm transition focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:opacity-60 ${
              showError || error
                ? 'border-red-300 bg-red-50 focus:border-red-400 focus:ring-red-200'
                : isValid && url.trim().length > 0
                  ? 'border-primary-300 bg-primary-50/50 focus:border-primary-400 focus:ring-primary-200'
                  : 'border-neutral-300 bg-white focus:border-primary-400 focus:ring-primary-200'
            }`}
          />
          {isLoading && (
            <div
              className="absolute right-4 top-1/2 -translate-y-1/2"
              role="status"
              aria-label="Loading"
            >
              <svg
                className="h-5 w-5 animate-spin text-primary-600"
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                aria-hidden="true"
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
            </div>
          )}
          {!isLoading && isValid && url.trim().length > 0 && !error && (
            <div className="absolute right-4 top-1/2 -translate-y-1/2" aria-hidden="true">
              <svg
                className="h-5 w-5 text-primary-600"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
          )}
        </div>

        {/* Validation error */}
        {showError && (
          <p id="url-error" className="text-sm text-red-600" role="alert">
            Please enter a valid URL starting with http:// or https://
          </p>
        )}

        {/* Extraction error */}
        {error && (
          <div
            id="url-error"
            className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700"
            role="alert"
          >
            <p className="font-semibold">Error extracting content:</p>
            <p className="mt-1">{error}</p>
          </div>
        )}
      </div>

      {/* Privacy Disclosure */}
      <div className="rounded-xl border border-blue-200 bg-blue-50 p-4">
        <div className="flex items-start gap-3">
          <svg
            className="mt-0.5 h-5 w-5 flex-shrink-0 text-blue-600"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
          <div className="flex-1 text-sm text-blue-900">
            <strong>Privacy Note:</strong> When you extract content from a URL,
            your browser makes a direct request to that website. The target site
            will see your IP address and a User-Agent identifying Synapse. No
            data is sent to Synapse servers (we don't have any). All processing
            happens locally on your device.
          </div>
        </div>
      </div>

      <button
        type="submit"
        disabled={!isValid || isLoading}
        className="rounded-xl bg-primary-600 px-6 py-3 text-sm font-semibold text-white shadow-soft transition hover:bg-primary-700 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-primary-600"
      >
        {isLoading ? 'Extracting content...' : 'Extract content'}
      </button>
    </form>
  )
}
