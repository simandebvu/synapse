import { useState } from 'react'
import { TextInputPanel } from '@/components/input/TextInputPanel'

export const WorkspacePage = () => {
  const [processedResult, setProcessedResult] = useState<string | null>(null)
  const [processingError, setProcessingError] = useState<Error | null>(null)

  const handleProcessingComplete = (result: string) => {
    setProcessedResult(result)
    setProcessingError(null)
  }

  const handleProcessingError = (error: Error) => {
    setProcessingError(error)
    setProcessedResult(null)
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
      </section>

      {/* Main content grid */}
      <div className="grid gap-8 lg:grid-cols-2">
        {/* Input panel */}
        <section className="rounded-3xl border border-neutral-200 bg-white p-8 shadow-soft">
          <TextInputPanel
            onProcessingComplete={handleProcessingComplete}
            onProcessingError={handleProcessingError}
          />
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
                Your transformed text will appear here after processing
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
                    Process some text to see results here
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
            <h3 className="font-semibold text-neutral-900">Keyboard shortcuts</h3>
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
          </div>
        </div>
      </section>
    </div>
  )
}
