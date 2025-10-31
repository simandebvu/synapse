import { useRef, useEffect, useState } from 'react'
import { InlineHelp } from '@/components/common/InlineHelp'
import { useTextInput } from '@/hooks/useTextInput'
import { useFormatTransform } from '@/hooks/useFormatTransform'
import { CharacterCounter } from './CharacterCounter'
import { ValidationMessage } from './ValidationMessage'
import { StatusIndicator } from './StatusIndicator'
import { ExampleContentMenu } from './ExampleContentMenu'
import { loadPreferences } from '@/lib/storage/preferences'
import type { ExampleContent } from '@/constants/exampleContent'
import type { FormatType } from '@/lib/chrome-ai/types'
import type {
  OperationProgress,
  MultiFormatProgress,
  AggregateProgress,
} from '@/lib/chrome-ai/types/progress'

interface TextInputPanelProps {
  onProcessingComplete?: (result: string, originalText: string) => void
  onMultiFormatComplete?: (
    results: Partial<Record<FormatType, string>>,
    originalText: string
  ) => void
  onStreamingUpdate?: (format: FormatType, content: string, isComplete: boolean) => void
  onProcessingError?: (error: Error) => void
  initialText?: string
  selectedFormats?: FormatType[]
  targetLanguage?: string
  onInputStateChange?: (hasText: boolean) => void
  onProcessingStart?: () => void
  onOperationProgress?: (progress: OperationProgress | null) => void
  onMultiFormatProgress?: (
    formatProgress: Map<FormatType, MultiFormatProgress>,
    aggregateProgress: AggregateProgress | null
  ) => void
}

export const TextInputPanel = ({
  onProcessingComplete,
  onMultiFormatComplete,
  onStreamingUpdate,
  onProcessingError,
  initialText = '',
  selectedFormats: propSelectedFormats,
  targetLanguage,
  onInputStateChange,
  onProcessingStart,
  onOperationProgress,
  onMultiFormatProgress,
}: TextInputPanelProps) => {
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const [showClearConfirm, setShowClearConfirm] = useState(false)
  const [selectedFormats, setSelectedFormats] = useState<FormatType[]>(['paragraphs'])

  // Text input hook
  const {
    text,
    setText,
    clearText,
    stats,
    validation,
    warningMessage,
    status,
    setStatus,
    elapsedTime,
    handleExampleLoad,
    startProcessing,
    resetProcessing,
  } = useTextInput({
    validateOnChange: true,
    initialText,
  })

  // Load format preferences on mount
  useEffect(() => {
    if (!propSelectedFormats) {
      const prefs = loadPreferences()
      setSelectedFormats(prefs.formatSelection || ['paragraphs'])
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Update selected formats when prop changes
  useEffect(() => {
    if (propSelectedFormats) {
      setSelectedFormats(propSelectedFormats)
    }
  }, [propSelectedFormats])

  // Update text when initialText changes (from file extraction)
  useEffect(() => {
    if (initialText && initialText.length > 0) {
      setText(initialText)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialText])

  useEffect(() => {
    onInputStateChange?.(text.trim().length > 0)
  }, [text, onInputStateChange])

  const preferenceSnapshot = loadPreferences()

  // Format transform hook - auto-initialize with reading level
  const formatTransform = useFormatTransform(true, {
    readingLevel: preferenceSnapshot.readingLevel || undefined,
    targetLanguage: targetLanguage || preferenceSnapshot.targetLanguage || undefined,
  })

  // Pass progress updates to parent
  useEffect(() => {
    onOperationProgress?.(formatTransform.operationProgress)
  }, [formatTransform.operationProgress, onOperationProgress])

  useEffect(() => {
    onMultiFormatProgress?.(
      formatTransform.multiFormatProgress,
      formatTransform.aggregateProgress
    )
  }, [
    formatTransform.multiFormatProgress,
    formatTransform.aggregateProgress,
    onMultiFormatProgress,
  ])

  // Handle paste event
  useEffect(() => {
    const textarea = textareaRef.current
    if (!textarea) return

    const handlePaste = (event: ClipboardEvent) => {
      event.preventDefault()
      const pastedText = event.clipboardData?.getData('text/plain') || ''

      // Simple sanitization
      const sanitized = pastedText
        // eslint-disable-next-line no-control-regex
        .replace(/[\x00-\x08\x0B-\x0C\x0E-\x1F]/g, '')
        .replace(/\r\n/g, '\n')
        .replace(/\r/g, '\n')
        .replace(/\n{3,}/g, '\n\n')

      // Insert at cursor position
      const start = textarea.selectionStart
      const end = textarea.selectionEnd
      const newText = text.substring(0, start) + sanitized + text.substring(end)
      setText(newText)

      // Update cursor position
      const newCursorPos = start + sanitized.length
      setTimeout(() => {
        textarea.selectionStart = newCursorPos
        textarea.selectionEnd = newCursorPos
      }, 0)
    }

    textarea.addEventListener('paste', handlePaste)
    return () => textarea.removeEventListener('paste', handlePaste)
  }, [text, setText])

  // Handle keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      // Cmd/Ctrl + Enter to submit
      if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
        event.preventDefault()
        handleSubmit()
      }

      // Cmd/Ctrl + K to clear
      if ((event.metaKey || event.ctrlKey) && event.key === 'k') {
        event.preventDefault()
        handleClear()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text])

  // Handle example content selection
  const handleExampleSelect = (example: ExampleContent) => {
    handleExampleLoad(example.text)
    textareaRef.current?.focus()
  }

  // Handle clear button
  const handleClear = () => {
    // Show confirmation for large text
    if (text.length > 1000 && !showClearConfirm) {
      setShowClearConfirm(true)
      return
    }

    clearText()
    setShowClearConfirm(false)
    textareaRef.current?.focus()
  }

  // Handle submit
  const handleSubmit = async () => {
    // Start processing (validates first)
    const isValid = startProcessing()
    if (!isValid) {
      return
    }

    // Store the original text before processing
    const originalTextSnapshot = text
    const preferences = loadPreferences()
    const readingLevelPreference = preferences.readingLevel || undefined
    const effectiveTargetLanguage =
      targetLanguage || preferences.targetLanguage || undefined

    try {
      // Check if format transform service is ready
      if (!formatTransform.isReady) {
        setStatus('initializing')
        await formatTransform.initialize({
          readingLevel: readingLevelPreference,
          targetLanguage: effectiveTargetLanguage,
        })
      }

      // Start transformation
      setStatus('processing')
      onProcessingStart?.()

      if (selectedFormats.length === 1) {
        // Single format - use legacy callback (non-streaming for simplicity)
        const result = await formatTransform.transformToFormat(
          text,
          selectedFormats[0],
          {
            readingLevel: readingLevelPreference,
            targetLanguage: effectiveTargetLanguage,
          }
        )

        // Success - pass both result and original text
        setStatus('success')
        onProcessingComplete?.(result, originalTextSnapshot)
      } else {
        const aggregatedResults: Partial<Record<FormatType, string>> = {}

        // Multiple formats - use streaming for better UX
        await formatTransform.transformToMultipleFormatsStreaming(
          text,
          selectedFormats,
          (format, content, isComplete) => {
            console.log('[TextInputPanel] Streaming callback:', format, 'isComplete:', isComplete, 'content length:', content.length)
            if (isComplete) {
              aggregatedResults[format] = content
              console.log('[TextInputPanel] ✅ Format SAVED to aggregatedResults:', format, 'Content length:', content.length)
            } else {
              console.log('[TextInputPanel] ⏳ Format streaming (not saved yet):', format)
            }
            // Pass streaming updates to parent
            onStreamingUpdate?.(format, content, isComplete)
          },
          {
            readingLevel: readingLevelPreference,
            targetLanguage: effectiveTargetLanguage,
          }
        )

        // Success
        console.log('[TextInputPanel] All formats complete. Results:', Object.keys(aggregatedResults), 'Lengths:', Object.fromEntries(Object.entries(aggregatedResults).map(([k, v]) => [k, v.length])))
        setStatus('success')
        onMultiFormatComplete?.(aggregatedResults, originalTextSnapshot)
      }

      // Reset after a delay
      setTimeout(() => {
        resetProcessing()
      }, 3000)
    } catch (error) {
      setStatus('error')
      const err = error instanceof Error ? error : new Error('Processing failed')
      onProcessingError?.(err)

      // Reset after a delay
      setTimeout(() => {
        resetProcessing()
      }, 5000)
    }
  }

  // Calculate if processing is in progress
  const isProcessing = status === 'validating' || status === 'initializing' || status === 'processing'

  // Check if textarea should be disabled
  const isDisabled = isProcessing

  // Get border color based on validation state
  const getBorderColor = () => {
    if (validation && !validation.isValid && text.length > 0) {
      return 'border-red-300 focus:border-red-500 focus:ring-red-500 dark:border-red-500/70 dark:focus:border-red-400 dark:focus:ring-red-400'
    }
    if (warningMessage) {
      return 'border-orange-300 focus:border-orange-500 focus:ring-orange-500 dark:border-orange-500/60 dark:focus:border-orange-400 dark:focus:ring-orange-400'
    }
    return 'border-neutral-300 focus:border-primary-500 focus:ring-primary-500 dark:border-neutral-700 dark:focus:border-primary-400 dark:focus:ring-primary-400'
  }

  return (
    <div className="grid gap-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="font-display text-2xl font-semibold text-neutral-900 dark:text-neutral-100">
              Input text
            </h2>
            <InlineHelp label="What can I do in the text input panel?">
              Paste or type text that you want to rewrite or translate. Use ⌘/Ctrl + Enter to
              process and ⌘/Ctrl + K to clear. Synapse sanitizes pasted content to remove stray
              control characters automatically.
            </InlineHelp>
          </div>
          <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-300">
            Paste or type the text you want to process. Maximum 10,000 words.
          </p>
        </div>

        <ExampleContentMenu onSelectExample={handleExampleSelect} disabled={isDisabled} />
      </div>

      {/* API Setup Banner */}
      {formatTransform.availability === 'unavailable' && (
        <div className="rounded-xl border border-orange-200 bg-orange-50 p-4">
          <div className="flex items-start gap-3">
            <svg
              className="mt-0.5 h-5 w-5 flex-shrink-0 text-orange-600"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
              />
            </svg>
            <div className="flex-1">
              <p className="font-semibold text-orange-900">Chrome built-in AI isn’t ready yet</p>
              <p className="mt-1 text-sm text-orange-800">
                Update Chrome and switch on its built-in AI features before running this workspace.
              </p>
              <ol className="mt-2 space-y-1 text-sm text-orange-800">
                <li>1. Open Chrome settings and visit <strong>About Chrome</strong> to install the latest build.</li>
                <li>2. In settings, search for <strong>Built-in AI</strong> (or Experimental AI features) and turn it on.</li>
                <li>3. If you don’t see the toggle, try Chrome Dev/Canary or ask your administrator to enable it.</li>
                <li>4. Restart Chrome completely, then reopen Synapse.</li>
              </ol>
            </div>
          </div>
        </div>
      )}

      {/* Downloading Banner */}
      {formatTransform.availability === 'downloadable' && !formatTransform.isReady && (
        <div className="rounded-xl border border-blue-200 bg-blue-50 p-4">
          <div className="flex items-start gap-3">
            <svg
              className="mt-0.5 h-5 w-5 flex-shrink-0 animate-spin text-blue-600"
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
            <div className="flex-1">
              <p className="font-semibold text-blue-900">Downloading Gemini Nano Model</p>
              <p className="mt-1 text-sm text-blue-800">
                The AI model is being downloaded to your device. This happens once and takes a few minutes.
                You can continue using other features while it downloads.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Textarea */}
      <div className="grid gap-3">
        <textarea
          ref={textareaRef}
          value={text}
          onChange={(e) => setText(e.target.value)}
          disabled={isDisabled}
          placeholder="Paste or type your text here..."
          className={`w-full rounded-xl border bg-white px-4 py-3 text-neutral-900 placeholder-neutral-400 transition focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:bg-neutral-50 disabled:text-neutral-500 dark:bg-neutral-900/70 dark:text-neutral-100 dark:placeholder-neutral-500 dark:disabled:bg-neutral-900/40 dark:disabled:text-neutral-500 ${getBorderColor()}`}
          rows={12}
          aria-label="Text input"
          aria-invalid={validation && !validation.isValid ? 'true' : 'false'}
          aria-describedby={validation && !validation.isValid ? 'validation-error' : undefined}
        />

        {/* Character counter */}
        <CharacterCounter stats={stats} showWarning={true} />
      </div>

      {/* Warning message */}
      {warningMessage && !validation?.error && (
        <ValidationMessage message={warningMessage} type="warning" />
      )}

      {/* Validation error */}
      {validation && !validation.isValid && text.length > 0 && (
        <div id="validation-error">
          <ValidationMessage message={validation.error || 'Invalid input'} type="error" />
        </div>
      )}

      {/* Status indicator */}
      <StatusIndicator
        status={status}
        elapsedTime={elapsedTime || undefined}
        message={
          status === 'error' && formatTransform.error
            ? formatTransform.error.message
            : undefined
        }
      />

      {/* Actions */}
      <div className="flex flex-wrap items-center gap-3">
        {/* Submit button */}
        <button
          type="button"
          onClick={handleSubmit}
          disabled={
            isDisabled ||
            !text ||
            (validation !== null && !validation.isValid) ||
            !formatTransform.isReady
          }
          className="flex items-center gap-2 rounded-xl bg-primary-600 px-6 py-3 text-sm font-semibold text-white shadow-soft transition hover:bg-primary-700 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-primary-600"
          title={!formatTransform.isReady ? 'Chrome built-in AI features need to finish initializing before you can process text.' : undefined}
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
          <span>Process text</span>
          <span className="text-xs text-primary-200">(⌘↵)</span>
        </button>

        {/* Clear button */}
        {showClearConfirm ? (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleClear}
              className="rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700"
            >
              Confirm clear
            </button>
            <button
              type="button"
              onClick={() => setShowClearConfirm(false)}
              className="rounded-xl border border-neutral-300 px-4 py-2.5 text-sm font-medium text-neutral-700 transition hover:bg-neutral-50"
            >
              Cancel
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={handleClear}
            disabled={!text || isDisabled}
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
            <span>Clear</span>
            <span className="text-xs text-neutral-500">(⌘K)</span>
          </button>
        )}

        {/* API Status */}
        {!formatTransform.isReady && (
          <div className="ml-auto flex flex-col items-end gap-1">
            <div className="flex items-center gap-2 text-sm text-neutral-600">
              <span
                className={`h-2.5 w-2.5 rounded-full ${
                  formatTransform.availability === 'available' || formatTransform.availability === 'readily'
                    ? 'bg-green-500'
                    : formatTransform.availability === 'downloadable'
                      ? 'bg-yellow-500 animate-pulse'
                      : 'bg-red-500'
                }`}
                aria-hidden="true"
              />
              <span>
                Prompt API:{' '}
                {formatTransform.availability === 'available' || formatTransform.availability === 'readily'
                  ? 'Ready'
                  : formatTransform.availability === 'downloadable'
                    ? 'Downloading model...'
                    : 'Unavailable'}
              </span>
            </div>

            {/* Download progress bar */}
            {formatTransform.availability === 'downloadable' && (
              <div className="w-56">
                {formatTransform.downloadProgress ? (
                  // Show actual progress if available
                  <>
                    <div className="flex items-center justify-between text-xs text-neutral-500">
                      <span>
                        {((formatTransform.downloadProgress.loaded / formatTransform.downloadProgress.total) * 100).toFixed(0)}%
                      </span>
                      <span>
                        {(formatTransform.downloadProgress.loaded / 1024 / 1024).toFixed(1)} MB / {(formatTransform.downloadProgress.total / 1024 / 1024).toFixed(1)} MB
                      </span>
                    </div>
                    <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-neutral-200">
                      <div
                        className="h-full bg-primary-600 transition-all duration-300"
                        style={{
                          width: `${(formatTransform.downloadProgress.loaded / formatTransform.downloadProgress.total) * 100}%`,
                        }}
                      />
                    </div>
                  </>
                ) : (
                  // Show indeterminate progress if no progress data available
                  <>
                    <div className="text-xs text-neutral-500">
                      Downloading model... (typically ~2-3 GB, may take a few minutes)
                    </div>
                    <div className="relative mt-1 h-2 w-full overflow-hidden rounded-full bg-neutral-200">
                      <div className="absolute h-full w-full">
                        <div className="h-full w-1/3 animate-pulse bg-primary-600" />
                      </div>
                    </div>
                  </>
                )}
              </div>
            )}

            {/* Help text for unavailable status */}
            {formatTransform.availability === 'unavailable' && (
              <a
                href="chrome://flags/#optimization-guide-on-device-model"
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs text-primary-600 hover:text-primary-700 hover:underline"
              >
                Enable in chrome://flags
              </a>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
