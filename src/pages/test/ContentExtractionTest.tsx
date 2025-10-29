import { useState } from 'react'
import { useContentExtraction } from '@/hooks/useContentExtraction'

/**
 * Sample URLs for testing content extraction
 */
const SAMPLE_URLS = [
  'https://example.com/sample-article',
  'https://www.mozilla.org/en-US/about/',
  'https://developer.mozilla.org/en-US/docs/Web/JavaScript',
]

export const ContentExtractionTest = () => {
  const { extract, content, error, isLoading, clear, state } = useContentExtraction()
  const [testURL, setTestURL] = useState('')

  const handleTest = async (url: string) => {
    setTestURL(url)
    await extract(url)
  }

  return (
    <div className="grid gap-8">
      <section className="grid gap-4">
        <h1 className="font-display text-3xl font-semibold text-neutral-900">
          Content Extraction Test
        </h1>
        <p className="text-sm text-neutral-600">
          Test URL content extraction with Readability.js and DOMPurify sanitization
        </p>
      </section>

      {/* Test controls */}
      <section className="rounded-2xl border border-neutral-200 bg-white p-6">
        <h2 className="font-semibold text-neutral-900">Test URLs</h2>
        <div className="mt-4 grid gap-3">
          {SAMPLE_URLS.map((url) => (
            <button
              key={url}
              type="button"
              onClick={() => handleTest(url)}
              disabled={isLoading}
              className="w-full rounded-xl border border-neutral-300 px-4 py-3 text-left text-sm transition hover:border-primary-300 hover:bg-primary-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {url}
            </button>
          ))}
        </div>

        <div className="mt-6 flex items-center gap-3">
          <input
            type="text"
            value={testURL}
            onChange={(e) => setTestURL(e.target.value)}
            placeholder="Or enter custom URL..."
            className="flex-1 rounded-xl border border-neutral-300 px-4 py-2 text-sm"
          />
          <button
            type="button"
            onClick={() => handleTest(testURL)}
            disabled={isLoading || !testURL}
            className="rounded-xl bg-synapse-600 px-4 py-2 text-sm font-semibold text-white shadow-brand transition hover:bg-synapse-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Test
          </button>
          <button
            type="button"
            onClick={clear}
            className="rounded-xl border border-neutral-300 px-4 py-2 text-sm font-semibold text-neutral-700 transition hover:bg-neutral-50"
          >
            Clear
          </button>
        </div>
      </section>

      {/* Status */}
      <section className="rounded-2xl border border-neutral-200 bg-white p-6">
        <h2 className="font-semibold text-neutral-900">Status</h2>
        <div className="mt-4 flex items-center gap-2">
          <span className="text-sm text-neutral-600">State:</span>
          <span
            className={`rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-wide ${
              state === 'success'
                ? 'bg-green-100 text-green-700'
                : state === 'error'
                  ? 'bg-red-100 text-red-700'
                  : state === 'loading'
                    ? 'bg-blue-100 text-blue-700'
                    : 'bg-neutral-100 text-neutral-700'
            }`}
          >
            {state}
          </span>
        </div>
      </section>

      {/* Error display */}
      {error && (
        <section className="rounded-2xl border border-red-200 bg-red-50 p-6">
          <h2 className="font-semibold text-red-900">Error</h2>
          <div className="mt-2 grid gap-2 text-sm">
            <div>
              <span className="font-semibold">Code:</span> {error.code}
            </div>
            <div>
              <span className="font-semibold">Message:</span> {error.message}
            </div>
            {error.cause !== undefined && (
              <div>
                <span className="font-semibold">Cause:</span>{' '}
                {error.cause instanceof Error ? error.cause.message : String(error.cause)}
              </div>
            )}
          </div>
        </section>
      )}

      {/* Content display */}
      {content && (
        <section className="grid gap-6">
          {/* Metadata */}
          <div className="rounded-2xl border border-neutral-200 bg-white p-6">
            <h2 className="font-semibold text-neutral-900">Metadata</h2>
            <div className="mt-4 grid gap-2 text-sm">
              <div className="grid grid-cols-2 gap-2">
                <span className="font-semibold text-neutral-700">Title:</span>
                <span className="text-neutral-600">{content.title}</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <span className="font-semibold text-neutral-700">URL:</span>
                <span className="truncate text-neutral-600">{content.url}</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <span className="font-semibold text-neutral-700">Byline:</span>
                <span className="text-neutral-600">{content.metadata.byline || 'N/A'}</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <span className="font-semibold text-neutral-700">Word count:</span>
                <span className="text-neutral-600">{content.metadata.wordCount}</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <span className="font-semibold text-neutral-700">Reading time:</span>
                <span className="text-neutral-600">{content.metadata.readingTimeMinutes} min</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <span className="font-semibold text-neutral-700">Images:</span>
                <span className="text-neutral-600">{content.images.length}</span>
              </div>
            </div>
          </div>

          {/* Images */}
          {content.images.length > 0 && (
            <div className="rounded-2xl border border-neutral-200 bg-white p-6">
              <h2 className="font-semibold text-neutral-900">Extracted Images</h2>
              <div className="mt-4 grid gap-3 text-sm">
                {content.images.map((img, index) => (
                  <div key={index} className="rounded-lg border border-neutral-200 p-3">
                    <div className="grid gap-1">
                      <div>
                        <span className="font-semibold">Src:</span> {img.src}
                      </div>
                      {img.alt && (
                        <div>
                          <span className="font-semibold">Alt:</span> {img.alt}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Text content */}
          <div className="rounded-2xl border border-neutral-200 bg-white p-6">
            <h2 className="font-semibold text-neutral-900">Text Content (Preview)</h2>
            <pre className="mt-4 max-h-96 overflow-auto rounded-xl border border-neutral-200 bg-neutral-50 p-4 text-xs leading-relaxed text-neutral-700">
              {content.textContent.slice(0, 1000)}
              {content.textContent.length > 1000 && '\n\n... (truncated)'}
            </pre>
          </div>

          {/* HTML content */}
          <div className="rounded-2xl border border-neutral-200 bg-white p-6">
            <h2 className="font-semibold text-neutral-900">Sanitized HTML (Preview)</h2>
            <pre className="mt-4 max-h-96 overflow-auto rounded-xl border border-neutral-200 bg-neutral-50 p-4 text-xs leading-relaxed text-neutral-700">
              {content.content.slice(0, 1000)}
              {content.content.length > 1000 && '\n\n... (truncated)'}
            </pre>
          </div>
        </section>
      )}
    </div>
  )
}
