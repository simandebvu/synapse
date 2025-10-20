import { useRef, useEffect, useState } from 'react'
import { useTextInput } from '@/hooks/useTextInput'
import { useRewriter } from '@/hooks/useRewriter'
import { CharacterCounter } from './CharacterCounter'
import { ValidationMessage } from './ValidationMessage'
import { StatusIndicator } from './StatusIndicator'
import { ExampleContentMenu } from './ExampleContentMenu'
import type { ExampleContent } from '@/constants/exampleContent'

interface TextInputPanelProps {
  onProcessingComplete?: (result: string, originalText: string) => void
  onProcessingError?: (error: Error) => void
  initialText?: string
}

export const TextInputPanel = ({ onProcessingComplete, onProcessingError, initialText = '' }: TextInputPanelProps) => {
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const [showClearConfirm, setShowClearConfirm] = useState(false)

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

  // Update text when initialText changes (from file extraction)
  useEffect(() => {
    if (initialText && initialText.length > 0) {
      setText(initialText)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialText])

  // Rewriter hook - auto-initialize
  const rewriter = useRewriter(true, {
    tone: 'as-is',
    format: 'as-is',
    length: 'as-is',
    language: 'en',
  })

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

    try {
      // Check if rewriter is ready
      if (!rewriter.isReady) {
        setStatus('initializing')
        await rewriter.initialize()
      }

      // Start rewriting
      setStatus('processing')
      const result = await rewriter.rewrite(text)

      // Success - pass both result and original text
      setStatus('success')
      onProcessingComplete?.(result, originalTextSnapshot)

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
      return 'border-red-300 focus:border-red-500 focus:ring-red-500'
    }
    if (warningMessage) {
      return 'border-orange-300 focus:border-orange-500 focus:ring-orange-500'
    }
    return 'border-neutral-300 focus:border-primary-500 focus:ring-primary-500'
  }

  return (
    <div className="grid gap-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-semibold text-neutral-900">Input text</h2>
          <p className="mt-1 text-sm text-neutral-600">
            Paste or type the text you want to process. Maximum 10,000 words.
          </p>
        </div>

        <ExampleContentMenu onSelectExample={handleExampleSelect} disabled={isDisabled} />
      </div>

      {/* Textarea */}
      <div className="grid gap-3">
        <textarea
          ref={textareaRef}
          value={text}
          onChange={(e) => setText(e.target.value)}
          disabled={isDisabled}
          placeholder="Paste or type your text here..."
          className={`w-full rounded-xl border bg-white px-4 py-3 text-neutral-900 placeholder-neutral-400 transition focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:bg-neutral-50 disabled:text-neutral-500 ${getBorderColor()}`}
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
          status === 'error' && rewriter.error
            ? rewriter.error.message
            : undefined
        }
      />

      {/* Actions */}
      <div className="flex flex-wrap items-center gap-3">
        {/* Submit button */}
        <button
          type="button"
          onClick={handleSubmit}
          disabled={isDisabled || !text || (validation !== null && !validation.isValid)}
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
        {!rewriter.isReady && (
          <div className="ml-auto flex items-center gap-2 text-sm text-neutral-600">
            <span
              className={`h-2.5 w-2.5 rounded-full ${
                rewriter.availability === 'available'
                  ? 'bg-green-500'
                  : rewriter.availability === 'downloadable'
                    ? 'bg-yellow-500'
                    : 'bg-red-500'
              }`}
              aria-hidden="true"
            />
            <span>
              Rewriter API:{' '}
              {rewriter.availability === 'available'
                ? 'Ready'
                : rewriter.availability === 'downloadable'
                  ? 'Downloading...'
                  : 'Unavailable'}
            </span>
          </div>
        )}
      </div>
    </div>
  )
}
