import { useState, useEffect, useCallback } from 'react'
import { InlineHelp } from '@/components/common/InlineHelp'
import { useWritingTools, type WritingToolResult } from '@/hooks/useWritingTools'
import { WritingToolSelector } from './WritingToolSelector'
import { ToneSelector } from './ToneSelector'
import { getWritingToolConfig, WRITING_TOOL_EXAMPLES } from '@/constants/writingTools'

interface WritingToolsPanelProps {
  initialText?: string
  onProcessingComplete?: (result: string, original: string) => void
  className?: string
}

// Animation duration for progress bar transitions
const PROGRESS_BAR_ANIMATION_DURATION = 300 // milliseconds

/**
 * WritingToolsPanel - Main component for writing assistance tools
 * Provides a complete interface for selecting and using writing tools
 */
export const WritingToolsPanel = ({
  initialText = '',
  onProcessingComplete,
  className = '',
}: WritingToolsPanelProps) => {
  const writingTools = useWritingTools(true)
  const [inputText, setInputText] = useState(initialText)

  // Update input text when initialText changes
  useEffect(() => {
    if (initialText) {
      setInputText(initialText)
    }
  }, [initialText])

  // Wrap in useCallback to avoid dependency warnings and unnecessary re-renders
  const getProcessedText = useCallback((result: WritingToolResult): string => {
    if (!result) return ''
    if (typeof result === 'string') return result
    if ('corrected' in result) return result.corrected
    if ('adjusted' in result) return result.adjusted
    if ('expanded' in result) return result.expanded
    // For key-points and suggestions, format as readable text
    if (Array.isArray(result)) {
      if (result.length > 0) {
        const first = result[0]
        if ('point' in first) {
          // KeyPoint[]
          return result
            .map((kp, i) => {
              if ('point' in kp) {
                return `${i + 1}. [${kp.importance.toUpperCase()}] ${kp.point}`
              }
              return ''
            })
            .filter(Boolean)
            .join('\n\n')
        }
        if ('suggestion' in first) {
          // WritingSuggestion[]
          return result
            .map((s, i) => {
              if ('suggestion' in s) {
                return (
                  `${i + 1}. [${s.category.toUpperCase()} - ${s.priority.toUpperCase()}]\n` +
                  `   Issue: ${s.issue}\n` +
                  `   Suggestion: ${s.suggestion}` +
                  (s.example ? `\n   Example: ${s.example}` : '')
                )
              }
              return ''
            })
            .filter(Boolean)
            .join('\n\n')
        }
      }
    }
    return ''
  }, []) // No dependencies - pure function based on input

  const handleProcess = async () => {
    if (!inputText.trim()) {
      return
    }

    try {
      await writingTools.process(inputText)
    } catch (error) {
      console.error('Processing failed:', error)
    }
  }

  // Watch for result changes and notify parent
  useEffect(() => {
    if (writingTools.result && onProcessingComplete) {
      const processedText = getProcessedText(writingTools.result)
      onProcessingComplete(processedText, writingTools.originalText)
    }
  }, [writingTools.result, onProcessingComplete, writingTools.originalText, getProcessedText])

  const handleLoadExample = () => {
    if (!writingTools.selectedTool) return

    const exampleText = WRITING_TOOL_EXAMPLES[writingTools.selectedTool]
    setInputText(exampleText)
  }

  const selectedToolConfig = writingTools.selectedTool
    ? getWritingToolConfig(writingTools.selectedTool)
    : null

  const canProcess =
    writingTools.selectedTool &&
    inputText.trim() &&
    writingTools.isReady &&
    (!writingTools.selectedTool || writingTools.selectedTool !== 'tone-adjust' || writingTools.selectedTone)

  // Check if APIs are unavailable
  const isUnavailable =
    writingTools.availability.promptApi === 'unavailable' ||
    writingTools.availability.rewriterApi === 'unavailable'

  return (
    <div className={`space-y-6 ${className}`}>
      {/* API Unavailable Warning */}
      {isUnavailable && (
        <div className="rounded-lg border border-yellow-200 bg-yellow-50 p-4">
          <div className="flex items-start gap-3">
            <div className="flex h-6 w-6 items-center justify-center rounded-full bg-yellow-100">
              <svg
                className="h-4 w-4 text-yellow-600"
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
            </div>
            <div className="flex-1">
              <h4 className="text-sm font-semibold text-yellow-900">
                Chrome AI APIs Not Available
              </h4>
              <p className="mt-1 text-sm text-yellow-800">
                Writing tools require Chrome built-in AI APIs. Please ensure you're using Chrome
                Canary with the required flags enabled.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Tool Selection */}
      <WritingToolSelector
        selectedTool={writingTools.selectedTool}
        onSelectTool={writingTools.selectTool}
        disabled={!writingTools.isReady || writingTools.isProcessing}
      />

      {/* Tone Selection (only for tone-adjust tool) */}
      {writingTools.selectedTool === 'tone-adjust' && (
        <ToneSelector
          selectedTone={writingTools.selectedTone}
          onSelectTone={writingTools.selectTone}
          disabled={!writingTools.isReady || writingTools.isProcessing}
        />
      )}

      {/* Text Input */}
      {writingTools.selectedTool && (
        <div>
          <div className="mb-2 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <label htmlFor="input-text" className="text-sm font-medium text-neutral-700">
                Enter your text
              </label>
              <InlineHelp label="Tips for writing tool inputs">
                Keep inputs under 1,500 words for faster responses. Results replace the textarea
                once processing finishes—you can copy them directly or send them back to the main
                workspace.
              </InlineHelp>
            </div>
            <button
              type="button"
              onClick={handleLoadExample}
              disabled={writingTools.isProcessing}
              className="flex items-center gap-2 rounded-lg border border-primary-300 bg-primary-50 px-3 py-1.5 text-sm font-medium text-primary-700 transition-colors hover:bg-primary-100 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <svg
                className="h-4 w-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M13 10V3L4 14h7v7l9-11h-7z"
                />
              </svg>
              Load Example
            </button>
          </div>
          <textarea
            id="input-text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            disabled={writingTools.isProcessing}
            placeholder={`Enter or paste text to ${selectedToolConfig?.label.toLowerCase()}...`}
            className="h-48 w-full rounded-lg border border-neutral-300 px-4 py-3 text-base text-neutral-900 placeholder-neutral-400 shadow-sm transition-colors focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500 disabled:cursor-not-allowed disabled:bg-neutral-50 disabled:text-neutral-500"
            rows={8}
          />
          <div className="mt-2 flex items-center justify-between text-sm text-neutral-600">
            <span>{inputText.length} characters</span>
            {selectedToolConfig?.estimatedTime && (
              <span className="text-neutral-500">
                Estimated time: {selectedToolConfig.estimatedTime}
              </span>
            )}
          </div>
        </div>
      )}

      {/* Process Button */}
      {writingTools.selectedTool && (
        <div className="flex gap-3">
          <button
            type="button"
            onClick={handleProcess}
            disabled={!canProcess || writingTools.isProcessing}
            className="flex-1 rounded-lg bg-primary-500 px-6 py-3 text-base font-semibold text-white shadow-md transition-all hover:bg-primary-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:bg-neutral-300 disabled:text-neutral-500 disabled:shadow-none"
          >
            {writingTools.isProcessing ? (
              <span className="flex items-center justify-center gap-2">
                <svg
                  className="h-5 w-5 animate-spin"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                  />
                </svg>
                Processing...
              </span>
            ) : (
              `${selectedToolConfig?.label} Text`
            )}
          </button>
          {writingTools.result && (
            <button
              type="button"
              onClick={writingTools.clear}
              className="rounded-lg border-2 border-neutral-300 bg-white px-6 py-3 text-base font-medium text-neutral-700 transition-colors hover:bg-neutral-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-neutral-500 focus-visible:ring-offset-2"
            >
              Clear
            </button>
          )}
        </div>
      )}

      {/* Progress Bar */}
      {writingTools.isProcessing && writingTools.progress > 0 && (
        <div className="overflow-hidden rounded-full bg-neutral-200">
          <div
            className="h-2 rounded-full bg-primary-500 transition-all"
            style={{
              width: `${writingTools.progress * 100}%`,
              transitionDuration: `${PROGRESS_BAR_ANIMATION_DURATION}ms`
            }}
          />
        </div>
      )}

      {/* Error Display */}
      {writingTools.error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4">
          <div className="flex items-start gap-3">
            <div className="flex h-6 w-6 items-center justify-center rounded-full bg-red-100">
              <svg
                className="h-4 w-4 text-red-600"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </div>
            <div className="flex-1">
              <h4 className="text-sm font-semibold text-red-900">Processing Error</h4>
              <p className="mt-1 text-sm text-red-800">{writingTools.error.message}</p>
            </div>
            <button
              type="button"
              onClick={writingTools.clearError}
              className="text-sm font-medium text-red-600 hover:text-red-700"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* Success message - results shown in output panel */}
      {writingTools.result && !writingTools.error && (
        <div className="rounded-lg border border-green-200 bg-green-50 p-4">
          <div className="flex items-start gap-3">
            <div className="flex h-6 w-6 items-center justify-center rounded-full bg-green-100">
              <svg
                className="h-4 w-4 text-green-600"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M5 13l4 4L19 7"
                />
              </svg>
            </div>
            <div className="flex-1">
              <h4 className="text-sm font-semibold text-green-900">Processing Complete!</h4>
              <p className="mt-1 text-sm text-green-800">
                Check the output panel on the right to see your {selectedToolConfig?.label.toLowerCase()} results.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
