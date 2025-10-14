import { useState, useEffect } from 'react'
import { TextInputPanel } from '@/components/input/TextInputPanel'
import { FileUploadDropzone } from '@/components/input/FileUploadDropzone'
import { FileList } from '@/components/input/FileList'
import { useFileUpload } from '@/hooks/useFileUpload'

type InputMode = 'text' | 'file'

export const WorkspacePage = () => {
  const [inputMode, setInputMode] = useState<InputMode>('text')
  const [processedResult, setProcessedResult] = useState<string | null>(null)
  const [processingError, setProcessingError] = useState<Error | null>(null)
  const [extractedText, setExtractedText] = useState<string>('')
  const [textInputKey, setTextInputKey] = useState(0) // Key to force re-render

  // File upload hook
  const fileUpload = useFileUpload({
    onExtractionComplete: () => {
      // Combine extracted text from all files
      setExtractedText(fileUpload.getAllExtractedText())
    },
    onExtractionError: (error) => {
      console.error('File extraction error:', error)
    },
  })

  const handleProcessingComplete = (result: string) => {
    setProcessedResult(result)
    setProcessingError(null)
  }

  const handleProcessingError = (error: Error) => {
    setProcessingError(error)
    setProcessedResult(null)
  }

  const handleFilesSelected = (files: FileList) => {
    fileUpload.addFiles(files)
  }

  const handleExtractText = async () => {
    await fileUpload.processFiles()
    // Update extracted text after processing
    const allText = fileUpload.getAllExtractedText()
    setExtractedText(allText)
  }

  const handleUseExtractedText = () => {
    // Get the latest extracted text and switch to text mode
    const allText = fileUpload.getAllExtractedText()
    setExtractedText(allText)
    setTextInputKey(prev => prev + 1) // Force TextInputPanel to re-render with new text
    setInputMode('text')
  }

  // Clear extracted text when switching back to file mode
  useEffect(() => {
    if (inputMode === 'file') {
      setExtractedText('')
    }
  }, [inputMode])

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
          <div className="grid gap-6">
            {/* Mode toggle */}
            <div className="flex items-center gap-2 rounded-xl border border-neutral-200 bg-neutral-50 p-1">
              <button
                type="button"
                onClick={() => setInputMode('text')}
                className={`flex-1 rounded-lg px-4 py-2 text-sm font-semibold transition ${
                  inputMode === 'text'
                    ? 'bg-white text-primary-600 shadow-sm'
                    : 'text-neutral-600 hover:text-neutral-900'
                }`}
              >
                <span className="mr-2" aria-hidden="true">
                  ✍️
                </span>
                Paste Text
              </button>
              <button
                type="button"
                onClick={() => setInputMode('file')}
                className={`flex-1 rounded-lg px-4 py-2 text-sm font-semibold transition ${
                  inputMode === 'file'
                    ? 'bg-white text-primary-600 shadow-sm'
                    : 'text-neutral-600 hover:text-neutral-900'
                }`}
              >
                <span className="mr-2" aria-hidden="true">
                  📁
                </span>
                Upload File
              </button>
            </div>

            {/* Content based on mode */}
            {inputMode === 'text' ? (
              <TextInputPanel
                key={textInputKey}
                onProcessingComplete={handleProcessingComplete}
                onProcessingError={handleProcessingError}
                initialText={extractedText}
              />
            ) : (
              <div className="grid gap-6">
                {/* Header */}
                <div>
                  <h2 className="font-display text-2xl font-semibold text-neutral-900">
                    Upload files
                  </h2>
                  <p className="mt-1 text-sm text-neutral-600">
                    Upload TXT, PDF, or DOCX files to extract text content
                  </p>
                </div>

                {/* File upload dropzone */}
                <FileUploadDropzone
                  onFilesSelected={handleFilesSelected}
                  disabled={fileUpload.isProcessing}
                  multiple={true}
                />

                {/* File list */}
                {fileUpload.files.length > 0 && (
                  <>
                    <FileList
                      files={fileUpload.files}
                      onRemoveFile={fileUpload.removeFile}
                      showProgress={true}
                    />

                    {/* Action buttons */}
                    <div className="flex flex-wrap items-center gap-3">
                      {/* Extract button */}
                      <button
                        type="button"
                        onClick={handleExtractText}
                        disabled={
                          fileUpload.isProcessing ||
                          fileUpload.files.every((f) => f.status !== 'pending')
                        }
                        className="flex items-center gap-2 rounded-xl bg-primary-600 px-6 py-3 text-sm font-semibold text-white shadow-soft transition hover:bg-primary-700 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-primary-600"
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
                            d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
                          />
                        </svg>
                        <span>Extract text</span>
                      </button>

                      {/* Use extracted text button */}
                      {fileUpload.files.some((f) => f.status === 'complete') && (
                        <button
                          type="button"
                          onClick={handleUseExtractedText}
                          className="flex items-center gap-2 rounded-xl border border-primary-600 bg-white px-6 py-3 text-sm font-semibold text-primary-600 transition hover:bg-primary-50 disabled:cursor-not-allowed disabled:opacity-50"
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
                              d="M13 10V3L4 14h7v7l9-11h-7z"
                            />
                          </svg>
                          <span>Use extracted text</span>
                        </button>
                      )}

                      {/* Clear button */}
                      <button
                        type="button"
                        onClick={fileUpload.clearFiles}
                        disabled={fileUpload.isProcessing}
                        className="flex items-center gap-2 rounded-xl border border-neutral-300 px-4 py-2.5 text-sm font-medium text-neutral-700 transition hover:border-neutral-400 hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:border-neutral-300 disabled:hover:bg-white"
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
                            d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                          />
                        </svg>
                        <span>Clear all</span>
                      </button>
                    </div>

                    {/* Extracted text summary */}
                    {fileUpload.files.some((f) => f.status === 'complete') && (
                      <div className="rounded-xl border border-green-200 bg-green-50 p-4">
                        <div className="flex items-start gap-3">
                          <svg
                            className="mt-0.5 h-5 w-5 flex-shrink-0 text-green-600"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                            aria-hidden="true"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                            />
                          </svg>
                          <div className="flex-1">
                            <p className="font-semibold text-green-900">
                              Text extraction complete
                            </p>
                            <p className="mt-1 text-sm text-green-800">
                              Extracted{' '}
                              {fileUpload
                                .getAllExtractedText()
                                .length.toLocaleString()}{' '}
                              characters from{' '}
                              {
                                fileUpload.files.filter(
                                  (f) => f.status === 'complete',
                                ).length
                              }{' '}
                              file(s). Click "Use extracted text" to process.
                            </p>
                          </div>
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>
            )}
          </div>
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
