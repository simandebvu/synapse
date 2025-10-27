import { useState, useEffect, useMemo } from 'react'
import { TextInputPanel } from '@/components/input/TextInputPanel'
import { FileUploadDropzone } from '@/components/input/FileUploadDropzone'
import { FileList } from '@/components/input/FileList'
import { URLInput } from '@/components/content/URLInput'
import { ExtractedContent } from '@/components/content/ExtractedContent'
import { FormattedOutput } from '@/components/output'
import { FormatQuickSelector } from '@/components/workspace/FormatQuickSelector'
import { ProcessingHistoryPanel } from '@/components/history/ProcessingHistoryPanel'
import { ComparisonView } from '@/components/content/ComparisonView'
import { InfoTooltip } from '@/components/common/InfoTooltip'
import { useFileUpload } from '@/hooks/useFileUpload'
import { useContentExtraction } from '@/hooks/useContentExtraction'
import { useProcessingHistory } from '@/hooks/useProcessingHistory'
import { loadPreferences, persistPreferences, PreferenceKey } from '@/lib/storage/preferences'
import { getFormatLabels } from '@/constants/formats'
import type { FormatType } from '@/lib/chrome-ai/types'
import type { ProcessingHistoryEntry, ProcessingHistorySource } from '@/lib/storage/history'

type InputMode = 'text' | 'file' | 'url'
type ViewMode = 'output' | 'comparison'

export const WorkspacePage = () => {
  const [inputMode, setInputMode] = useState<InputMode>('text')
  const [viewMode, setViewMode] = useState<ViewMode>('output')
  const [processedResult, setProcessedResult] = useState<string | null>(null)
  const [originalText, setOriginalText] = useState<string>('')
  const [processedResults, setProcessedResults] =
    useState<Partial<Record<FormatType, string>> | null>(null)
  const [streamingResults, setStreamingResults] = useState<Partial<Record<FormatType, string>>>({})
  const [completedFormats, setCompletedFormats] = useState<Set<FormatType>>(new Set())
  const [isStreaming, setIsStreaming] = useState(false)
  const [selectedFormats, setSelectedFormats] = useState<FormatType[]>(['paragraphs'])
  const [processingError, setProcessingError] = useState<Error | null>(null)
  const [extractedText, setExtractedText] = useState<string>('')
  const [textInputKey, setTextInputKey] = useState(0) // Key to force re-render
  const [hasTextInput, setHasTextInput] = useState(false)
  const [lastProcessingSource, setLastProcessingSource] =
    useState<ProcessingHistorySource>('text')

  const {
    entries: historyEntries,
    addEntry: addHistoryEntry,
    toggleFavorite: toggleHistoryFavorite,
    clearHistory: clearHistoryEntries,
    getExportPayload: getHistoryExportPayload,
  } = useProcessingHistory()
  // Loaded but not yet used - will be used when language selector is added to workspace
  const [, setTargetLanguage] = useState<string>('en')

  // Load preferences on mount
  useEffect(() => {
    const prefs = loadPreferences()
    setSelectedFormats(prefs.formatSelection || ['paragraphs'])
    setTargetLanguage(prefs.targetLanguage || 'en')
  }, [])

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

  // URL extraction hook
  const { extract, content, error: extractionError, isLoading, clear } = useContentExtraction()

  const selectInputMode = (mode: InputMode) => {
    if (mode === inputMode) {
      return
    }

    setProcessedResult(null)
    setProcessedResults(null)
    setOriginalText('')
    setViewMode('output')
    setProcessingError(null)
    setIsStreaming(false)
    setStreamingResults({})
    setCompletedFormats(new Set())

    if (mode !== 'text') {
      setHasTextInput(false)
    }

    const source: ProcessingHistorySource =
      mode === 'file' ? 'file' : mode === 'url' ? 'url' : 'text'
    setLastProcessingSource(source)
    setInputMode(mode)
  }

  const handleProcessingComplete = (result: string, original: string) => {
    setProcessedResult(result)
    setOriginalText(original)
    setProcessedResults(null)
    setProcessingError(null)

    const formats = selectedFormats.length > 0 ? selectedFormats : []
    if (formats.length === 0) {
      return
    }
    const resultsRecord: ProcessingHistoryEntry['results'] = {
      [formats[0]]: result,
    }

    addHistoryEntry({
      source: lastProcessingSource,
      inputText: original,
      formats,
      results: resultsRecord,
      metadata: {
        readingLevel: loadPreferences().readingLevel || undefined,
      },
    })
  }

  const handleMultiFormatComplete = (
    results: Partial<Record<FormatType, string>>,
    original: string
  ) => {
    setProcessedResults(results)
    setProcessedResult(null)
    setProcessingError(null)
    setIsStreaming(false)
    setStreamingResults({})
    setCompletedFormats(new Set())
    setOriginalText(original)

    const orderedFormats = selectedFormats.filter((format) => results[format] !== undefined)
    const formats =
      orderedFormats.length > 0 ? orderedFormats : (Object.keys(results) as FormatType[])

    if (formats.length === 0) {
      return
    }

    addHistoryEntry({
      source: lastProcessingSource,
      inputText: original,
      formats,
      results,
      metadata: {
        readingLevel: loadPreferences().readingLevel || undefined,
      },
    })
  }

  const handleStreamingUpdate = (format: FormatType, content: string, isComplete: boolean) => {
    setIsStreaming(true)

    // Update streaming results
    setStreamingResults((prev) => ({
      ...prev,
      [format]: content,
    }))

    // Mark format as complete
    if (isComplete) {
      setCompletedFormats((prev) => {
        const next = new Set(prev)
        next.add(format)
        return next
      })
    }
  }

  const handleProcessingError = (error: Error) => {
    setProcessingError(error)
    setProcessedResult(null)
    setProcessedResults(null)
    setIsStreaming(false)
    setStreamingResults({})
    setCompletedFormats(new Set())
  }

  const handleClearResults = () => {
    setProcessedResult(null)
    setProcessedResults(null)
    setOriginalText('')
    setViewMode('output')
  }

  const handleFormatChange = (formats: FormatType[]) => {
    setSelectedFormats(formats)
    // Save to localStorage
    persistPreferences({
      [PreferenceKey.FormatSelection]: formats,
    })
  }

  const handleHistoryRestore = (entry: ProcessingHistoryEntry) => {
    const restoredFormats = entry.formats.length > 0 ? entry.formats : selectedFormats
    if (restoredFormats.length > 0) {
      setSelectedFormats(restoredFormats)
      persistPreferences({
        [PreferenceKey.FormatSelection]: restoredFormats,
      })
    }

    setExtractedText(entry.input.text)
    setTextInputKey((prev) => prev + 1)
    setInputMode('text')
    setViewMode('output')
    setOriginalText(entry.input.text)
    setHasTextInput(entry.input.text.trim().length > 0)
    setProcessedResult(null)
    const hasSavedResults = Object.keys(entry.results).length > 0
    setProcessedResults(hasSavedResults ? entry.results : null)
    setStreamingResults({})
    setCompletedFormats(new Set())
    setProcessingError(null)
    setIsStreaming(false)
    setLastProcessingSource(entry.source === 'unknown' ? 'text' : entry.source)
  }

  const handleHistoryExport = () => {
    if (typeof window === 'undefined') return
    const payload = getHistoryExportPayload()
    if (!payload) return

    const blob = new Blob([payload], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-')
    anchor.href = url
    anchor.download = `synapse-processing-history-${timestamp}.json`
    document.body.appendChild(anchor)
    anchor.click()
    document.body.removeChild(anchor)
    URL.revokeObjectURL(url)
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
    setHasTextInput(allText.trim().length > 0)
    setTextInputKey(prev => prev + 1) // Force TextInputPanel to re-render with new text
    selectInputMode('text')
    setLastProcessingSource('file')
  }

  const handleURLExtract = async (url: string) => {
    await extract(url)
  }

  const handleClearExtraction = () => {
    clear()
  }

  // Clear extracted text when switching back to file mode
  useEffect(() => {
    if (inputMode === 'file') {
      setExtractedText('')
    }
  }, [inputMode])

  const hasFileInput = fileUpload.files.length > 0
  const hasUrlContent = Boolean(content) || isLoading
  const hasGeneratedOutput =
    Boolean(processedResult) ||
    Boolean(processedResults && Object.keys(processedResults).length > 0) ||
    Object.keys(streamingResults).length > 0
  const hasAnyInput =
    hasTextInput || extractedText.trim().length > 0 || hasFileInput || hasUrlContent

  const activeStep = hasGeneratedOutput ? 3 : hasAnyInput ? 2 : 1
  const formatSummary =
    selectedFormats.length > 0 ? getFormatLabels(selectedFormats) : 'Choose an output style'

  type StepStatus = 'complete' | 'current' | 'upcoming'
  const stepItems = useMemo(
    () =>
      [
        {
          id: 1,
          title: 'Capture content',
          description: 'Paste text, upload files, or extract from a URL.',
          helper: hasAnyInput ? 'Content ready' : 'Waiting for input',
        },
        {
          id: 2,
          title: 'Select outputs',
          description: 'Choose how Chrome AI should reshape your content.',
          helper:
            selectedFormats.length > 0
              ? `${selectedFormats.length} format${selectedFormats.length > 1 ? 's' : ''}: ${formatSummary}`
              : 'Pick at least one format',
        },
        {
          id: 3,
          title: 'Review & share',
          description: 'Generate accessible output and compare to the original.',
          helper: hasGeneratedOutput ? 'Output ready to copy' : 'Run processing to generate output',
        },
      ].map((step, index) => {
        const status: StepStatus =
          activeStep > index + 1 ? 'complete' : activeStep === index + 1 ? 'current' : 'upcoming'
        return { ...step, status }
      }),
    [activeStep, formatSummary, hasAnyInput, hasGeneratedOutput, selectedFormats.length],
  )

  return (
    <div className="space-y-8">
      <section className="rounded-3xl border border-neutral-200 bg-white/80 p-6 shadow-soft transition dark:border-neutral-700 dark:bg-neutral-900/70 sm:p-10">
        <div className="flex flex-col gap-8">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="space-y-3">
              <span className="inline-flex w-max items-center gap-2 rounded-full bg-primary-100 px-4 py-1 text-xs font-semibold uppercase tracking-wide text-primary-700 dark:bg-primary-500/20 dark:text-primary-200">
                Chrome AI workspace
              </span>
              <h1 className="font-display text-3xl font-semibold leading-tight text-neutral-900 dark:text-neutral-50 sm:text-4xl">
                Transform content in three guided steps
              </h1>
              <p className="max-w-2xl text-sm text-neutral-600 dark:text-neutral-300">
                Move from raw content to accessible output without leaving the browser. Each step keeps you within three clicks of a finished transformation.
              </p>
            </div>
            <div className="flex items-center gap-3 rounded-2xl border border-neutral-200 bg-neutral-50 px-4 py-3 text-sm text-neutral-600 dark:border-neutral-700 dark:bg-neutral-800/70 dark:text-neutral-200">
              <svg
                className="h-8 w-8 text-primary-600 dark:text-primary-300"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.5}
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M9 12.75l2.25 2.25L15 10.5m3.75-1.5a6.75 6.75 0 11-13.5 0 6.75 6.75 0 0113.5 0z"
                />
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M6 20.25h12"
                />
              </svg>
              <div className="flex flex-col">
                <span className="font-semibold text-neutral-800 dark:text-neutral-100">
                  3-click promise
                </span>
                <span className="text-xs text-neutral-500 dark:text-neutral-400">
                  Input → Format → Process
                </span>
              </div>
              <InfoTooltip
                content="Select a source, choose a format, then process. Every decisive action stays within three focused clicks."
                placement="bottom"
              />
            </div>
          </div>

          <ol className="grid gap-3 md:grid-cols-3" role="list">
            {stepItems.map((step) => (
              <li
                key={step.id}
                className={`rounded-2xl border px-4 py-4 transition dark:border-neutral-700 ${
                  step.status === 'complete'
                    ? 'border-green-200 bg-green-50 dark:border-green-400/40 dark:bg-green-500/10'
                    : step.status === 'current'
                      ? 'border-primary-200 bg-primary-50/70 shadow-sm dark:border-primary-400/40 dark:bg-primary-500/10'
                      : 'border-neutral-200 bg-white/70 dark:border-neutral-700 dark:bg-neutral-900/50'
                }`}
              >
                <div className="flex items-start gap-3">
                  <span
                    className={`mt-0.5 flex h-8 w-8 items-center justify-center rounded-full border text-sm font-semibold ${
                      step.status === 'complete'
                        ? 'border-green-500 bg-green-500 text-white'
                        : step.status === 'current'
                          ? 'border-primary-500 bg-primary-600 text-white'
                          : 'border-neutral-300 bg-neutral-100 text-neutral-500 dark:border-neutral-600 dark:bg-neutral-800 dark:text-neutral-300'
                    }`}
                  >
                    {step.status === 'complete' ? (
                      <svg
                        className="h-4 w-4"
                        viewBox="0 0 20 20"
                        fill="currentColor"
                        aria-hidden="true"
                      >
                        <path
                          fillRule="evenodd"
                          d="M16.704 5.29a1 1 0 010 1.415l-7.25 7.25a1 1 0 01-1.414 0l-3.25-3.25a1 1 0 111.414-1.414L8.75 11.83l6.543-6.542a1 1 0 011.414 0z"
                          clipRule="evenodd"
                        />
                      </svg>
                    ) : (
                      step.id
                    )}
                  </span>
                  <div className="space-y-1">
                    <p className="text-xs font-semibold uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
                      Step {step.id}{' '}
                      {step.status === 'complete'
                        ? '· Complete'
                        : step.status === 'current'
                          ? '· In progress'
                          : ''}
                    </p>
                    <h2 className="text-base font-semibold text-neutral-900 dark:text-neutral-100">
                      {step.title}
                    </h2>
                    <p className="text-sm text-neutral-600 dark:text-neutral-300">
                      {step.description}
                    </p>
                    <p className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
                      {step.helper}
                    </p>
                  </div>
                </div>
              </li>
            ))}
          </ol>

          <div className="grid gap-4 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
            <div className="rounded-2xl border border-neutral-200 bg-white/70 p-5 shadow-sm transition dark:border-neutral-700 dark:bg-neutral-900/60">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm font-semibold text-neutral-900 dark:text-neutral-50">
                    Input source
                  </h2>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400">
                    Switch between direct text, file upload, or link extraction.
                  </p>
                </div>
                <InfoTooltip
                  content="Start with text, bring in documents, or pull an article link. Synapse keeps your most recent selection in focus."
                  placement="bottom"
                />
              </div>
              <div className="mt-4 grid gap-2 sm:grid-cols-3">
                <button
                  type="button"
                  onClick={() => selectInputMode('text')}
                  aria-pressed={inputMode === 'text'}
                  className={`flex items-start gap-3 rounded-xl border px-4 py-3 text-left transition focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 ${
                    inputMode === 'text'
                      ? 'border-primary-300 bg-primary-50 text-primary-900 shadow-sm dark:border-primary-400/40 dark:bg-primary-500/10 dark:text-primary-100'
                      : 'border-neutral-200 bg-white text-neutral-700 hover:border-neutral-300 hover:bg-neutral-50 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:border-neutral-600 dark:hover:bg-neutral-800'
                  }`}
                >
                  <span
                    className={`flex h-10 w-10 items-center justify-center rounded-lg ${
                      inputMode === 'text'
                        ? 'bg-primary-600 text-white'
                        : 'bg-neutral-100 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300'
                    }`}
                  >
                    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                      />
                    </svg>
                  </span>
                  <span className="text-left">
                    <span className="block text-sm font-semibold">Direct text</span>
                    <span className="mt-0.5 block text-xs text-neutral-500 dark:text-neutral-400">
                      Paste or type content
                    </span>
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => selectInputMode('file')}
                  aria-pressed={inputMode === 'file'}
                  className={`flex items-start gap-3 rounded-xl border px-4 py-3 text-left transition focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 ${
                    inputMode === 'file'
                      ? 'border-primary-300 bg-primary-50 text-primary-900 shadow-sm dark:border-primary-400/40 dark:bg-primary-500/10 dark:text-primary-100'
                      : 'border-neutral-200 bg-white text-neutral-700 hover:border-neutral-300 hover:bg-neutral-50 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:border-neutral-600 dark:hover:bg-neutral-800'
                  }`}
                >
                  <span
                    className={`flex h-10 w-10 items-center justify-center rounded-lg ${
                      inputMode === 'file'
                        ? 'bg-primary-600 text-white'
                        : 'bg-neutral-100 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300'
                    }`}
                  >
                    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
                      />
                    </svg>
                  </span>
                  <span className="text-left">
                    <span className="block text-sm font-semibold">Upload file</span>
                    <span className="mt-0.5 block text-xs text-neutral-500 dark:text-neutral-400">
                      TXT, PDF, DOCX up to 10MB
                    </span>
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => selectInputMode('url')}
                  aria-pressed={inputMode === 'url'}
                  className={`flex items-start gap-3 rounded-xl border px-4 py-3 text-left transition focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 ${
                    inputMode === 'url'
                      ? 'border-primary-300 bg-primary-50 text-primary-900 shadow-sm dark:border-primary-400/40 dark:bg-primary-500/10 dark:text-primary-100'
                      : 'border-neutral-200 bg-white text-neutral-700 hover:border-neutral-300 hover:bg-neutral-50 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:border-neutral-600 dark:hover:bg-neutral-800'
                  }`}
                >
                  <span
                    className={`flex h-10 w-10 items-center justify-center rounded-lg ${
                      inputMode === 'url'
                        ? 'bg-primary-600 text-white'
                        : 'bg-neutral-100 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300'
                    }`}
                  >
                    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9"
                      />
                    </svg>
                  </span>
                  <span className="text-left">
                    <span className="block text-sm font-semibold">URL extraction</span>
                    <span className="mt-0.5 block text-xs text-neutral-500 dark:text-neutral-400">
                      Paste a link to pull article text
                    </span>
                  </span>
                </button>
              </div>
              <p className="mt-3 text-xs text-neutral-500 dark:text-neutral-400">
                {inputMode === 'text'
                  ? 'Paste or type directly. Cmd/Ctrl + Enter runs processing instantly.'
                  : inputMode === 'file'
                    ? 'Upload TXT, PDF, or DOCX files up to 10MB and extract text with one click.'
                    : 'Point to an article URL and let Synapse extract the structure and full text.'}
              </p>
            </div>
            <div className="rounded-2xl border border-neutral-200 bg-white/70 p-5 shadow-sm transition dark:border-neutral-700 dark:bg-neutral-900/60">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm font-semibold text-neutral-900 dark:text-neutral-50">
                    Output formats
                  </h2>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400">
                    {formatSummary}
                  </p>
                </div>
                <InfoTooltip
                  content="Pick one or more presentation styles before processing. Presets keep you within a single click."
                  placement="bottom"
                />
              </div>
              <FormatQuickSelector
                selectedFormats={selectedFormats}
                onChangeFormats={handleFormatChange}
                className="mt-4"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Main content grid */}
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        {/* Input panel */}
        <section className="rounded-3xl border border-neutral-200 bg-white/90 p-8 shadow-soft transition dark:border-neutral-700 dark:bg-neutral-900/70">
          {inputMode === 'text' ? (
            <TextInputPanel
              key={textInputKey}
              onProcessingComplete={handleProcessingComplete}
              onMultiFormatComplete={handleMultiFormatComplete}
              onStreamingUpdate={handleStreamingUpdate}
              onProcessingError={handleProcessingError}
              initialText={extractedText}
              selectedFormats={selectedFormats}
              onInputStateChange={setHasTextInput}
            />
          ) : inputMode === 'file' ? (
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
        <section className="rounded-3xl border border-neutral-200 bg-white/90 p-8 shadow-soft transition dark:border-neutral-700 dark:bg-neutral-900/70">
          <div className="grid gap-6">
            {/* Header with view mode toggle */}
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="font-display text-2xl font-semibold text-neutral-900">
                  {viewMode === 'comparison' ? 'Comparison View' : 'Processed output'}
                </h2>
                <p className="mt-1 text-sm text-neutral-600">
                  {inputMode === 'text'
                    ? 'Your transformed text will appear here after processing'
                    : 'Process extracted content with Chrome AI to see results'}
                </p>
              </div>

              {/* View mode toggle (show always, disabled when no data) */}
              {processedResult && (
                <div className="flex gap-2 rounded-xl border border-neutral-200 bg-white p-1">
                  <button
                    type="button"
                    onClick={() => setViewMode('output')}
                    aria-pressed={viewMode === 'output'}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                      viewMode === 'output'
                        ? 'bg-primary-600 text-white shadow-sm'
                        : 'text-neutral-600 hover:bg-neutral-50 hover:text-neutral-900'
                    }`}
                  >
                    Single
                  </button>
                  <button
                    type="button"
                    onClick={() => originalText && setViewMode('comparison')}
                    disabled={!originalText}
                    aria-pressed={viewMode === 'comparison'}
                    title={!originalText ? 'Comparison view is only available after processing text' : 'View side-by-side comparison'}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                      viewMode === 'comparison'
                        ? 'bg-primary-600 text-white shadow-sm'
                        : !originalText
                        ? 'text-neutral-400 cursor-not-allowed opacity-50'
                        : 'text-neutral-600 hover:bg-neutral-50 hover:text-neutral-900'
                    }`}
                  >
                    Comparison
                  </button>
                </div>
              )}
            </div>

            {/* Output content with transitions */}
            <div className="transition-opacity duration-300 ease-in-out">
              {isStreaming || Object.keys(streamingResults).length > 0 ? (
                // Show streaming results
                <FormattedOutput
                  results={streamingResults}
                  formats={selectedFormats}
                  isLoading={new Map(
                    selectedFormats.map((f) => [f, !completedFormats.has(f)])
                  )}
                  onClear={handleClearResults}
                />
              ) : processedResults ? (
                <FormattedOutput
                  results={processedResults}
                  formats={selectedFormats}
                  onClear={handleClearResults}
                />
              ) : processedResult && viewMode === 'comparison' && originalText ? (
                <ComparisonView
                  originalText={originalText}
                  simplifiedText={processedResult}
                />
              ) : processedResult ? (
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
                    onClick={handleClearResults}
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
              <div className="rounded-xl border border-red-200 bg-red-50 p-6 dark:border-red-500/40 dark:bg-red-500/10">
                <div className="flex items-start gap-3">
                  <svg
                    className="mt-0.5 h-5 w-5 flex-shrink-0 text-red-500 dark:text-red-300"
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
                    <p className="font-semibold text-red-900 dark:text-red-200">Processing failed</p>
                    <p className="mt-1 text-sm text-red-800 dark:text-red-200/80">
                      {processingError.message}
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex min-h-[300px] items-center justify-center rounded-xl border-2 border-dashed border-neutral-300 bg-neutral-50 dark:border-neutral-700 dark:bg-neutral-900">
                <div className="text-center">
                  <svg
                    className="mx-auto h-12 w-12 text-neutral-400 dark:text-neutral-500"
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
                  <p className="mt-4 text-sm font-medium text-neutral-600 dark:text-neutral-300">
                    No output yet
                  </p>
                  <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
                    {inputMode === 'text'
                      ? 'Process some text to see results here'
                      : 'Extract and process content to see results here'}
                  </p>
                </div>
              </div>
              )}
            </div>
          </div>
        </section>
      </div>

      <ProcessingHistoryPanel
        entries={historyEntries}
        onToggleFavorite={toggleHistoryFavorite}
        onClearHistory={clearHistoryEntries}
        onExportHistory={handleHistoryExport}
        onRestoreEntry={handleHistoryRestore}
      />

      {/* Info section */}
      <section className="rounded-2xl border border-dashed border-primary-200 bg-primary-50/50 p-6 dark:border-primary-400/40 dark:bg-primary-500/10">
        <div className="flex items-start gap-4">
          <div className="rounded-lg bg-primary-100 p-2 dark:bg-primary-500/15">
            <svg
              className="h-5 w-5 text-primary-600 dark:text-primary-300"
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
            <h3 className="font-semibold text-neutral-900 dark:text-neutral-100">
              {inputMode === 'text' ? 'Keyboard shortcuts' : inputMode === 'file' ? 'Supported formats' : 'Note about CORS'}
            </h3>
            {inputMode === 'text' ? (
              <div className="mt-2 grid gap-2 text-sm text-neutral-700 dark:text-neutral-300 sm:grid-cols-2">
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
            ) : inputMode === 'file' ? (
              <p className="mt-2 text-sm text-neutral-700 dark:text-neutral-300">
                Supported: TXT, PDF, DOCX files up to 10MB. Files are processed securely with content validation and automatic retry for failed extractions.
              </p>
            ) : (
              <p className="mt-2 text-sm text-neutral-700 dark:text-neutral-300">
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
