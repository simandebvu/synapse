import { useState } from 'react'
import { TextInputPanel } from '@/components/input/TextInputPanel'
import { URLInput } from '@/components/content/URLInput'
import { ExtractedContent } from '@/components/content/ExtractedContent'
import { useContentExtraction } from '@/hooks/useContentExtraction'

type InputMode = 'text' | 'url'

export const WorkspacePage = () => {
  const [inputMode, setInputMode] = useState<InputMode>('text')
  const [processedResult, setProcessedResult] = useState<string | null>(null)
  const [processingError, setProcessingError] = useState<Error | null>(null)

  // URL extraction hook
  const { extract, content, error: extractionError, isLoading, clear } = useContentExtraction()

  const handleProcessingComplete = (result: string) => {
    setProcessedResult(result)
    setProcessingError(null)
  }

  const handleProcessingError = (error: Error) => {
    setProcessingError(error)
    setProcessedResult(null)
  }

  const handleURLExtract = async (url: string) => {
    await extract(url)
  }

  const handleClearExtraction = () => {
    clear()
  }

  return (
    <div className="grid gap-10">
      {/* Page header */}
      <section className="grid gap-4">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-primary-100 p-2">
            <svg
              className="h-6 w-6 text-primary-600"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
              />
            </svg>
          </div>
          <div>
            <h1 className="font-display text-3xl font-semibold text-neutral-900">Workspace</h1>
            <p className="mt-1 text-sm text-neutral-600">
              Transform your content with Chrome AI powered processing
            </p>
          </div>
        </div>

        {/* Input mode tabs */}
        <div className="flex gap-2 rounded-xl border border-neutral-200 bg-white p-1">
          <button
            type="button"
            onClick={() => setInputMode('text')}
            className={`flex-1 rounded-lg px-4 py-2 text-sm font-semibold transition ${
              inputMode === 'text'
                ? 'bg-primary-600 text-white shadow-sm'
                : 'text-neutral-600 hover:bg-neutral-50 hover:text-neutral-900'
            }`}
          >
            <span className="flex items-center justify-center gap-2">
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                />
              </svg>
              Direct Text Input
            </span>
          </button>
          <button
            type="button"
            onClick={() => setInputMode('url')}
            className={`flex-1 rounded-lg px-4 py-2 text-sm font-semibold transition ${
              inputMode === 'url'
                ? 'bg-primary-600 text-white shadow-sm'
                : 'text-neutral-600 hover:bg-neutral-50 hover:text-neutral-900'
            }`}
          >
            <span className="flex items-center justify-center gap-2">
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9"
                />
              </svg>
              URL Extraction
            </span>
          </button>
        </div>
      </section>

      {/* Main content grid */}
      <div className="grid gap-8 lg:grid-cols-2">
        {/* Input panel */}
        <section className="rounded-3xl border border-neutral-200 bg-white p-8 shadow-soft">
          {inputMode === 'text' ? (
            <TextInputPanel
              onProcessingComplete={handleProcessingComplete}
              onProcessingError={handleProcessingError}
            />
          ) : (
            <div className="grid gap-6">
              <div>
                <h2 className="font-display text-2xl font-semibold text-neutral-900">
                  Extract from URL
                </h2>
                <p className="mt-1 text-sm text-neutral-600">
                  Enter a URL to extract and process article content
                </p>
              </div>
              <URLInput
                onSubmit={handleURLExtract}
                isLoading={isLoading}
                error={extractionError?.message}
              />

              {/* Extracted content preview */}
              {content && (
                <div className="mt-4">
                  <ExtractedContent content={content} onClear={handleClearExtraction} />
                </div>
              )}

              {/* Features list */}
              {!content && (
                <div className="mt-4 grid gap-3 border-t border-neutral-200 pt-6">
                  <p className="text-xs font-semibold uppercase tracking-wide text-neutral-500">
                    What we extract
                  </p>
                  <ul className="grid gap-2 text-sm text-neutral-700">
                    <li className="flex items-start gap-2">
                      <span className="mt-1 h-1.5 w-1.5 rounded-full bg-primary-500" aria-hidden />
                      <span>Main article text without ads or navigation</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="mt-1 h-1.5 w-1.5 rounded-full bg-primary-500" aria-hidden />
                      <span>Images with alt text and captions</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="mt-1 h-1.5 w-1.5 rounded-full bg-primary-500" aria-hidden />
                      <span>Article metadata (author, reading time, word count)</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="mt-1 h-1.5 w-1.5 rounded-full bg-primary-500" aria-hidden />
                      <span>Cleaned and sanitized HTML for security</span>
                    </li>
                  </ul>
                </div>
              )}
            </div>
          )}
        </section>

        {/* Output panel */}
        <section className="rounded-3xl border border-neutral-200 bg-white p-8 shadow-soft">
          <div className="grid gap-6">
            {/* Header */}
            <div>
              <h2 className="font-display text-2xl font-semibold text-neutral-900">
                Processed output
              </h2>
              <p className="mt-1 text-sm text-neutral-600">
                {inputMode === 'text'
                  ? 'Your transformed text will appear here after processing'
                  : 'Process extracted content with Chrome AI to see results'}
              </p>
            </div>

            {/* Output content */}
            {processedResult ? (
              <div className="grid gap-4">
                <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-4">
                  <pre className="whitespace-pre-wrap font-sans text-sm text-neutral-900">
                    {processedResult}
                  </pre>
                </div>

                {/* Output actions */}
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(processedResult)
                    }}
                    className="flex items-center gap-2 rounded-xl border border-neutral-300 px-4 py-2.5 text-sm font-medium text-neutral-700 transition hover:border-primary-300 hover:bg-primary-50 hover:text-primary-700"
                  >
                    <svg
                      className="h-5 w-5"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      aria-hidden="true"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"
                      />
                    </svg>
                    <span>Copy to clipboard</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setProcessedResult(null)}
                    className="flex items-center gap-2 rounded-xl border border-neutral-300 px-4 py-2.5 text-sm font-medium text-neutral-700 transition hover:border-neutral-400 hover:bg-neutral-50"
                  >
                    <svg
                      className="h-5 w-5"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      aria-hidden="true"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M6 18L18 6M6 6l12 12"
                      />
                    </svg>
                    <span>Clear</span>
                  </button>
                </div>
              </div>
            ) : processingError ? (
              <div className="rounded-xl border border-red-200 bg-red-50 p-6">
                <div className="flex items-start gap-3">
                  <svg
                    className="mt-0.5 h-5 w-5 flex-shrink-0 text-red-500"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    aria-hidden="true"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z"
                    />
                  </svg>
                  <div>
                    <p className="font-semibold text-red-900">Processing failed</p>
                    <p className="mt-1 text-sm text-red-800">{processingError.message}</p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex min-h-[300px] items-center justify-center rounded-xl border-2 border-dashed border-neutral-300 bg-neutral-50">
                <div className="text-center">
                  <svg
                    className="mx-auto h-12 w-12 text-neutral-400"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    aria-hidden="true"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                    />
                  </svg>
                  <p className="mt-4 text-sm font-medium text-neutral-600">
                    No output yet
                  </p>
                  <p className="mt-1 text-xs text-neutral-500">
                    {inputMode === 'text'
                      ? 'Process some text to see results here'
                      : 'Extract and process content to see results here'}
                  </p>
                </div>
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Info section */}
      <section className="rounded-2xl border border-dashed border-primary-200 bg-primary-50/50 p-6">
        <div className="flex items-start gap-4">
          <div className="rounded-lg bg-primary-100 p-2">
            <svg
              className="h-5 w-5 text-primary-600"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
          </div>
          <div className="flex-1">
            <h3 className="font-semibold text-neutral-900">
              {inputMode === 'text' ? 'Keyboard shortcuts' : 'Note about CORS'}
            </h3>
            {inputMode === 'text' ? (
              <div className="mt-2 grid gap-2 text-sm text-neutral-700 sm:grid-cols-2">
                <div className="flex items-center gap-2">
                  <kbd className="rounded bg-white px-2 py-1 font-mono text-xs shadow-sm">
                    ⌘ + Enter
                  </kbd>
                  <span>Process text</span>
                </div>
                <div className="flex items-center gap-2">
                  <kbd className="rounded bg-white px-2 py-1 font-mono text-xs shadow-sm">
                    ⌘ + K
                  </kbd>
                  <span>Clear input</span>
                </div>
              </div>
            ) : (
              <p className="mt-2 text-sm text-neutral-700">
                Some websites may block cross-origin requests due to CORS policies. If you
                encounter errors, you can use a CORS proxy for development or install a browser
                extension that enables CORS.
              </p>
            )}
          </div>
        </div>
      </section>
    </div>
  )
}
