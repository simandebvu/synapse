import { useState, useEffect, useMemo, useRef, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { TextInputPanel } from '@/components/input/TextInputPanel'
import { FileUploadDropzone } from '@/components/input/FileUploadDropzone'
import { FileList } from '@/components/input/FileList'
import { URLInput } from '@/components/content/URLInput'
import { ExtractedContent } from '@/components/content/ExtractedContent'
import { FormattedOutput } from '@/components/output'
import { FormatQuickSelector } from '@/components/workspace/FormatQuickSelector'
import { ProcessingHistoryPanel } from '@/components/history/ProcessingHistoryPanel'
import { ComparisonView } from '@/components/content/ComparisonView'
import { EmptyState, ProcessingState, SuccessMessage, MultiFormatProgress, type SuccessMetric } from '@/components/ui'
import { useFileUpload } from '@/hooks/useFileUpload'
import { useContentExtraction } from '@/hooks/useContentExtraction'
import { useProcessingHistory } from '@/hooks/useProcessingHistory'
import { useToast } from '@/hooks/useToast'
import {
  loadPreferences,
  persistPreferences,
  PreferenceKey,
  preferencesStorage,
} from '@/lib/storage/preferences'
import { FORMAT_OPTIONS, getFormatLabels } from '@/constants/formats'
import { LanguageSelector, type LanguageSelectorValue } from '@/components/input/LanguageSelector'
import { LANGUAGE_OPTIONS, findLanguageByCode } from '@/constants/languages'
import type { FormatType } from '@/lib/chrome-ai/types'
import type { ProcessingHistoryEntry, ProcessingHistorySource } from '@/lib/storage/history'
import type {
  OperationProgress,
  MultiFormatProgress as MultiFormatProgressType,
  AggregateProgress,
} from '@/lib/chrome-ai/types/progress'

type InputMode = 'text' | 'file' | 'url' | 'writing-tools'
type ViewMode = 'output' | 'comparison'

const DEFAULT_SAMPLE_TEXT = `Chrome's built-in AI can reshape dense product guides into approachable explanations for every reader. Paste a tricky paragraph here and Synapse will reformat it for you.`
const DEFAULT_TRANSITION = { duration: 0.2, ease: 'easeOut' } as const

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
  const [targetLanguage, setTargetLanguage] = useState<string>('en')
  const [favoriteLanguages, setFavoriteLanguages] = useState<string[]>([])
  const [processingError, setProcessingError] = useState<Error | null>(null)
  const [extractedText, setExtractedText] = useState<string>('')
  const [textInputKey, setTextInputKey] = useState(0) // Key to force re-render
  const [hasTextInput, setHasTextInput] = useState(false)
  const [lastProcessingSource, setLastProcessingSource] =
    useState<ProcessingHistorySource>('text')
  const [processingStartedAt, setProcessingStartedAt] = useState<number | null>(null)
  const [lastSuccessMeta, setLastSuccessMeta] = useState<SuccessMetric[] | null>(null)
  const [operationProgress, setOperationProgress] = useState<OperationProgress | null>(null)
  const [historyExpanded, setHistoryExpanded] = useState(true)
  const [multiFormatProgressMap, setMultiFormatProgressMap] = useState<
    Map<FormatType, MultiFormatProgressType>
  >(new Map())
  const [aggregateProgress, setAggregateProgress] = useState<AggregateProgress | null>(null)

  const formatReadingLevelLabel = (level?: string | null) => {
    if (!level) return 'Adaptive'
    return level
      .split('-')
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ')
  }

  const wordCount = (text: string) => {
    const trimmed = text.trim()
    if (!trimmed) return 0
    return trimmed.split(/\s+/).length
  }

  const buildSuccessMetrics = (original: string, processed: string | undefined | null, startedAt: number | null): SuccessMetric[] => {
    const originalWords = wordCount(original)
    const processedWords = processed ? wordCount(processed) : 0

    const reductionValue =
      originalWords > 0 && processedWords > 0
        ? `${Math.max(0, Math.round(((originalWords - processedWords) / originalWords) * 100))}%`
        : '—'

    const durationValue =
      startedAt !== null
        ? `${Math.max(0.1, (Date.now() - startedAt) / 1000).toFixed(1)}s`
        : '—'

    const readingPreferences = loadPreferences().readingLevel

    return [
      { label: 'Reading level', value: formatReadingLevelLabel(readingPreferences) },
      { label: 'Words reduced', value: reductionValue },
      { label: 'Processing time', value: durationValue },
    ]
  }

  const {
    entries: historyEntries,
    addEntry: addHistoryEntry,
    toggleFavorite: toggleHistoryFavorite,
    clearHistory: clearHistoryEntries,
    getExportPayload: getHistoryExportPayload,
  } = useProcessingHistory()

  const { showSuccess, showError } = useToast()

  const streamingResultsRef = useRef<Partial<Record<FormatType, string>>>({})
  const completedFormatsRef = useRef<Set<FormatType>>(new Set())

  // Load preferences on mount
  useEffect(() => {
    const prefs = loadPreferences()
    setSelectedFormats(prefs.formatSelection || ['paragraphs'])
    setTargetLanguage(prefs.targetLanguage || 'en')
    setFavoriteLanguages(prefs.favoriteLanguages || [])
    if (prefs.showComparison) {
      setViewMode('comparison')
    }
  }, [])

  useEffect(() => {
    const unsubscribeTarget = preferencesStorage.subscribe<string>(
      PreferenceKey.TargetLanguage,
      ({ value }) => {
        if (typeof value === 'string') {
          setTargetLanguage(value)
        }
      }
    )

    const unsubscribeFavorites = preferencesStorage.subscribe<string[]>(
      PreferenceKey.FavoriteLanguages,
      ({ value }) => {
        if (Array.isArray(value)) {
          setFavoriteLanguages(value)
        }
      }
    )

    return () => {
      unsubscribeTarget?.()
      unsubscribeFavorites?.()
    }
  }, [])

  // File upload hook
  const fileUpload = useFileUpload({
    onExtractionComplete: () => {
      // Combine extracted text from all files
      setExtractedText(fileUpload.getAllExtractedText())
      // Toast removed - inline status is sufficient
    },
    onExtractionError: (error) => {
      console.error('File extraction error:', error)
      showError('File extraction failed', {
        message: error || 'Failed to extract text from file',
        duration: 7000,
      })
    },
  })

  // URL extraction hook
  const { extract, content, error: extractionError, isLoading, clear } = useContentExtraction()

  // Show error toast for URL extraction (success is shown inline)
  useEffect(() => {
    if (extractionError) {
      showError('Extraction failed', {
        message: extractionError.message || 'Failed to extract content from URL',
        duration: 7000,
      })
    }
  }, [extractionError, showError])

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

  const handleProcessingStart = () => {
    setProcessingStartedAt(Date.now())
    setProcessingError(null)
    setLastSuccessMeta(null)
    setProcessedResult(null)
    setProcessedResults(null)
    setStreamingResults({})
    setCompletedFormats(new Set())
    setIsStreaming(false)
    setOperationProgress(null)
    setMultiFormatProgressMap(new Map())
    setAggregateProgress(null)
  }

  const handleOperationProgress = useCallback((progress: OperationProgress | null) => {
    setOperationProgress(progress)
  }, [])

  const handleMultiFormatProgress = useCallback(
    (
      formatProgress: Map<FormatType, MultiFormatProgressType>,
      aggregate: AggregateProgress | null
    ) => {
      setMultiFormatProgressMap(formatProgress)
      setAggregateProgress(aggregate)
    },
    []
  )

  const updateStreamingResults = useCallback((format: FormatType, content: string) => {
    console.log(`[WorkspacePage] updateStreamingResults: ${format}, content length=${content.length}`)

    streamingResultsRef.current = {
      ...streamingResultsRef.current,
      [format]: content,
    }

    console.log(`[WorkspacePage] streamingResultsRef.current after update:`, Object.keys(streamingResultsRef.current), 'Lengths:', Object.fromEntries(Object.entries(streamingResultsRef.current).map(([k, v]) => [k, v?.length || 0])))

    setStreamingResults((prev) => {
      if (prev[format] === content) {
        return prev
      }
      return {
        ...prev,
        [format]: content,
      }
    })
  }, [])

  const handleProcessingComplete = (result: string, original: string) => {
    setProcessedResult(result)
    setOriginalText(original)
    setProcessedResults(null)
    setProcessingError(null)
    setOperationProgress(null)
    setMultiFormatProgressMap(new Map())
    setAggregateProgress(null)

    const formats = selectedFormats.length > 0 ? selectedFormats : []
    if (formats.length === 0) {
      setIsStreaming(false)
      setStreamingResults({})
      setCompletedFormats(new Set())
      streamingResultsRef.current = {}
      completedFormatsRef.current = new Set()
      return
    }
    const resultsRecord: ProcessingHistoryEntry['results'] = {
      [formats[0]]: result,
    }

    const preferences = loadPreferences()

    addHistoryEntry({
      source: lastProcessingSource,
      inputText: original,
      formats,
      results: resultsRecord,
      metadata: {
        readingLevel: preferences.readingLevel || undefined,
        targetLanguage,
      },
    })

    setLastSuccessMeta(buildSuccessMetrics(original, result, processingStartedAt))
    setProcessingStartedAt(null)

    // Show success toast
    const formatLabel = FORMAT_OPTIONS[formats[0]]?.label || formats[0]
    showSuccess('Transformation complete', {
      message: `Successfully transformed to ${formatLabel}`,
      duration: 4000,
    })
  }

  const handleMultiFormatComplete = (
    results: Partial<Record<FormatType, string>>,
    original: string
  ) => {
    console.log('[WorkspacePage] Multi-format complete. Results:', Object.keys(results), 'Lengths:', Object.fromEntries(Object.entries(results).map(([k, v]) => [k, v?.length || 0])))
    console.log('[WorkspacePage] streamingResults state:', Object.keys(streamingResults), 'Lengths:', Object.fromEntries(Object.entries(streamingResults).map(([k, v]) => [k, v?.length || 0])))
    console.log('[WorkspacePage] streamingResultsRef.current:', Object.keys(streamingResultsRef.current), 'Lengths:', Object.fromEntries(Object.entries(streamingResultsRef.current).map(([k, v]) => [k, v?.length || 0])))

    // Merge streaming results ref with final results to avoid losing any content
    // Use ref instead of state because state might already be cleared
    const mergedResults = { ...streamingResultsRef.current, ...results }
    console.log('[WorkspacePage] Merged results:', Object.keys(mergedResults), 'Lengths:', Object.fromEntries(Object.entries(mergedResults).map(([k, v]) => [k, v?.length || 0])))

    setProcessedResults(mergedResults)
    setProcessedResult(null)
    setProcessingError(null)
    setIsStreaming(false)
    setStreamingResults({})
    streamingResultsRef.current = {}
    setCompletedFormats(new Set())
    setOriginalText(original)
    setOperationProgress(null)
    setMultiFormatProgressMap(new Map())
    setAggregateProgress(null)

    const orderedFormats = selectedFormats.filter((format) => mergedResults[format] !== undefined)
    const formats =
      orderedFormats.length > 0 ? orderedFormats : (Object.keys(mergedResults) as FormatType[])

    if (formats.length === 0) {
      return
    }

    const preferences = loadPreferences()

    addHistoryEntry({
      source: lastProcessingSource,
      inputText: original,
      formats,
      results: mergedResults,
      metadata: {
        readingLevel: preferences.readingLevel || undefined,
        targetLanguage,
      },
    })

    const primaryFormat = formats[0]
    const primaryResult = (mergedResults[primaryFormat] ?? Object.values(mergedResults)[0]) ?? null
    setLastSuccessMeta(buildSuccessMetrics(original, primaryResult, processingStartedAt))
    setProcessingStartedAt(null)
    completedFormatsRef.current = new Set()

    // Show success toast for multi-format
    const count = formats.length
    showSuccess('All formats complete', {
      message: `Successfully generated ${count} format${count > 1 ? 's' : ''}`,
      duration: 4000,
    })
  }

  const handleStreamingUpdate = useCallback(
    (format: FormatType, content: string, isComplete: boolean) => {
      console.log(`[WorkspacePage] handleStreamingUpdate: format=${format}, isComplete=${isComplete}, content length=${content.length}`)
      setIsStreaming(true)
      updateStreamingResults(format, content)

      if (isComplete) {
        console.log(`[WorkspacePage] Format ${format} marked complete`)
        setCompletedFormats((prev) => {
          const next = new Set(prev)
          next.add(format)
          completedFormatsRef.current = next
          console.log(`[WorkspacePage] Completed formats:`, Array.from(next))
          return next
        })
      }
    },
    [updateStreamingResults]
  )

  const handleProcessingError = (error: Error) => {
    setProcessingError(error)
    setProcessedResult(null)
    setProcessedResults(null)
    setIsStreaming(false)
    setStreamingResults({})
    setCompletedFormats(new Set())
    setProcessingStartedAt(null)
    setLastSuccessMeta(null)
    streamingResultsRef.current = {}
    completedFormatsRef.current = new Set()
    setOperationProgress(null)
    setMultiFormatProgressMap(new Map())
    setAggregateProgress(null)

    // Show error toast
    showError('Transformation failed', {
      message: error.message || 'An error occurred during processing',
      duration: 7000,
    })
  }

  const handleClearResults = () => {
    setProcessedResult(null)
    setProcessedResults(null)
    setOriginalText('')
    setViewMode('output')
    setLastSuccessMeta(null)
    setProcessingStartedAt(null)
    setProcessingError(null)
    setStreamingResults({})
    setCompletedFormats(new Set())
    setIsStreaming(false)
    streamingResultsRef.current = {}
    completedFormatsRef.current = new Set()
  }

  const handleEditOriginal = () => {
    // Load original text back into text input for iterative refinement
    if (originalText) {
      setExtractedText(originalText)
      setHasTextInput(true)
      setTextInputKey(prev => prev + 1) // Force re-render
      selectInputMode('text')
      // Keep the results visible while editing (don't clear)
    }
  }

  const handleFormatChange = (formats: FormatType[]) => {
    setSelectedFormats(formats)
    // Save to localStorage
    persistPreferences({
      [PreferenceKey.FormatSelection]: formats,
    })
  }

  const handleTargetLanguageChange = (language: LanguageSelectorValue) => {
    if (language === 'auto') {
      return
    }

    setTargetLanguage(language)
    persistPreferences({
      [PreferenceKey.TargetLanguage]: language,
    })
  }

  const handleToggleFavoriteLanguage = (code: string) => {
    setFavoriteLanguages((prev) => {
      const next = prev.includes(code) ? prev.filter((item) => item !== code) : [...prev, code]
      persistPreferences({
        [PreferenceKey.FavoriteLanguages]: next,
      })
      return next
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

    if (entry.metadata?.targetLanguage && entry.metadata.targetLanguage !== targetLanguage) {
      setTargetLanguage(entry.metadata.targetLanguage)
      persistPreferences({
        [PreferenceKey.TargetLanguage]: entry.metadata.targetLanguage,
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
    if (hasSavedResults) {
      const firstResult = (Object.values(entry.results)[0] as string | undefined) ?? null
      setLastSuccessMeta(buildSuccessMetrics(entry.input.text, firstResult, null))
    } else {
      setLastSuccessMeta(null)
    }
    setProcessingStartedAt(null)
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
    // Get the latest extracted text and switch to text mode for editing
    const allText = fileUpload.getAllExtractedText()
    setExtractedText(allText)
    setHasTextInput(allText.trim().length > 0)
    setTextInputKey(prev => prev + 1) // Force TextInputPanel to re-render with new text
    selectInputMode('text')
    setLastProcessingSource('file')
    setLastSuccessMeta(null)
  }

  const handleProcessExtractedFileContent = async () => {
    const textContent = fileUpload.getAllExtractedText()
    if (!textContent || textContent.trim().length === 0) {
      showError('No text extracted', {
        message: 'Please extract text from files first',
        duration: 5000,
      })
      return
    }

    if (selectedFormats.length === 0) {
      showError('No formats selected', {
        message: 'Please select at least one output format',
        duration: 5000,
      })
      return
    }

    setOriginalText(textContent)
    handleProcessingStart()

    try {
      const preferences = loadPreferences()
      const { FormatTransformService } = await import('@/lib/chrome-ai/services/FormatTransformService')
      const service = new FormatTransformService({
        readingLevel: preferences.readingLevel || undefined,
        targetLanguage,
      })

      // Initialize service
      await service.initialize()

      if (selectedFormats.length === 1) {
        // Single format processing
        const result = await service.transformToFormat(textContent, selectedFormats[0], {
          readingLevel: preferences.readingLevel || undefined,
          targetLanguage,
        })

        handleProcessingComplete(result, textContent)
      } else {
        // Multi-format processing
        const aggregatedResults: Partial<Record<FormatType, string>> = {}

        for await (const update of service.transformToMultipleFormatsStreaming(
          textContent,
          selectedFormats,
          {
            readingLevel: preferences.readingLevel || undefined,
            targetLanguage,
          }
        )) {
          if (update.isComplete) {
            aggregatedResults[update.format] = update.content
          }
          handleStreamingUpdate(update.format, update.content, update.isComplete)
        }

        handleMultiFormatComplete(aggregatedResults, textContent)
      }
    } catch (error) {
      console.error('File processing error:', error)
      handleProcessingError(error instanceof Error ? error : new Error('Processing failed'))
    }
  }

  const handleLoadExample = () => {
    setExtractedText(DEFAULT_SAMPLE_TEXT)
    setHasTextInput(true)
    setTextInputKey((prev) => prev + 1)
    selectInputMode('text')
    setLastProcessingSource('text')
  }

  const handleURLExtract = async (url: string) => {
    await extract(url)
  }

  const handleClearExtraction = () => {
    clear()
  }

  const handleUseExtractedURLContent = () => {
    if (!content) return

    // Get extracted text and switch to text mode for editing
    setExtractedText(content.textContent)
    setHasTextInput(content.textContent.trim().length > 0)
    setTextInputKey(prev => prev + 1) // Force TextInputPanel to re-render with new text
    selectInputMode('text')
    setLastProcessingSource('url')
    setLastSuccessMeta(null)
  }

  const handleProcessExtractedURLContent = async () => {
    if (!content) {
      showError('No content extracted', {
        message: 'Please extract content from a URL first',
        duration: 5000,
      })
      return
    }

    if (selectedFormats.length === 0) {
      showError('No formats selected', {
        message: 'Please select at least one output format',
        duration: 5000,
      })
      return
    }

    const textContent = content.textContent
    setOriginalText(textContent)
    handleProcessingStart()

    try {
      const preferences = loadPreferences()
      const { FormatTransformService } = await import('@/lib/chrome-ai/services/FormatTransformService')
      const service = new FormatTransformService({
        readingLevel: preferences.readingLevel || undefined,
        targetLanguage,
      })

      // Initialize service
      await service.initialize()

      if (selectedFormats.length === 1) {
        // Single format processing
        const result = await service.transformToFormat(textContent, selectedFormats[0], {
          readingLevel: preferences.readingLevel || undefined,
          targetLanguage,
        })

        handleProcessingComplete(result, textContent)
      } else {
        // Multi-format processing
        const aggregatedResults: Partial<Record<FormatType, string>> = {}

        for await (const update of service.transformToMultipleFormatsStreaming(
          textContent,
          selectedFormats,
          {
            readingLevel: preferences.readingLevel || undefined,
            targetLanguage,
          }
        )) {
          if (update.isComplete) {
            aggregatedResults[update.format] = update.content
          }
          handleStreamingUpdate(update.format, update.content, update.isComplete)
        }

        handleMultiFormatComplete(aggregatedResults, textContent)
      }
    } catch (error) {
      console.error('URL processing error:', error)
      handleProcessingError(error instanceof Error ? error : new Error('Processing failed'))
    }
  }

  const resetWorkspaceOutputs = () => {
    setProcessedResult(null)
    setProcessedResults(null)
    setStreamingResults({})
    setCompletedFormats(new Set())
    setProcessingError(null)
    setProcessingStartedAt(null)
    setLastSuccessMeta(null)
    setViewMode('output')
    setIsStreaming(false)
    streamingResultsRef.current = {}
    completedFormatsRef.current = new Set()
  }

  // Clear extracted text when switching back to file mode
  useEffect(() => {
    if (inputMode === 'file') {
      setExtractedText('')
    }
  }, [inputMode])

  const hasFileInput = fileUpload.files.length > 0
  const hasUrlContent = Boolean(content) || isLoading

  const hasExtractedFileText = fileUpload.files.some((file) => {
    const extracted = file.result?.text
    return file.status === 'complete' && typeof extracted === 'string' && extracted.trim().length > 0
  })
  const urlTextContent = content?.textContent
  const hasUrlTextContent =
    typeof urlTextContent === 'string' && urlTextContent.trim().length > 0
  const hasProcessableInput =
    hasTextInput ||
    extractedText.trim().length > 0 ||
    hasExtractedFileText ||
    hasUrlTextContent

  const hasGeneratedOutput =
    Boolean(processedResult) ||
    Boolean(processedResults && Object.keys(processedResults).length > 0) ||
    Object.keys(streamingResults).length > 0
  const hasAnyInput =
    hasProcessableInput || hasFileInput || hasUrlContent

  const activeStep = hasGeneratedOutput ? 3 : hasAnyInput ? 2 : 1
  const formatSummary =
    selectedFormats.length > 0 ? getFormatLabels(selectedFormats) : 'Choose an output style'

  const hasStreamingContent = Object.keys(streamingResults).length > 0
  const currentlyProcessingFormat = selectedFormats.find((format) => !completedFormats.has(format))
  const currentlyProcessingLabel = currentlyProcessingFormat
    ? getFormatLabels([currentlyProcessingFormat])
    : selectedFormats.length > 0
      ? getFormatLabels([selectedFormats[0]])
      : null
  const processingProgress = selectedFormats.length > 0
    ? (completedFormats.size / selectedFormats.length) * 100
    : 0
  const shouldShowProcessingState = processingStartedAt !== null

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
    <div className="space-y-10">
      <motion.section
        className="relative overflow-hidden rounded-3xl border border-synapse-100 bg-gradient-to-br from-synapse-50 via-white to-synapse-100 p-8 shadow-brand transition dark:border-synapse-600/30 dark:from-neutral-900 dark:via-neutral-900 dark:to-neutral-950 sm:p-12"
        initial={{ opacity: 0, transform: 'translateY(24px)' }}
        animate={{ opacity: 1, transform: 'translateY(0)' }}
        transition={{ duration: 0.6, ease: 'easeOut' }}
      >
        <div
          className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-synapse-200/60 blur-3xl dark:bg-synapse-500/20"
          aria-hidden
        />
        <div
          className="absolute -left-32 bottom-0 h-64 w-64 rounded-full bg-synapse-200/40 blur-3xl dark:bg-synapse-600/20"
          aria-hidden
        />
        <div className="relative flex flex-col gap-10 lg:flex-row lg:items-start lg:justify-between">
          <div className="space-y-6">
            <span className="inline-flex w-max items-center gap-2 rounded-full bg-synapse-100 px-4 py-1 text-xs font-semibold uppercase tracking-wide text-synapse-700 dark:bg-synapse-500/20 dark:text-synapse-200">
              Chrome AI workspace
            </span>
            <div className="space-y-4">
              <h1 className="font-display text-3xl font-semibold leading-tight text-neutral-900 dark:text-neutral-50 sm:text-4xl">
                Transform content in three guided steps
              </h1>
              <p className="max-w-2xl text-sm text-neutral-600 dark:text-neutral-300">
                Move from raw material to audience-ready formats without leaving the browser. Synapse keeps you
                within a guided path from input to polished output.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={handleLoadExample}
                className="inline-flex items-center gap-2 rounded-xl bg-synapse-600 px-4 py-2 text-sm font-semibold text-white shadow-brand transition hover:-translate-y-0.5 hover:bg-synapse-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-synapse-500"
              >
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M13 10V3L4 14h7v7l9-11h-7z"
                  />
                </svg>
                Load example content
              </button>
              <button
                type="button"
                onClick={() => {
                  resetWorkspaceOutputs()
                  setInputMode('text')
                  setOriginalText('')
                  setHasTextInput(false)
                  setLastProcessingSource('text')
                }}
                className="inline-flex items-center gap-2 rounded-xl border border-synapse-200 bg-white/70 px-4 py-2 text-sm font-semibold text-synapse-700 transition hover:-translate-y-0.5 hover:border-synapse-300 hover:bg-synapse-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-synapse-500 dark:border-synapse-500/40 dark:text-synapse-200 dark:hover:border-synapse-400/60 dark:hover:bg-neutral-900/60"
              >
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
                Start a new run
              </button>
            </div>
          </div>
          <div className="grid w-full max-w-md gap-4 rounded-3xl border border-white/70 bg-white/80 p-6 shadow-soft backdrop-blur dark:border-neutral-700/60 dark:bg-neutral-900/60">
            <p className="text-xs font-semibold uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
              Run overview
            </p>
            <dl className="grid gap-3 text-sm text-neutral-700 dark:text-neutral-200">
              <div className="flex items-center justify-between rounded-2xl border border-neutral-200 bg-white/70 px-3 py-2 dark:border-neutral-700 dark:bg-neutral-900/60">
                <dt className="font-medium">Active step</dt>
                <dd className="text-neutral-600 dark:text-neutral-300">
                  Step {activeStep} · {stepItems[activeStep - 1]?.title ?? 'Ready'}
                </dd>
              </div>
              <div className="flex items-center justify-between rounded-2xl border border-neutral-200 bg-white/70 px-3 py-2 dark:border-neutral-700 dark:bg-neutral-900/60">
                <dt className="font-medium">Formats selected</dt>
                <dd className="text-neutral-600 dark:text-neutral-300">
                  {selectedFormats.length > 0 ? formatSummary : 'No formats chosen'}
                </dd>
              </div>
              <div className="flex items-center justify-between rounded-2xl border border-neutral-200 bg-white/70 px-3 py-2 dark:border-neutral-700 dark:bg-neutral-900/60">
                <dt className="font-medium">History stored</dt>
                <dd className="text-neutral-600 dark:text-neutral-300">
                  {historyEntries.length} saved run{historyEntries.length === 1 ? '' : 's'}
                </dd>
              </div>
              {shouldShowProcessingState && currentlyProcessingLabel && (
                <div className="flex items-center justify-between rounded-2xl border border-synapse-200 bg-synapse-50/70 px-3 py-2 text-synapse-700 dark:border-synapse-500/30 dark:bg-synapse-500/10 dark:text-synapse-200">
                  <dt className="font-medium">In progress</dt>
                  <dd>{currentlyProcessingLabel}</dd>
                </div>
              )}
            </dl>
          </div>
        </div>
        <ol className="relative z-10 mt-10 grid gap-3 md:grid-cols-3" role="list">
          {stepItems.map((step, index) => (
            <motion.li
              key={step.id}
              className={`rounded-2xl border px-4 py-4 transition dark:border-neutral-700 ${step.status === 'complete'
                ? 'border-accessibility-success/40 bg-accessibility-success/10 dark:border-accessibility-success/50 dark:bg-accessibility-success/15'
                : step.status === 'current'
                  ? 'border-synapse-200 bg-synapse-50/70 shadow-sm dark:border-synapse-500/40 dark:bg-synapse-500/10'
                  : 'border-neutral-200 bg-white/70 dark:border-neutral-700 dark:bg-neutral-900/50'
                }`}
              initial={{ opacity: 0, transform: 'translateY(18px)' }}
              animate={{ opacity: 1, transform: 'translateY(0)' }}
              transition={{ duration: 0.5, ease: 'easeOut', delay: 0.12 + index * 0.08 }}
            >
              <div className="flex items-start gap-3">
                <span
                  className={`mt-0.5 flex h-8 w-8 items-center justify-center rounded-full border text-sm font-semibold ${step.status === 'complete'
                    ? 'border-accessibility-success bg-accessibility-success text-white'
                    : step.status === 'current'
                      ? 'border-synapse-500 bg-synapse-600 text-white'
                      : 'border-neutral-300 bg-neutral-100 text-neutral-500 dark:border-neutral-600 dark:bg-neutral-800 dark:text-neutral-300'
                    }`}
                >
                  {step.status === 'complete' ? (
                    <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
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
                <div className="flex-1">
                  <p className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">{step.title}</p>
                  <p className="mt-1 text-xs text-neutral-600 dark:text-neutral-400">{step.description}</p>
                  <p className="mt-2 text-xs font-medium text-neutral-500 dark:text-neutral-400">{step.helper}</p>

                  {/* Actionable next step button */}
                  {step.status === 'current' && (
                    <div className="mt-3">
                      {step.id === 1 && (
                        <button
                          type="button"
                          onClick={() => {
                            // Focus text input or scroll to it
                            const textArea = document.querySelector('textarea') as HTMLTextAreaElement
                            if (textArea) {
                              textArea.focus()
                              textArea.scrollIntoView({ behavior: 'smooth', block: 'center' })
                            }
                          }}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-synapse-500 bg-synapse-50 px-3 py-1.5 text-xs font-semibold text-synapse-700 transition hover:bg-synapse-100 dark:border-synapse-500/40 dark:bg-synapse-500/10 dark:text-synapse-200 dark:hover:bg-synapse-500/20"
                        >
                          <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                          </svg>
                          <span>Next: Add content</span>
                        </button>
                      )}
                      {step.id === 2 && !hasAnyInput && (
                        <p className="text-xs text-amber-700 dark:text-amber-300">
                          ⚠️ Please add content in Step 1 first
                        </p>
                      )}
                      {step.id === 2 && hasAnyInput && selectedFormats.length === 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            // Scroll to format selector
                            const formatSelector = document.querySelector('[aria-label="Output format options"]')
                            if (formatSelector) {
                              formatSelector.scrollIntoView({ behavior: 'smooth', block: 'center' })
                              // Open it if collapsed
                              const button = formatSelector.previousElementSibling as HTMLButtonElement
                              if (button && button.getAttribute('aria-expanded') === 'false') {
                                button.click()
                              }
                            }
                          }}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-synapse-500 bg-synapse-50 px-3 py-1.5 text-xs font-semibold text-synapse-700 transition hover:bg-synapse-100 dark:border-synapse-500/40 dark:bg-synapse-500/10 dark:text-synapse-200 dark:hover:bg-synapse-500/20"
                        >
                          <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                          </svg>
                          <span>Next: Select formats</span>
                        </button>
                      )}
                      {step.id === 2 && hasProcessableInput && selectedFormats.length > 0 && (
                        <p className="flex items-center gap-1.5 text-xs text-green-700 dark:text-green-300">
                          <svg className="h-3.5 w-3.5" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                          </svg>
                          <span>Ready to process!</span>
                        </p>
                      )}
                      {step.id === 3 && !hasProcessableInput && (
                        <p className="text-xs text-amber-700 dark:text-amber-300">
                          ⚠️ Complete Steps 1 & 2 first
                        </p>
                      )}
                      {step.id === 3 && inputMode === 'text' && hasTextInput && (
                        <button
                          type="button"
                          onClick={() => {
                            // Find and click the Process button
                            const processButton = Array.from(document.querySelectorAll('button')).find(
                              btn => btn.textContent?.includes('Process')
                            )
                            if (processButton) {
                              processButton.scrollIntoView({ behavior: 'smooth', block: 'center' })
                              setTimeout(() => processButton.click(), 300)
                            }
                          }}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-synapse-500 bg-synapse-50 px-3 py-1.5 text-xs font-semibold text-synapse-700 transition hover:bg-synapse-100 dark:border-synapse-500/40 dark:bg-synapse-500/10 dark:text-synapse-200 dark:hover:bg-synapse-500/20"
                        >
                          <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                          </svg>
                          <span>Next: Process text</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </motion.li>
          ))}
        </ol>
      </motion.section>

      {/* Main content grid */}
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        {/* Input panel */}
        <section className="rounded-3xl border border-neutral-200 bg-white p-8 shadow-soft transition dark:border-neutral-700 dark:bg-neutral-900/70">
          <div className="flex flex-col gap-6">
            <div className="flex flex-wrap gap-2 rounded-2xl border border-neutral-200 bg-white/80 p-1 dark:border-neutral-700 dark:bg-neutral-900/60">
              <button
                type="button"
                onClick={() => {
                  if (inputMode !== 'text') {
                    resetWorkspaceOutputs()
                    setOriginalText('')
                    setExtractedText('')
                    setHasTextInput(false)
                  }
                  setInputMode('text')
                  setLastProcessingSource('text')
                }}
                aria-pressed={inputMode === 'text'}
                className={`flex-1 min-w-[160px] rounded-lg px-4 py-2 text-sm font-semibold transition ${inputMode === 'text'
                  ? 'bg-synapse-600 text-white shadow-sm'
                  : 'text-neutral-600 hover:bg-neutral-50 hover:text-neutral-900 dark:text-neutral-300 dark:hover:bg-neutral-800'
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
                  Direct text input
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  if (inputMode !== 'file') {
                    resetWorkspaceOutputs()
                    setOriginalText('')
                    setHasTextInput(false)
                  }
                  setInputMode('file')
                  setLastProcessingSource('file')
                }}
                aria-pressed={inputMode === 'file'}
                className={`flex-1 min-w-[160px] rounded-lg px-4 py-2 text-sm font-semibold transition ${inputMode === 'file'
                  ? 'bg-synapse-600 text-white shadow-sm'
                  : 'text-neutral-600 hover:bg-neutral-50 hover:text-neutral-900 dark:text-neutral-300 dark:hover:bg-neutral-800'
                  }`}
              >
                <span className="flex items-center justify-center gap-2">
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
                    />
                  </svg>
                  Upload files
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  if (inputMode !== 'url') {
                    resetWorkspaceOutputs()
                    setOriginalText('')
                    setHasTextInput(false)
                  }
                  setInputMode('url')
                  setLastProcessingSource('url')
                }}
                aria-pressed={inputMode === 'url'}
                className={`flex-1 min-w-[160px] rounded-lg px-4 py-2 text-sm font-semibold transition ${inputMode === 'url'
                  ? 'bg-synapse-600 text-white shadow-sm'
                  : 'text-neutral-600 hover:bg-neutral-50 hover:text-neutral-900 dark:text-neutral-300 dark:hover:bg-neutral-800'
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
                  URL extraction
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  if (inputMode !== 'writing-tools') {
                    resetWorkspaceOutputs()
                    setOriginalText('')
                    setHasTextInput(false)
                  }
                  setInputMode('writing-tools')
                  setLastProcessingSource('text')
                }}
                aria-pressed={inputMode === 'writing-tools'}
                className={`flex-1 min-w-[160px] rounded-lg px-4 py-2 text-sm font-semibold transition ${inputMode === 'writing-tools'
                  ? 'bg-synapse-600 text-white shadow-sm'
                  : 'text-neutral-600 hover:bg-neutral-50 hover:text-neutral-900 dark:text-neutral-300 dark:hover:bg-neutral-800'
                  }`}
              >
                <span className="flex items-center justify-center gap-2">
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 20h9" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16.5 3.5l4 4L7 21H3v-4z" />
                  </svg>
                  Writing tools
                </span>
              </button>
            </div>

            {/* Format Selector - Always visible for all input modes */}
            <div className="mt-6">
              <FormatQuickSelector selectedFormats={selectedFormats} onChangeFormats={handleFormatChange} />
            </div>

            <div className="mt-6">
              <div className="rounded-2xl border border-neutral-200 bg-white/80 p-4 shadow-soft dark:border-neutral-700 dark:bg-neutral-900/60">
                <div className="mb-3 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">Output language</p>
                    <p className="text-xs text-neutral-500 dark:text-neutral-400">
                      Applies to future transformations and updates your saved preference.
                    </p>
                  </div>
                  <span className="text-xs font-semibold uppercase tracking-wide text-neutral-400 dark:text-neutral-500">
                    {findLanguageByCode(targetLanguage)?.code ?? targetLanguage}
                  </span>
                </div>
                <LanguageSelector
                  label="Choose target language"
                  value={targetLanguage}
                  onChange={handleTargetLanguageChange}
                  languages={LANGUAGE_OPTIONS}
                  favorites={favoriteLanguages}
                  onToggleFavorite={handleToggleFavoriteLanguage}
                />
              </div>
            </div>

            {inputMode === 'text' ? (
              <TextInputPanel
                key={textInputKey}
                onProcessingComplete={handleProcessingComplete}
                onMultiFormatComplete={handleMultiFormatComplete}
                onStreamingUpdate={handleStreamingUpdate}
                onProcessingError={handleProcessingError}
                initialText={extractedText}
                selectedFormats={selectedFormats}
                targetLanguage={targetLanguage}
                onInputStateChange={setHasTextInput}
                onProcessingStart={handleProcessingStart}
                onOperationProgress={handleOperationProgress}
                onMultiFormatProgress={handleMultiFormatProgress}
              />
            ) : inputMode === 'file' ? (
              <div className="grid gap-6">
                <div>
                  <h2 className="font-display text-2xl font-semibold text-neutral-900 dark:text-neutral-100">
                    Upload files
                  </h2>
                  <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-300">
                    Upload TXT, PDF, or DOCX files to extract text content
                  </p>
                </div>

                  <FileUploadDropzone
                    onFilesSelected={handleFilesSelected}
                    disabled={fileUpload.isProcessing}
                    multiple={true}
                  />

                  {fileUpload.files.length > 0 && (
                    <>
                      <FileList
                        files={fileUpload.files}
                        onRemoveFile={fileUpload.removeFile}
                        showProgress={true}
                      />

                      <div className="flex flex-wrap items-center gap-3">
                        {!fileUpload.files.some((f) => f.status === 'complete') ? (
                          <button
                            type="button"
                            onClick={handleExtractText}
                            disabled={
                              fileUpload.isProcessing ||
                              fileUpload.files.every((f) => f.status !== 'pending')
                            }
                            className="flex items-center gap-2 rounded-xl bg-synapse-600 px-6 py-3 text-sm font-semibold text-white shadow-brand transition hover:bg-synapse-700 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-synapse-600"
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
                        ) : (
                          <>
                            <div className="flex flex-col gap-2">
                              <button
                                type="button"
                                onClick={handleProcessExtractedFileContent}
                                disabled={selectedFormats.length === 0}
                                className="flex items-center gap-2 rounded-xl bg-primary-600 px-6 py-3 text-sm font-semibold text-white shadow-brand transition hover:bg-primary-700 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-primary-600"
                                title={selectedFormats.length === 0 ? 'Please select output formats first' : 'Transform extracted text'}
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
                                <span>Transform with Chrome AI</span>
                              </button>
                              {selectedFormats.length === 0 && (
                                <p className="text-xs text-amber-700 dark:text-amber-300">
                                  ⚠️ Please select at least one output format above
                                </p>
                              )}
                            </div>

                            <button
                              type="button"
                              onClick={handleUseExtractedText}
                              className="flex items-center gap-2 rounded-xl border border-primary-500 bg-white px-6 py-3 text-sm font-semibold text-primary-600 transition hover:border-primary-600 hover:bg-primary-50 dark:border-primary-400 dark:bg-neutral-900/70 dark:text-primary-200 dark:hover:border-primary-300 dark:hover:bg-primary-500/10"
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
                                  d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                                />
                              </svg>
                              <span>Edit as text</span>
                            </button>
                          </>
                        )}

                        <button
                          type="button"
                          onClick={fileUpload.clearFiles}
                          disabled={fileUpload.isProcessing}
                          className="flex items-center gap-2 rounded-xl border border-neutral-300 px-4 py-2.5 text-sm font-medium text-neutral-700 transition hover:border-neutral-400 hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:border-neutral-300 disabled:hover:bg-white dark:border-neutral-600 dark:text-neutral-200 dark:hover:border-neutral-500 dark:hover:bg-neutral-800/70"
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

                      {fileUpload.files.some((f) => f.status === 'complete') && (
                        <div className="rounded-xl border border-green-200 bg-green-50 p-4 dark:border-green-500/30 dark:bg-green-500/10">
                          <div className="flex items-start gap-3">
                            <svg
                              className="mt-0.5 h-5 w-5 flex-shrink-0 text-green-600 dark:text-green-300"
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
                              <p className="font-semibold text-green-900 dark:text-green-100">
                                Text extraction complete
                              </p>
                              <p className="mt-1 text-sm text-green-800 dark:text-green-200">
                                Extracted {fileUpload.getAllExtractedText().length.toLocaleString()} characters from {fileUpload.files.filter((f) => f.status === 'complete').length} file(s). Click "Use extracted text" to process.
                              </p>
                            </div>
                          </div>
                        </div>
                      )}
                    </>
                  )}
              </div>
            ) : inputMode === 'writing-tools' ? (
              <div className="grid gap-6">
                  <div>
                    <h2 className="font-display text-2xl font-semibold text-neutral-900 dark:text-neutral-100">
                      Chrome writing tools (preview)
                    </h2>
                    <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-300">
                      Proofread drafts, adjust tone, or expand copy with Chrome's on-device AI. Pick a template or jump back into the text workspace to run a full transformation.
                    </p>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {writingToolHighlights.map((item) => (
                      <div
                        key={item.title}
                        className="rounded-2xl border border-neutral-200 bg-white/80 p-4 text-sm text-neutral-600 transition hover:-translate-y-0.5 hover:border-synapse-200 hover:shadow-brand dark:border-neutral-700 dark:bg-neutral-900/60 dark:text-neutral-300 dark:hover:border-synapse-400/40 dark:hover:bg-neutral-800/80"
                      >
                        <h3 className="mb-1 text-base font-semibold text-neutral-900 dark:text-neutral-100">
                          {item.title}
                        </h3>
                        <p>{item.description}</p>
                      </div>
                    ))}
                  </div>
                  <div className="flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        resetWorkspaceOutputs()
                        setInputMode('text')
                        setExtractedText(DEFAULT_SAMPLE_TEXT)
                        setHasTextInput(true)
                        setTextInputKey((prev) => prev + 1)
                      }}
                      className="inline-flex items-center gap-2 rounded-xl bg-synapse-600 px-4 py-2 text-sm font-semibold text-white shadow-brand transition hover:-translate-y-0.5 hover:bg-synapse-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-synapse-500"
                    >
                      <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M12 6v6l4 2m4-2a9 9 0 11-18 0 9 9 0 0118 0z"
                        />
                      </svg>
                      Try the sample workflow
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        resetWorkspaceOutputs()
                        setInputMode('text')
                        setOriginalText('')
                        setHasTextInput(false)
                      }}
                      className="inline-flex items-center gap-2 rounded-xl border border-synapse-200 bg-white/80 px-4 py-2 text-sm font-semibold text-synapse-700 transition hover:-translate-y-0.5 hover:border-synapse-300 hover:bg-synapse-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-synapse-500 dark:border-synapse-500/40 dark:text-synapse-200 dark:hover:border-synapse-400/60 dark:hover:bg-neutral-900/60"
                    >
                      Return to workspace editor
                    </button>
                  </div>
              </div>
            ) : (
              <div className="grid gap-6">
                  <div>
                    <h2 className="font-display text-2xl font-semibold text-neutral-900 dark:text-neutral-100">
                      Extract from URL
                    </h2>
                    <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-300">
                      Enter a URL to extract and process article content
                    </p>
                  </div>
                  <URLInput
                    onSubmit={handleURLExtract}
                    isLoading={isLoading}
                    error={extractionError?.message}
                  />

                  {content && (
                    <div className="mt-4">
                      <ExtractedContent
                        content={content}
                        onClear={handleClearExtraction}
                        onProcessWithAI={handleProcessExtractedURLContent}
                        onEditAsText={handleUseExtractedURLContent}
                        processDisabled={selectedFormats.length === 0}
                        processDisabledReason="Please select at least one output format above"
                      />
                    </div>
                  )}

                  {!content && (
                    <div className="mt-4 grid gap-3 border-t border-neutral-200 pt-6 dark:border-neutral-700">
                      <p className="text-xs font-semibold uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
                        What we extract
                      </p>
                      <ul className="grid gap-2 text-sm text-neutral-700 dark:text-neutral-300">
                        <li className="flex items-start gap-2">
                          <span className="mt-1 h-1.5 w-1.5 rounded-full bg-synapse-500 dark:bg-synapse-300" aria-hidden />
                          <span>Main article text without ads or navigation</span>
                        </li>
                        <li className="flex items-start gap-2">
                          <span className="mt-1 h-1.5 w-1.5 rounded-full bg-synapse-500 dark:bg-synapse-300" aria-hidden />
                          <span>Images with alt text and captions</span>
                        </li>
                        <li className="flex items-start gap-2">
                          <span className="mt-1 h-1.5 w-1.5 rounded-full bg-synapse-500 dark:bg-synapse-300" aria-hidden />
                          <span>Article metadata (author, reading time, word count)</span>
                        </li>
                        <li className="flex items-start gap-2">
                          <span className="mt-1 h-1.5 w-1.5 rounded-full bg-synapse-500 dark:bg-synapse-300" aria-hidden />
                          <span>Cleaned and sanitized HTML for security</span>
                        </li>
                      </ul>
                    </div>
                  )}
              </div>
            )}
          </div>
        </section>

        {/* Output panel */}
        <motion.section
          className="rounded-3xl border border-neutral-200 bg-white/90 p-8 shadow-soft transition dark:border-neutral-700 dark:bg-neutral-900/70"
          transition={DEFAULT_TRANSITION}
        >
          <div className="grid gap-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="font-display text-2xl font-semibold text-neutral-900 dark:text-neutral-100">
                  {viewMode === 'comparison' ? 'Comparison view' : 'Processed output'}
                </h2>
                <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-400">
                  {inputMode === 'text'
                    ? 'Your transformed text will appear here after processing.'
                    : inputMode === 'writing-tools'
                      ? 'Writing-tool templates populate the text workspace so you can run a full transformation.'
                      : 'Process extracted content with Chrome AI to see results.'}
                </p>
              </div>

              {processedResult && (
                <div className="flex gap-2 rounded-xl border border-neutral-200 bg-white p-1 dark:border-neutral-700 dark:bg-neutral-900/60">
                  <button
                    type="button"
                    onClick={() => setViewMode('output')}
                    aria-pressed={viewMode === 'output'}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${viewMode === 'output'
                      ? 'bg-synapse-600 text-white shadow-sm'
                      : 'text-neutral-600 hover:bg-neutral-50 hover:text-neutral-900 dark:text-neutral-300 dark:hover:bg-neutral-800'
                      }`}
                  >
                    Single
                  </button>
                  <button
                    type="button"
                    onClick={() => originalText && setViewMode('comparison')}
                    disabled={!originalText}
                    aria-pressed={viewMode === 'comparison'}
                    title={!originalText ? 'Comparison view is only available after processing text.' : 'View side-by-side comparison.'}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${viewMode === 'comparison'
                      ? 'bg-synapse-600 text-white shadow-sm'
                      : !originalText
                        ? 'cursor-not-allowed text-neutral-400 opacity-50'
                        : 'text-neutral-600 hover:bg-neutral-50 hover:text-neutral-900 dark:text-neutral-300 dark:hover:bg-neutral-800'
                      }`}
                  >
                    Comparison
                  </button>
                </div>
              )}
            </div>

            <div className="space-y-4">
              {processingError ? (
                <ProcessingState status="error" title="Processing failed" description={processingError.message} />
              ) : shouldShowProcessingState ? (
                <>
                  <ProcessingState
                    status={hasStreamingContent || isStreaming ? 'processing' : 'preparing'}
                    description={
                      currentlyProcessingLabel
                        ? `Currently generating ${currentlyProcessingLabel}.`
                        : 'Chrome is reshaping your text with the selected formats.'
                    }
                    progress={selectedFormats.length > 0 ? processingProgress : undefined}
                    showProgress={selectedFormats.length === 1}
                    operationProgress={selectedFormats.length === 1 ? operationProgress : null}
                    showStage={selectedFormats.length === 1}
                    showTimeRemaining={selectedFormats.length === 1}
                  >
                    {selectedFormats.length > 1 && (
                      <p className="text-xs text-neutral-500 dark:text-neutral-400">
                        {completedFormats.size} of {selectedFormats.length} formats finished.
                      </p>
                    )}
                  </ProcessingState>

                  {selectedFormats.length > 1 && multiFormatProgressMap.size > 0 && (
                    <MultiFormatProgress
                      formats={multiFormatProgressMap}
                      aggregate={aggregateProgress}
                      variant="compact"
                      showPartialResults={false}
                    />
                  )}
                </>
              ) : !processingError && !shouldShowProcessingState && lastSuccessMeta ? (
                <SuccessMessage
                  icon={
                    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                  }
                  message="Content transformed successfully!"
                  metrics={lastSuccessMeta}
                />
              ) : null}
            </div>

            <div className="transition-opacity duration-300 ease-in-out">
              {hasStreamingContent ? (
                <FormattedOutput
                  results={streamingResults}
                  formats={selectedFormats}
                  isLoading={new Map(
                    selectedFormats.map((f) => {
                      const progress = multiFormatProgressMap.get(f)
                      const status = progress?.status
                      const isComplete =
                        completedFormats.has(f) ||
                        status === 'complete' ||
                        status === 'error'

                      return [f, !isComplete]
                    })
                  )}
                  onClear={handleClearResults}
                  onEditOriginal={handleEditOriginal}
                  originalText={originalText}
                />
              ) : processedResults ? (
                <FormattedOutput
                  results={processedResults}
                  formats={selectedFormats}
                  onClear={handleClearResults}
                  onEditOriginal={handleEditOriginal}
                  originalText={originalText}
                />
              ) : processedResult && viewMode === 'comparison' && originalText ? (
                <ComparisonView originalText={originalText} simplifiedText={processedResult} />
              ) : processedResult ? (
                <div className="grid gap-4">
                  <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-4 dark:border-neutral-700 dark:bg-neutral-900/60">
                    <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed text-neutral-900 dark:text-neutral-100">
                      {processedResult}
                    </pre>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => navigator.clipboard.writeText(processedResult)}
                      className="flex items-center gap-2 rounded-xl border border-neutral-300 px-4 py-2.5 text-sm font-medium text-neutral-700 transition hover:border-synapse-300 hover:bg-synapse-50 hover:text-synapse-700 dark:border-neutral-600 dark:text-neutral-200 dark:hover:border-synapse-400/60 dark:hover:bg-neutral-800"
                    >
                      <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                      </svg>
                      <span>Copy to clipboard</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleClearResults}
                      className="flex items-center gap-2 rounded-xl border border-neutral-300 px-4 py-2.5 text-sm font-medium text-neutral-700 transition hover:border-neutral-400 hover:bg-neutral-50 dark:border-neutral-600 dark:text-neutral-200 dark:hover:border-neutral-500 dark:hover:bg-neutral-800"
                    >
                      <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                      <span>Clear</span>
                    </button>
                  </div>
                </div>
              ) : processingError ? (
                <EmptyState
                  tone="workspace"
                  icon={
                    <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  }
                  title="We hit a snag"
                  description="Fix the issue above and run the transformation again."
                />
              ) : (
                <EmptyState
                  tone="workspace"
                  icon={
                    <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                  }
                  title="No output yet"
                  description="Add content and select the formats you need, then run processing to see results here."
                />
              )}
            </div>
          </div>
        </motion.section>
      </div>

      {/* History Section with Toggle */}
      <motion.div className="space-y-4" transition={DEFAULT_TRANSITION}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <h2 className="font-display text-2xl font-semibold text-neutral-900 dark:text-neutral-100">
              Processing History
            </h2>
            {historyEntries.length > 0 && (
              <span className="rounded-full bg-synapse-100 px-3 py-1 text-xs font-semibold text-synapse-700 dark:bg-synapse-500/20 dark:text-synapse-200">
                {historyEntries.length} {historyEntries.length === 1 ? 'entry' : 'entries'}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => setHistoryExpanded(!historyExpanded)}
            className="flex items-center gap-2 rounded-xl border border-neutral-300 px-4 py-2 text-sm font-semibold text-neutral-700 transition hover:border-neutral-400 hover:bg-neutral-50 dark:border-neutral-700 dark:text-neutral-200 dark:hover:border-neutral-600 dark:hover:bg-neutral-800"
            aria-expanded={historyExpanded}
          >
            {historyExpanded ? (
              <>
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
                <span>Hide History</span>
              </>
            ) : (
              <>
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
                <span>Show History</span>
              </>
            )}
          </button>
        </div>

        <AnimatePresence>
          {historyExpanded && (
            <motion.div
              key="history-panel"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              transition={DEFAULT_TRANSITION}
              className="overflow-hidden"
            >
              <ProcessingHistoryPanel
                entries={historyEntries}
                onToggleFavorite={toggleHistoryFavorite}
                onClearHistory={clearHistoryEntries}
                onExportHistory={handleHistoryExport}
                onRestoreEntry={handleHistoryRestore}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      {/* Info section */}
      <motion.section
        className="rounded-2xl border border-dashed border-synapse-200 bg-synapse-50/70 p-6 dark:border-synapse-500/30 dark:bg-neutral-900/50"
        transition={DEFAULT_TRANSITION}
      >
        <div className="flex items-start gap-4">
          <div className="rounded-lg bg-synapse-100 p-2 dark:bg-synapse-500/15">
            <svg
              className="h-5 w-5 text-synapse-600 dark:text-synapse-300"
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
            <AnimatePresence>
              <motion.div
                key={inputMode}
                initial={{ opacity: 0, transform: 'translateY(8px)' }}
                animate={{ opacity: 1, transform: 'translateY(0)' }}
                transition={DEFAULT_TRANSITION}
              >
                <h3 className="font-semibold text-neutral-900 dark:text-neutral-100">
                  {inputMode === 'text'
                    ? 'Keyboard shortcuts'
                    : inputMode === 'file'
                      ? 'Supported formats'
                      : inputMode === 'writing-tools'
                        ? 'Writing tools tips'
                        : 'Note about CORS'}
                </h3>
                {inputMode === 'text' ? (
                  <div className="mt-2 grid gap-2 text-sm text-neutral-700 dark:text-neutral-300 sm:grid-cols-2">
                    <div className="flex items-center gap-2">
                      <kbd className="rounded bg-white px-2 py-1 font-mono text-xs shadow-sm dark:bg-neutral-900 dark:text-neutral-100">
                        ⌘ + Enter
                      </kbd>
                      <span>Process text</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <kbd className="rounded bg-white px-2 py-1 font-mono text-xs shadow-sm dark:bg-neutral-900 dark:text-neutral-100">
                        ⌘ + K
                      </kbd>
                      <span>Clear input</span>
                    </div>
                  </div>
                ) : inputMode === 'file' ? (
                  <p className="mt-2 text-sm text-neutral-700 dark:text-neutral-300">
                    Supported: TXT, PDF, DOCX files up to 10MB. Files are processed securely with content validation
                    and automatic retry for failed extractions.
                  </p>
                ) : inputMode === 'writing-tools' ? (
                  <p className="mt-2 text-sm text-neutral-700 dark:text-neutral-300">
                    Writing tools seed the text workspace with guided prompts so you can run a full Chrome AI transformation.
                    Load the sample workflow or return to the editor to start with your own content.
                  </p>
                ) : (
                  <p className="mt-2 text-sm text-neutral-700 dark:text-neutral-300">
                    Some websites may block cross-origin requests due to CORS policies. If you encounter errors, you can
                    use a CORS proxy for development or install a browser extension that enables CORS.
                  </p>
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </motion.section>
    </div>
  )
}

const writingToolHighlights = [
  {
    title: 'Proofread in one click',
    description: 'Scan drafts for grammar issues, spelling mistakes, and readability gaps without leaving the workspace.',
  },
  {
    title: 'Tone adjustments',
    description: 'Switch between professional, friendly, confident, and casual tones to match your audience.',
  },
  {
    title: 'Summaries & expansions',
    description: 'Generate concise summaries or expand key points with additional context using Chrome’s on-device AI.',
  },
  {
    title: 'Reusable prompts',
    description: 'Save favorite rewrite prompts to keep team guidance consistent across accessibility reviews.',
  },
] as const
