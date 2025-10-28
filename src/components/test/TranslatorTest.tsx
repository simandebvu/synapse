import { useState, useRef, useEffect, useCallback } from 'react'
import {
  TranslatorService,
  type AITranslatorLanguage,
  type AIModelDownloadProgress,
  type AILanguageDetectionResult,
  type TranslationResult,
  type ReadingLevelAnalysis,
} from '@/lib/chrome-ai'
import { ChromeAiDiagnostics } from './ChromeAiDiagnostics'
import { InlineSpinner, PulsingDot, ModelDownloadProgress, DownloadStatus } from '@/components/ui'
import { LanguageSelector, type LanguageSelectorValue } from '@/components/input/LanguageSelector'
import { StatusIndicator, type ProcessingStatus } from '@/components/input/StatusIndicator'
import {
  LANGUAGE_OPTIONS,
  DEFAULT_FAVORITE_LANGUAGE_CODES,
  findLanguageByCode,
} from '@/constants/languages'
import { createLocalStorageNamespace } from '@/lib/storage/local-storage'

// Create namespace for translator storage
const translatorStorage = createLocalStorageNamespace('synapse.translator')
const FAVORITES_KEY = 'favorites'
const LEGACY_FAVORITES_STORAGE_KEY = 'translator:favorites'

type AutoDetectTranslationResult = TranslationResult & {
  confidence: number
  detectedLanguage: AITranslatorLanguage
}

const getDefaultFavoriteLanguages = (): AITranslatorLanguage[] => {
  const availableCodes = new Set(LANGUAGE_OPTIONS.map((language) => language.code))
  return DEFAULT_FAVORITE_LANGUAGE_CODES.filter((code) =>
    availableCodes.has(code)
  ) as AITranslatorLanguage[]
}

/**
 * Test component for Chrome Translator API wrapper
 * This component allows manual testing of all TranslatorService features
 */
export const TranslatorTest = () => {
  const [serviceStatus, setServiceStatus] = useState<'idle' | 'initializing' | 'ready' | 'error'>(
    'idle'
  )
  const [isProcessing, setIsProcessing] = useState(false)
  const [inputText, setInputText] = useState(DEFAULT_TEST_TEXT)
  const [translationResult, setTranslationResult] = useState<TranslationResult | null>(null)
  const [streamOutput, setStreamOutput] = useState('')
  const [detectedLanguages, setDetectedLanguages] = useState<AILanguageDetectionResult[]>([])
  const [recentDetection, setRecentDetection] = useState<AILanguageDetectionResult | null>(null)
  const [sourceLanguage, setSourceLanguage] = useState<LanguageSelectorValue>('auto')
  const [targetLanguage, setTargetLanguage] = useState<AITranslatorLanguage>('es')
  const [lastManualSource, setLastManualSource] = useState<AITranslatorLanguage>('en')
  const [favoriteLanguages, setFavoriteLanguages] = useState<AITranslatorLanguage[]>(
    () => getDefaultFavoriteLanguages()
  )
  const [error, setError] = useState<string | null>(null)
  const [logs, setLogs] = useState<string[]>([])
  const [autoDetectResult, setAutoDetectResult] = useState<AutoDetectTranslationResult | null>(
    null
  )
  const [translationStatus, setTranslationStatus] = useState<ProcessingStatus>('idle')
  const [translationStatusMessage, setTranslationStatusMessage] = useState<string>()
  const [translationDuration, setTranslationDuration] = useState<number>(0)
  const [downloadProgress, setDownloadProgress] = useState<AIModelDownloadProgress | null>(null)
  const [downloadStatus, setDownloadStatus] = useState<string>(DownloadStatus.CHECKING)

  const serviceRef = useRef<TranslatorService | null>(null)
  const translationStartRef = useRef<number | null>(null)

  useEffect(() => {
    if (typeof window === 'undefined') {
      return
    }

    try {
      // Try to load from new namespace location first
      let stored = translatorStorage.get<AITranslatorLanguage[]>(FAVORITES_KEY)

      // Migration: if not found in new location, check legacy location
      if (!stored) {
        const legacyStored = window.localStorage.getItem(LEGACY_FAVORITES_STORAGE_KEY)
        if (legacyStored) {
          const parsed = JSON.parse(legacyStored)
          if (Array.isArray(parsed)) {
            stored = parsed as AITranslatorLanguage[]
            // Migrate to new location
            translatorStorage.set(FAVORITES_KEY, stored)
            // Remove legacy key
            window.localStorage.removeItem(LEGACY_FAVORITES_STORAGE_KEY)
            console.log('[TranslatorTest] Migrated favorites from legacy storage')
          }
        }
      }

      if (stored && Array.isArray(stored)) {
        const availableCodes = new Set(LANGUAGE_OPTIONS.map((language) => language.code))
        const filtered = stored.filter(
          (code): code is AITranslatorLanguage =>
            typeof code === 'string' && availableCodes.has(code)
        )

        if (filtered.length > 0) {
          setFavoriteLanguages(filtered)
        }
      }
    } catch (storageError) {
      console.warn('[TranslatorTest] Unable to load favorite languages', storageError)
    }
  }, [])

  useEffect(() => {
    if (typeof window === 'undefined') {
      return
    }

    try {
      const success = translatorStorage.set(FAVORITES_KEY, favoriteLanguages)
      if (!success) {
        console.warn('[TranslatorTest] Failed to persist favorite languages (quota exceeded?)')
      }
    } catch (storageError) {
      console.warn('[TranslatorTest] Unable to persist favorite languages', storageError)
    }
  }, [favoriteLanguages])

  const addLog = (message: string) => {
    const timestamp = new Date().toLocaleTimeString()
    setLogs((prev) => [`[${timestamp}] ${message}`, ...prev].slice(0, 30))
  }

  const formatReadingSummary = (analysis: ReadingLevelAnalysis) => {
    if (analysis.wordCount === 0) {
      return 'No measurable content'
    }
    return `${analysis.readingLevel} • avg sentence ${analysis.averageSentenceLength.toFixed(1)} words • avg word length ${analysis.averageWordLength.toFixed(2)} chars`
  }

  const handleInitialize = async () => {
    try {
      setServiceStatus('initializing')
      setError(null)
      setDownloadProgress(null)
      setDownloadStatus(DownloadStatus.CHECKING)
      addLog('Initializing TranslatorService...')

      const service = new TranslatorService({
        enableRetry: true,
        enableValidation: true,
        minConfidence: 0.5,
        monitor: (progress: AIModelDownloadProgress) => {
          // Handle cases where progress values might be undefined
          if (progress.loaded !== undefined && progress.total !== undefined && progress.total > 0) {
            setDownloadProgress(progress)
            setDownloadStatus(DownloadStatus.DOWNLOADING)
            const percentage = ((progress.loaded / progress.total) * 100).toFixed(1)
            addLog(`Downloading model: ${percentage}% (${progress.loaded}/${progress.total} bytes)`)
          } else {
            // Progress info not available, just show that download is happening
            setDownloadStatus(DownloadStatus.DOWNLOADING)
            addLog('Downloading model...')
          }
        },
      })

      serviceRef.current = service

      setDownloadStatus(DownloadStatus.READY)
      setDownloadProgress(null)
      setServiceStatus('ready')
      addLog('✓ TranslatorService initialized successfully')
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Unknown error'
      setServiceStatus('error')
      setDownloadStatus(DownloadStatus.FAILED)
      setDownloadProgress(null)
      setError(errorMsg)
      addLog(`✗ Initialization failed: ${errorMsg}`)
    }
  }

  const handleDetectLanguage = async () => {
    // Initialize service if not already done
    if (!serviceRef.current) {
      await handleInitialize()
      if (!serviceRef.current) {
        setError('Service initialization failed')
        return
      }
    }

    try {
      setIsProcessing(true)
      setError(null)
      setDetectedLanguages([])
      addLog('Starting language detection...')

      const results = await serviceRef.current.detectLanguage(inputText)

      setDetectedLanguages(results)
      setRecentDetection(results[0] ?? null)
      addLog(
        `✓ Detected ${results.length} language(s): ${results
          .map((r) => `${r.detectedLanguage} (${(r.confidence * 100).toFixed(1)}%)`)
          .join(', ')}`
      )
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Unknown error'
      setError(errorMsg)
      addLog(`✗ Detection failed: ${errorMsg}`)
    } finally {
      setIsProcessing(false)
    }
  }

  const handleTranslate = async () => {
    // Initialize service if not already done
    if (!serviceRef.current) {
      await handleInitialize()
      if (!serviceRef.current) {
        setError('Service initialization failed')
        return
      }
    }

    const targetLabel = getLanguageLabel(targetLanguage)
    const sourceLabel = getLanguageLabel(sourceLanguage)
    const isAutoDetect = sourceLanguage === 'auto'

    try {
      setIsProcessing(true)
      setError(null)
      setTranslationResult(null)
      setStreamOutput('')
      setAutoDetectResult(null)
      setTranslationStatus('processing')
      setTranslationDuration(0)
      translationStartRef.current = Date.now()
      setTranslationStatusMessage(
        isAutoDetect
          ? `Detecting source language → ${targetLabel}`
          : `Translating ${sourceLabel} → ${targetLabel}`
      )

      addLog(
        isAutoDetect
          ? `Starting auto-detect translation to ${targetLanguage}...`
          : `Starting translation from ${sourceLanguage} to ${targetLanguage}...`
      )

      if (isAutoDetect) {
        const result = await serviceRef.current.detectAndTranslate(inputText, targetLanguage, {
          preserveReadingLevel: true,
        })

        const detectedLang = result.detectedLanguage ?? result.sourceLanguage
        const normalizedResult: AutoDetectTranslationResult = {
          ...result,
          detectedLanguage: detectedLang,
        }

        setTranslationResult(normalizedResult)
        setRecentDetection({
          detectedLanguage: detectedLang,
          confidence: result.confidence,
        })
        setTranslationStatus('success')
        setTranslationStatusMessage(
          `Detected ${getLanguageLabel(detectedLang)} → ${targetLabel}`
        )
        addLog(
          `✓ Auto-detected ${detectedLang} (${(result.confidence * 100).toFixed(1)}%) and translated (Δ ${(result.readingLevel.delta * 100).toFixed(1)}%)`
        )
      } else {
        const result = await serviceRef.current.translateDetailed(inputText, {
          sourceLanguage: sourceLanguage as AITranslatorLanguage,
          targetLanguage,
          preserveReadingLevel: true,
        })

        setTranslationResult(result)
        setRecentDetection(null)
        setTranslationStatus('success')
        setTranslationStatusMessage(`Translated ${sourceLabel} → ${targetLabel}`)
        addLog(
          `✓ Translation complete (${result.translatedText.length} characters, Δ reading level ${(result.readingLevel.delta * 100).toFixed(1)}%)`
        )
      }
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Unknown error'
      setError(errorMsg)
      setTranslationStatus('error')
      setTranslationStatusMessage('Translation failed')
      addLog(`✗ Translation failed: ${errorMsg}`)
    } finally {
      setIsProcessing(false)
      if (translationStartRef.current) {
        setTranslationDuration(Date.now() - translationStartRef.current)
        translationStartRef.current = null
      }
    }
  }

  const handleStreamTranslate = async () => {
    // Initialize service if not already done
    if (!serviceRef.current) {
      await handleInitialize()
      if (!serviceRef.current) {
        setError('Service initialization failed')
        return
      }
    }

    if (sourceLanguage === 'auto') {
      const message = 'Streaming translation requires a specific source language.'
      setError(message)
      setTranslationStatus('error')
      setTranslationStatusMessage(message)
      addLog('✗ Streaming translation requires a specific source language.')
      return
    }

    try {
      setIsProcessing(true)
      setError(null)
      setStreamOutput('')
      setAutoDetectResult(null)
      setTranslationStatus('processing')
      setTranslationDuration(0)
      translationStartRef.current = Date.now()

      const sourceLabel = getLanguageLabel(sourceLanguage)
      const targetLabel = getLanguageLabel(targetLanguage)

      setTranslationStatusMessage(`Streaming ${sourceLabel} → ${targetLabel}`)
      addLog(`Starting streaming translation from ${sourceLanguage} to ${targetLanguage}...`)

      let chunks = 0
      for await (const chunk of serviceRef.current.translateStream(inputText, {
        sourceLanguage: sourceLanguage as AITranslatorLanguage,
        targetLanguage,
      })) {
        setStreamOutput((prev) => prev + chunk)
        chunks++
      }

      setTranslationStatus('success')
      setTranslationStatusMessage(`Streaming complete ${sourceLabel} → ${targetLabel}`)
      addLog(`✓ Streaming complete (${chunks} chunks received)`)
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Unknown error'
      setError(errorMsg)
      setTranslationStatus('error')
      setTranslationStatusMessage('Streaming translation failed')
      addLog(`✗ Streaming failed: ${errorMsg}`)
    } finally {
      setIsProcessing(false)
      if (translationStartRef.current) {
        setTranslationDuration(Date.now() - translationStartRef.current)
        translationStartRef.current = null
      }
    }
  }

  const handleAutoDetectAndTranslate = async () => {
    // Initialize service if not already done
    if (!serviceRef.current) {
      await handleInitialize()
      if (!serviceRef.current) {
        setError('Service initialization failed')
        return
      }
    }

    const targetLabel = getLanguageLabel(targetLanguage)

    try {
      setIsProcessing(true)
      setError(null)
      setAutoDetectResult(null)
      setTranslationStatus('processing')
      setTranslationDuration(0)
      translationStartRef.current = Date.now()
      setTranslationStatusMessage(`Detecting source language → ${targetLabel}`)
      addLog(`Starting auto-detect and translate to ${targetLanguage}...`)

      const result = await serviceRef.current.detectAndTranslate(inputText, targetLanguage, {
        preserveReadingLevel: true,
      })

      const detectedLang = result.detectedLanguage ?? result.sourceLanguage
      const normalizedResult: AutoDetectTranslationResult = {
        ...result,
        detectedLanguage: detectedLang,
      }

      setAutoDetectResult(normalizedResult)
      setRecentDetection({
        detectedLanguage: detectedLang,
        confidence: result.confidence,
      })
      setTranslationStatus('success')
      setTranslationStatusMessage(
        `Detected ${getLanguageLabel(detectedLang)} → ${targetLabel}`
      )
      addLog(
        `✓ Auto-detected ${detectedLang} (${(result.confidence * 100).toFixed(1)}% confidence) and translated (Δ ${(result.readingLevel.delta * 100).toFixed(1)}%)`
      )
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Unknown error'
      setError(errorMsg)
      setTranslationStatus('error')
      setTranslationStatusMessage('Auto-detect translation failed')
      addLog(`✗ Auto-detect and translate failed: ${errorMsg}`)
    } finally {
      setIsProcessing(false)
      if (translationStartRef.current) {
        setTranslationDuration(Date.now() - translationStartRef.current)
        translationStartRef.current = null
      }
    }
  }

  const handleSourceLanguageSelect = (language: LanguageSelectorValue) => {
    setSourceLanguage(language)
    if (language !== 'auto') {
      setRecentDetection(null)
      setLastManualSource(language)
    }
  }

  const handleTargetLanguageSelect = (language: LanguageSelectorValue) => {
    if (language === 'auto') {
      return
    }
    setTargetLanguage(language)
  }

  const handleToggleFavoriteLanguage = (code: string) => {
    if (!findLanguageByCode(code)) {
      return
    }

    setFavoriteLanguages((prev) => {
      if (prev.includes(code as AITranslatorLanguage)) {
        return prev.filter((item) => item !== code)
      }
      return [...prev, code as AITranslatorLanguage]
    })
  }

  const handleSwapLanguages = () => {
    const currentTarget = targetLanguage
    const currentSource = sourceLanguage

    const nextTarget =
      currentSource === 'auto'
        ? recentDetection?.detectedLanguage ?? lastManualSource
        : (currentSource as AITranslatorLanguage)

    setSourceLanguage(currentTarget)
    setTargetLanguage(nextTarget)
    setLastManualSource(currentTarget)
    setRecentDetection(null)
    setAutoDetectResult(null)
    addLog(
      `Swapped languages (${getLanguageLabel(currentTarget)} <-> ${getLanguageLabel(nextTarget)})`
    )
  }

  const handleDestroy = useCallback(() => {
    if (serviceRef.current) {
      serviceRef.current.destroy()
      serviceRef.current = null
      setServiceStatus('idle')
      setTranslationStatus('idle')
      setTranslationStatusMessage(undefined)
      setTranslationDuration(0)
      addLog('Service destroyed')
    }
  }, [])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      handleDestroy()
    }
  }, [handleDestroy])

  const swapDisabled = isProcessing
  const swapButtonTitle = swapDisabled
    ? 'Finish the current operation before swapping languages'
    : 'Swap source and target languages'
  const translateButtonLabel = sourceLanguage === 'auto' ? 'Detect & Translate' : 'Translate'
  const streamingDisabled = sourceLanguage === 'auto'
  const currentDirectionLabel = `${getLanguageLabel(sourceLanguage)} → ${getLanguageLabel(targetLanguage)}`
  const translationResultDirection = recentDetection
    ? `${getLanguageLabel(recentDetection.detectedLanguage)} → ${getLanguageLabel(targetLanguage)}`
    : currentDirectionLabel

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-6">
      {/* Header */}
      <div className="rounded-lg border border-neutral-200 bg-white p-6 shadow-sm">
        <h1 className="text-2xl font-bold text-neutral-900">Translator API Test Suite</h1>
        <p className="mt-2 text-sm text-neutral-600">
          Test the Chrome Translator and Language Detector APIs with automatic language detection,
          translation, and streaming
        </p>
      </div>

      {/* Diagnostics */}
      <div className="rounded-lg border border-neutral-200 bg-white p-6 shadow-sm">
        <ChromeAiDiagnostics />
      </div>

      {/* Service Status */}
      <div className="rounded-lg border border-neutral-200 bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-neutral-900">Service Status</h2>
            <p className="mt-1 text-sm text-neutral-600">
              Status:{' '}
              <span
                className={`font-semibold ${
                  serviceStatus === 'ready'
                    ? 'text-green-600'
                    : serviceStatus === 'error'
                      ? 'text-red-600'
                      : 'text-neutral-600'
                }`}
              >
                {serviceStatus}
              </span>
            </p>
            {serviceStatus === 'idle' && (
              <p className="mt-2 text-xs text-blue-600">
                Note: The Translator API initializes lazily. Skip "Initialize" and click a translation button directly to start.
              </p>
            )}
          </div>
          <div className="flex gap-2">
            <button
              onClick={handleInitialize}
              disabled={serviceStatus === 'ready' || serviceStatus === 'initializing'}
              className="flex items-center gap-2 rounded-lg bg-primary-600 px-4 py-2 text-sm font-semibold text-white hover:bg-primary-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {serviceStatus === 'initializing' && !downloadProgress && (
                <InlineSpinner size="sm" variant="white" />
              )}
              {serviceStatus === 'initializing' ? 'Initializing...' : 'Initialize Service'}
            </button>
            <button
              onClick={handleDestroy}
              disabled={serviceStatus !== 'ready'}
              className="rounded-lg border border-neutral-300 px-4 py-2 text-sm font-semibold text-neutral-700 hover:border-neutral-400 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Destroy
            </button>
          </div>
        </div>

        {/* Download Progress */}
        {serviceStatus === 'initializing' && downloadProgress && (
          <div className="mt-4">
            <ModelDownloadProgress
              loaded={downloadProgress.loaded}
              total={downloadProgress.total}
              status={downloadStatus}
              variant="primary"
              animated={true}
            />
          </div>
        )}

        {/* Initialization Status (no download) */}
        {serviceStatus === 'initializing' && !downloadProgress && (
          <div className="mt-4 flex items-center gap-2 text-sm text-neutral-700">
            <InlineSpinner size="sm" variant="primary" />
            <span>{downloadStatus}</span>
          </div>
        )}

        {error && (
          <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
            <strong>Error:</strong> {error}
          </div>
        )}
      </div>

      {/* Input Section */}
      <div className="rounded-lg border border-neutral-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-neutral-900">Input Text</h2>
        <textarea
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          className="mt-3 w-full rounded-lg border border-neutral-300 p-3 text-sm font-mono"
          rows={6}
          placeholder="Enter text to translate..."
        />
        <div className="mt-2 flex items-center justify-between text-xs text-neutral-500">
          <span>{inputText.length} characters</span>
          <button
            onClick={() => setInputText(DEFAULT_TEST_TEXT)}
            className="text-primary-600 hover:underline"
          >
            Reset to default
          </button>
        </div>
      </div>

      {/* Language Detection */}
      <div className="rounded-lg border border-neutral-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-neutral-900">Language Detection</h2>
        <p className="mt-1 text-sm text-neutral-600">
          Detect the language of the input text with confidence scores
        </p>

        <div className="mt-4">
          <button
            onClick={handleDetectLanguage}
            disabled={isProcessing}
            className="flex items-center gap-2 rounded-lg bg-primary-600 px-6 py-2 text-sm font-semibold text-white hover:bg-primary-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isProcessing && <InlineSpinner size="sm" variant="white" />}
            {isProcessing ? 'Detecting...' : 'Detect Language'}
          </button>
        </div>

        {detectedLanguages.length > 0 && (
          <div className="mt-4 rounded-lg border border-neutral-200 bg-neutral-50 p-4">
            <h3 className="text-sm font-semibold text-neutral-900">Detection Results:</h3>
            <ul className="mt-2 space-y-2">
              {detectedLanguages.map((result, i) => (
                <li key={i} className="flex items-center justify-between text-sm">
                  <div>
                    <span className="font-semibold text-neutral-800">
                      {getLanguageLabel(result.detectedLanguage)}
                    </span>
                    <span className="ml-2 text-xs uppercase text-neutral-500">
                      {result.detectedLanguage}
                    </span>
                  </div>
                  <span className="text-neutral-600">
                    {(result.confidence * 100).toFixed(1)}% confidence
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* Translation Controls */}
      <div className="rounded-lg border border-neutral-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-neutral-900">Translation</h2>
        <p className="mt-1 text-sm text-neutral-600">
          Choose source and target languages from 20+ options, search favorites, or let Chrome AI auto-detect the source language.
        </p>

        <div className="mt-4 space-y-4">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-start">
            <div className="flex-1 space-y-2">
              <LanguageSelector
                label="Source Language"
                value={sourceLanguage}
                onChange={handleSourceLanguageSelect}
                languages={LANGUAGE_OPTIONS}
                allowAutoDetect
                favorites={favoriteLanguages}
                onToggleFavorite={handleToggleFavoriteLanguage}
                helperText={
                  sourceLanguage === 'auto'
                    ? 'Auto detect runs language detection before translation.'
                    : undefined
                }
              />
              {recentDetection && sourceLanguage === 'auto' && (
                <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-600">
                  <span className="rounded-full bg-green-100 px-2 py-1 font-semibold text-green-700">
                    Detected {getLanguageLabel(recentDetection.detectedLanguage)}
                  </span>
                  <span>{(recentDetection.confidence * 100).toFixed(1)}% confidence</span>
                </div>
              )}
            </div>

            <div className="flex flex-col items-center justify-center gap-2 lg:w-40 lg:self-center">
              <button
                type="button"
                onClick={handleSwapLanguages}
                disabled={swapDisabled}
                title={swapButtonTitle}
                className="flex items-center justify-center rounded-full border border-neutral-300 p-3 text-neutral-600 transition hover:border-primary-400 hover:text-primary-600 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <SwapIcon />
                <span className="sr-only">Swap languages</span>
              </button>
              <div className="text-center text-xs font-medium text-neutral-500">
                {currentDirectionLabel}
              </div>
            </div>

            <div className="flex-1">
              <LanguageSelector
                label="Target Language"
                value={targetLanguage}
                onChange={handleTargetLanguageSelect}
                languages={LANGUAGE_OPTIONS}
                favorites={favoriteLanguages}
                onToggleFavorite={handleToggleFavoriteLanguage}
              />
            </div>
          </div>

          <StatusIndicator
            status={translationStatus}
            message={translationStatusMessage}
            elapsedTime={translationDuration}
          />

          <div className="flex flex-wrap gap-3">
            <button
              onClick={handleTranslate}
              disabled={isProcessing}
              className="flex items-center gap-2 rounded-lg bg-primary-600 px-6 py-2 text-sm font-semibold text-white hover:bg-primary-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isProcessing && !streamOutput && <InlineSpinner size="sm" variant="white" />}
              {isProcessing && !streamOutput ? 'Translating...' : translateButtonLabel}
            </button>

            <button
              onClick={handleStreamTranslate}
              disabled={isProcessing || streamingDisabled}
              title={
                streamingDisabled
                  ? 'Select a specific source language to enable streaming'
                  : undefined
              }
              className="flex items-center gap-2 rounded-lg border border-primary-600 bg-white px-6 py-2 text-sm font-semibold text-primary-600 hover:bg-primary-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isProcessing && streamOutput && <InlineSpinner size="sm" variant="primary" />}
              {isProcessing && streamOutput ? 'Streaming...' : 'Stream Translate'}
            </button>
          </div>
        </div>

        {translationResult && (
          <div className="mt-4 rounded-lg border border-neutral-200 bg-neutral-50 p-4">
            <div className="flex items-start justify-between gap-3">
              <h3 className="text-sm font-semibold text-neutral-900">
                Translation Result ({translationResultDirection})
              </h3>
              <span
                className={`text-xs font-semibold ${
                  translationResult.readingLevel.preserved
                    ? 'text-green-600'
                    : 'text-orange-600'
                }`}
              >
                {translationResult.readingLevel.preserved
                  ? 'Reading level preserved'
                  : 'Reading level adjusted'}
              </span>
            </div>
            <div className="mt-2">
              <pre className="whitespace-pre-wrap text-sm font-mono text-neutral-700">
                {translationResult.translatedText}
              </pre>
            </div>
            <div className="mt-3 grid gap-2 text-xs text-neutral-600 md:grid-cols-2">
              <div>
                <span className="font-semibold text-neutral-700">Source:</span>{' '}
                {formatReadingSummary(translationResult.readingLevel.source)}
              </div>
              <div>
                <span className="font-semibold text-neutral-700">Target:</span>{' '}
                {formatReadingSummary(translationResult.readingLevel.target)}
              </div>
              <div>
                <span className="font-semibold text-neutral-700">Δ Reading level:</span>{' '}
                {(translationResult.readingLevel.delta * 100).toFixed(1)}%
              </div>
              <div>
                <span className="font-semibold text-neutral-700">Duration:</span>{' '}
                {translationResult.durationMs.toLocaleString()} ms
              </div>
              <div>
                <span className="font-semibold text-neutral-700">Chunks processed:</span>{' '}
                {translationResult.chunks.length}
              </div>
              <div>
                <span className="font-semibold text-neutral-700">Characters:</span>{' '}
                {translationResult.translatedText.length.toLocaleString()}
              </div>
            </div>

            {translationResult.chunks.length > 1 && (
              <div className="mt-3 rounded-lg border border-neutral-200 bg-white p-3">
                <h4 className="text-xs font-semibold uppercase tracking-wide text-neutral-500">
                  Chunk Breakdown
                </h4>
                <ul className="mt-2 space-y-1 text-xs text-neutral-600">
                  {translationResult.chunks.map((chunk) => (
                    <li key={chunk.index}>
                      Chunk {chunk.index + 1}: {chunk.sourceLength.toLocaleString()} →{' '}
                      {chunk.translatedLength.toLocaleString()} characters
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {translationResult.idiomNotes.length > 0 && (
              <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-3">
                <h4 className="text-xs font-semibold uppercase tracking-wide text-amber-700">
                  Idiom Notes
                </h4>
                <ul className="mt-2 space-y-2 text-xs text-amber-800">
                  {translationResult.idiomNotes.map((note, idx) => (
                    <li key={`${note.idiom}-${idx}`}>
                      <span className="font-semibold text-amber-900">{note.idiom}:</span>{' '}
                      {note.explanation}
                      <br />
                      <span className="text-amber-700">{note.culturalContext}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {streamOutput && (
          <div className="mt-4 rounded-lg border border-blue-200 bg-blue-50 p-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-neutral-900">
                Streaming Output ({currentDirectionLabel})
              </h3>
              {isProcessing && (
                <div className="flex items-center gap-2 text-xs text-neutral-600">
                  <span>Streaming</span>
                  <PulsingDot />
                </div>
              )}
            </div>
            <div className="mt-2">
              <pre className="whitespace-pre-wrap text-sm font-mono text-neutral-700">
                {streamOutput}
                {isProcessing && (
                  <span className="ml-1 inline-block h-4 w-1 animate-pulse bg-primary-600" />
                )}
              </pre>
            </div>
          </div>
        )}
      </div>

      {/* Auto-Detect and Translate */}
      <div className="rounded-lg border border-neutral-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-neutral-900">Auto-Detect and Translate</h2>
        <p className="mt-1 text-sm text-neutral-600">
          Automatically detect source language and translate to target language
        </p>

        <div className="mt-4 flex flex-col gap-4 md:flex-row md:items-end">
          <div className="flex-1">
            <LanguageSelector
              label="Target Language"
              value={targetLanguage}
              onChange={handleTargetLanguageSelect}
              languages={LANGUAGE_OPTIONS}
              favorites={favoriteLanguages}
              onToggleFavorite={handleToggleFavoriteLanguage}
            />
          </div>

          <div className="md:pt-5">
            <button
              onClick={handleAutoDetectAndTranslate}
              disabled={isProcessing}
              className="flex items-center gap-2 rounded-lg bg-green-600 px-6 py-2 text-sm font-semibold text-white hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isProcessing && <InlineSpinner size="sm" variant="white" />}
              {isProcessing ? 'Processing...' : 'Auto-Detect & Translate'}
            </button>
          </div>
        </div>

        {autoDetectResult && (
          <div className="mt-4 rounded-lg border border-green-200 bg-green-50 p-4">
            <div className="mb-3 flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between">
              <h3 className="text-sm font-semibold text-neutral-900">Auto-Detect Result:</h3>
              <div className="text-xs text-neutral-700 sm:text-right">
                <div>
                  Detected:{' '}
                  <strong>
                    {getLanguageLabel(autoDetectResult.detectedLanguage)} (
                    {autoDetectResult.detectedLanguage.toUpperCase()})
                  </strong>{' '}
                  {(autoDetectResult.confidence * 100).toFixed(1)}% confidence
                </div>
                <div>
                  Reading level:{' '}
                  {autoDetectResult.readingLevel.preserved ? (
                    <span className="font-semibold text-green-600">preserved</span>
                  ) : (
                    <span className="font-semibold text-orange-600">adjusted</span>
                  )}
                  {' · Δ '}
                  {(autoDetectResult.readingLevel.delta * 100).toFixed(1)}%
                </div>
              </div>
            </div>
            <div>
              <pre className="whitespace-pre-wrap text-sm font-mono text-neutral-700">
                {autoDetectResult.translatedText}
              </pre>
            </div>
            <div className="mt-3 grid gap-2 text-xs text-neutral-600 md:grid-cols-2">
              <div>
                <span className="font-semibold text-neutral-700">Source profile:</span>{' '}
                {formatReadingSummary(autoDetectResult.readingLevel.source)}
              </div>
              <div>
                <span className="font-semibold text-neutral-700">Target profile:</span>{' '}
                {formatReadingSummary(autoDetectResult.readingLevel.target)}
              </div>
              <div>
                <span className="font-semibold text-neutral-700">Duration:</span>{' '}
                {autoDetectResult.durationMs.toLocaleString()} ms
              </div>
              <div>
                <span className="font-semibold text-neutral-700">Chunks processed:</span>{' '}
                {autoDetectResult.chunks.length}
              </div>
            </div>

            {autoDetectResult.idiomNotes.length > 0 && (
              <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-3">
                <h4 className="text-xs font-semibold uppercase tracking-wide text-amber-700">
                  Idiom Notes
                </h4>
                <ul className="mt-2 space-y-2 text-xs text-amber-800">
                  {autoDetectResult.idiomNotes.map((note, idx) => (
                    <li key={`${note.idiom}-${idx}`}>
                      <span className="font-semibold text-amber-900">{note.idiom}:</span>{' '}
                      {note.explanation}
                      <br />
                      <span className="text-amber-700">{note.culturalContext}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Logs */}
      <div className="rounded-lg border border-neutral-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-neutral-900">Event Log</h2>
        <div className="mt-3 max-h-64 overflow-y-auto rounded-lg border border-neutral-200 bg-neutral-50 p-3">
          {logs.length === 0 ? (
            <p className="text-sm text-neutral-500">No events yet</p>
          ) : (
            <ul className="space-y-1 text-xs font-mono">
              {logs.map((log, i) => (
                <li key={i} className="text-neutral-700">
                  {log}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  )
}

const DEFAULT_TEST_TEXT = `Hello! This is a test of the Chrome Translator API. The API can detect languages and translate text between different languages in real-time. This technology makes it easier to communicate across language barriers.`

const SwapIcon = () => (
  <svg
    className="h-5 w-5"
    xmlns="http://www.w3.org/2000/svg"
    fill="none"
    viewBox="0 0 24 24"
    strokeWidth={1.5}
    stroke="currentColor"
    aria-hidden="true"
  >
    <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 7.5h13.5m0 0L15 4.5m3 3 3 3m-3 9H4.5m0 0L9 19.5m-4.5 0L6 16.5" />
  </svg>
)

const getLanguageLabel = (value: LanguageSelectorValue | AITranslatorLanguage): string => {
  if (value === 'auto') {
    return 'Auto Detect'
  }
  return findLanguageByCode(value)?.name ?? value
}
