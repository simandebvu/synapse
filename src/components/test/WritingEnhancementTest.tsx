import { useState, useRef, useEffect, useCallback } from 'react'
import { WritingEnhancementService, type AIModelDownloadProgress } from '@/lib/chrome-ai'
import type {
  WritingSuggestion,
  KeyPoint,
  WritingEnhancementResult,
} from '@/lib/chrome-ai/services/WritingEnhancementService'
import type { EnhancedProofreadResult } from '@/lib/chrome-ai/services/ProofreaderService'
import { ChromeAiDiagnostics } from './ChromeAiDiagnostics'
import {
  InlineSpinner,
  ModelDownloadProgress,
  DownloadStatus,
} from '@/components/ui'

/**
 * Test component for Chrome Writing Enhancement APIs
 * This component allows manual testing of all WritingEnhancementService features
 */
export const WritingEnhancementTest = () => {
  const [serviceStatus, setServiceStatus] = useState<'idle' | 'initializing' | 'ready' | 'error'>('idle')
  const [isProcessing, setIsProcessing] = useState(false)
  const [inputText, setInputText] = useState(DEFAULT_TEST_TEXT)
  const [selectedTone, setSelectedTone] = useState<'professional' | 'casual' | 'academic' | 'simple'>('professional')
  const [error, setError] = useState<string | null>(null)
  const [logs, setLogs] = useState<string[]>([])
  const [downloadProgress, setDownloadProgress] = useState<AIModelDownloadProgress | null>(null)
  const [downloadStatus, setDownloadStatus] = useState<string>(DownloadStatus.CHECKING)

  // Results for individual operations
  const [grammarResult, setGrammarResult] = useState<EnhancedProofreadResult | null>(null)
  const [toneResult, setToneResult] = useState<string | null>(null)
  const [keyPointsResult, setKeyPointsResult] = useState<KeyPoint[] | null>(null)
  const [expandedResult, setExpandedResult] = useState<string | null>(null)
  const [suggestionsResult, setSuggestionsResult] = useState<WritingSuggestion[] | null>(null)
  const [combinedResult, setCombinedResult] = useState<WritingEnhancementResult | null>(null)

  const serviceRef = useRef<WritingEnhancementService | null>(null)

  const addLog = (message: string) => {
    const timestamp = new Date().toLocaleTimeString()
    setLogs((prev) => [`[${timestamp}] ${message}`, ...prev].slice(0, 30))
  }

  const clearResults = () => {
    setGrammarResult(null)
    setToneResult(null)
    setKeyPointsResult(null)
    setExpandedResult(null)
    setSuggestionsResult(null)
    setCombinedResult(null)
  }

  const handleInitialize = async () => {
    try {
      setServiceStatus('initializing')
      setError(null)
      setDownloadProgress(null)
      setDownloadStatus(DownloadStatus.CHECKING)
      clearResults()
      addLog('Initializing WritingEnhancementService...')

      const service = new WritingEnhancementService()

      await service.initialize()
      serviceRef.current = service

      setDownloadStatus(DownloadStatus.READY)
      setDownloadProgress(null)
      setServiceStatus('ready')
      addLog('✓ WritingEnhancementService initialized successfully')
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Unknown error'
      setServiceStatus('error')
      setDownloadStatus(DownloadStatus.FAILED)
      setDownloadProgress(null)
      setError(errorMsg)
      addLog(`✗ Initialization failed: ${errorMsg}`)
    }
  }

  const handleCorrectGrammar = async () => {
    if (!serviceRef.current) {
      setError('Service not initialized')
      return
    }

    try {
      setIsProcessing(true)
      setError(null)
      setGrammarResult(null)
      addLog('Starting grammar correction...')

      const result = await serviceRef.current.correctGrammar(inputText)

      setGrammarResult(result)
      addLog(`✓ Grammar correction complete (${result.stats.totalCorrections} corrections found)`)
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Unknown error'
      setError(errorMsg)
      addLog(`✗ Grammar correction failed: ${errorMsg}`)
    } finally {
      setIsProcessing(false)
    }
  }

  const handleAdjustTone = async () => {
    if (!serviceRef.current) {
      setError('Service not initialized')
      return
    }

    try {
      setIsProcessing(true)
      setError(null)
      setToneResult(null)
      addLog(`Starting tone adjustment to ${selectedTone}...`)

      const result = await serviceRef.current.adjustTone(inputText, selectedTone)

      setToneResult(result)
      addLog(`✓ Tone adjustment complete (${result.length} characters)`)
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Unknown error'
      setError(errorMsg)
      addLog(`✗ Tone adjustment failed: ${errorMsg}`)
    } finally {
      setIsProcessing(false)
    }
  }

  const handleExtractKeyPoints = async () => {
    if (!serviceRef.current) {
      setError('Service not initialized')
      return
    }

    try {
      setIsProcessing(true)
      setError(null)
      setKeyPointsResult(null)
      addLog('Extracting key points...')

      const result = await serviceRef.current.extractKeyPoints(inputText)

      setKeyPointsResult(result)
      addLog(`✓ Key point extraction complete (${result.length} points found)`)
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Unknown error'
      setError(errorMsg)
      addLog(`✗ Key point extraction failed: ${errorMsg}`)
    } finally {
      setIsProcessing(false)
    }
  }

  const handleExpandText = async () => {
    if (!serviceRef.current) {
      setError('Service not initialized')
      return
    }

    try {
      setIsProcessing(true)
      setError(null)
      setExpandedResult(null)
      addLog('Expanding text...')

      const result = await serviceRef.current.expandText(inputText, 'medium')

      setExpandedResult(result)
      addLog(`✓ Text expansion complete (${inputText.length} → ${result.length} characters)`)
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Unknown error'
      setError(errorMsg)
      addLog(`✗ Text expansion failed: ${errorMsg}`)
    } finally {
      setIsProcessing(false)
    }
  }

  const handleGetSuggestions = async () => {
    if (!serviceRef.current) {
      setError('Service not initialized')
      return
    }

    try {
      setIsProcessing(true)
      setError(null)
      setSuggestionsResult(null)
      addLog('Getting writing suggestions...')

      const result = await serviceRef.current.getWritingSuggestions(inputText)

      setSuggestionsResult(result)
      addLog(`✓ Writing suggestions complete (${result.length} suggestions found)`)
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Unknown error'
      setError(errorMsg)
      addLog(`✗ Writing suggestions failed: ${errorMsg}`)
    } finally {
      setIsProcessing(false)
    }
  }

  const handleEnhanceAll = async () => {
    if (!serviceRef.current) {
      setError('Service not initialized')
      return
    }

    try {
      setIsProcessing(true)
      setError(null)
      setCombinedResult(null)
      addLog('Running all enhancements...')

      const result = await serviceRef.current.enhanceText(inputText, {
        correctGrammar: true,
        extractKeyPoints: true,
        getSuggestions: true,
        adjustTone: selectedTone,
        expand: false, // Skip expansion in combined test
      })

      setCombinedResult(result)
      addLog(`✓ All enhancements complete`)
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Unknown error'
      setError(errorMsg)
      addLog(`✗ Combined enhancement failed: ${errorMsg}`)
    } finally {
      setIsProcessing(false)
    }
  }

  const handleDestroy = useCallback(() => {
    if (serviceRef.current) {
      serviceRef.current.destroy()
      serviceRef.current = null
      setServiceStatus('idle')
      clearResults()
      addLog('Service destroyed')
    }
  }, [])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      handleDestroy()
    }
  }, [handleDestroy])

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-6">
      {/* Header */}
      <div className="rounded-lg border border-neutral-200 bg-white p-6 shadow-sm">
        <h1 className="text-2xl font-bold text-neutral-900">Writing Enhancement Test Suite</h1>
        <p className="mt-2 text-sm text-neutral-600">
          Test the Chrome Writing Enhancement APIs (Writer, Proofreader, Prompt, Rewriter)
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
          </div>
          <div className="flex gap-2">
            <button
              onClick={handleInitialize}
              disabled={serviceStatus === 'ready' || serviceStatus === 'initializing'}
              className="flex items-center gap-2 rounded-lg bg-primary-600 px-4 py-2 text-sm font-semibold text-white hover:bg-primary-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {serviceStatus === 'initializing' && <InlineSpinner size="sm" variant="white" />}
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
          rows={8}
          placeholder="Enter text to enhance..."
        />
        <div className="mt-2 flex items-center justify-between text-xs text-neutral-500">
          <span>{inputText.length} characters</span>
          <div className="flex gap-3">
            <button
              onClick={() => setInputText(DEFAULT_TEST_TEXT)}
              className="text-primary-600 hover:underline"
            >
              Use default text
            </button>
            <button
              onClick={() => setInputText(QUICK_TEST_PROMPTS[0])}
              className="text-primary-600 hover:underline"
            >
              Short example
            </button>
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="rounded-lg border border-neutral-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-neutral-900">Test Operations</h2>

        <div className="mt-4 grid gap-3">
          {/* Grammar Correction */}
          <div className="flex items-center gap-4">
            <button
              onClick={handleCorrectGrammar}
              disabled={serviceStatus !== 'ready' || isProcessing}
              className="flex items-center gap-2 rounded-lg bg-primary-600 px-6 py-2 text-sm font-semibold text-white hover:bg-primary-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isProcessing && <InlineSpinner size="sm" variant="white" />}
              Test Grammar Correction
            </button>
            <span className="text-xs text-neutral-500">Requires Proofreader API</span>
          </div>

          {/* Tone Adjustment */}
          <div className="flex items-center gap-4">
            <select
              value={selectedTone}
              onChange={(e) => setSelectedTone(e.target.value as typeof selectedTone)}
              className="rounded-lg border border-neutral-300 px-3 py-2 text-sm"
            >
              <option value="professional">Professional</option>
              <option value="casual">Casual</option>
              <option value="academic">Academic</option>
              <option value="simple">Simple</option>
            </select>
            <button
              onClick={handleAdjustTone}
              disabled={serviceStatus !== 'ready' || isProcessing}
              className="flex items-center gap-2 rounded-lg bg-primary-600 px-6 py-2 text-sm font-semibold text-white hover:bg-primary-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isProcessing && <InlineSpinner size="sm" variant="white" />}
              Test Tone Adjustment
            </button>
            <span className="text-xs text-neutral-500">Requires Writer/Rewriter API</span>
          </div>

          {/* Key Points */}
          <div className="flex items-center gap-4">
            <button
              onClick={handleExtractKeyPoints}
              disabled={serviceStatus !== 'ready' || isProcessing}
              className="flex items-center gap-2 rounded-lg bg-primary-600 px-6 py-2 text-sm font-semibold text-white hover:bg-primary-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isProcessing && <InlineSpinner size="sm" variant="white" />}
              Test Key Point Extraction
            </button>
            <span className="text-xs text-neutral-500">Requires Prompt API</span>
          </div>

          {/* Text Expansion */}
          <div className="flex items-center gap-4">
            <button
              onClick={handleExpandText}
              disabled={serviceStatus !== 'ready' || isProcessing}
              className="flex items-center gap-2 rounded-lg bg-primary-600 px-6 py-2 text-sm font-semibold text-white hover:bg-primary-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isProcessing && <InlineSpinner size="sm" variant="white" />}
              Test Text Expansion
            </button>
            <span className="text-xs text-neutral-500">Requires Writer API</span>
          </div>

          {/* Writing Suggestions */}
          <div className="flex items-center gap-4">
            <button
              onClick={handleGetSuggestions}
              disabled={serviceStatus !== 'ready' || isProcessing}
              className="flex items-center gap-2 rounded-lg bg-primary-600 px-6 py-2 text-sm font-semibold text-white hover:bg-primary-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isProcessing && <InlineSpinner size="sm" variant="white" />}
              Test Writing Suggestions
            </button>
            <span className="text-xs text-neutral-500">Requires Prompt API</span>
          </div>

          {/* Combined Enhancement */}
          <div className="mt-4 border-t border-neutral-200 pt-4">
            <button
              onClick={handleEnhanceAll}
              disabled={serviceStatus !== 'ready' || isProcessing}
              className="flex items-center gap-2 rounded-lg bg-green-600 px-6 py-2 text-sm font-semibold text-white hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isProcessing && <InlineSpinner size="sm" variant="white" />}
              Test All Enhancements (Combined)
            </button>
          </div>
        </div>
      </div>

      {/* Results Section */}
      {(grammarResult || toneResult || keyPointsResult || expandedResult || suggestionsResult || combinedResult) && (
        <div className="space-y-4">
          {/* Grammar Results */}
          {grammarResult && (
            <div className="rounded-lg border border-neutral-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-semibold text-neutral-900">Grammar Correction Results</h2>
              <div className="mt-3 rounded-lg border border-neutral-200 bg-neutral-50 p-4 text-sm">
                <pre className="whitespace-pre-wrap font-mono">{grammarResult.corrected}</pre>
              </div>
              <div className="mt-3 flex gap-4 text-xs text-neutral-600">
                <span>Total corrections: {grammarResult.stats.totalCorrections}</span>
                <span>Grammar: {grammarResult.stats.grammarErrors}</span>
                <span>Spelling: {grammarResult.stats.spellingErrors}</span>
                <span>Punctuation: {grammarResult.stats.punctuationErrors}</span>
                <span>Style: {grammarResult.stats.styleIssues}</span>
              </div>
            </div>
          )}

          {/* Tone Results */}
          {toneResult && (
            <div className="rounded-lg border border-neutral-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-semibold text-neutral-900">Tone Adjusted ({selectedTone})</h2>
              <div className="mt-3 rounded-lg border border-neutral-200 bg-neutral-50 p-4 text-sm">
                <pre className="whitespace-pre-wrap font-mono">{toneResult}</pre>
              </div>
              <div className="mt-2 text-xs text-neutral-500">{toneResult.length} characters</div>
            </div>
          )}

          {/* Key Points Results */}
          {keyPointsResult && (
            <div className="rounded-lg border border-neutral-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-semibold text-neutral-900">Key Points Extracted</h2>
              <ul className="mt-3 space-y-2">
                {keyPointsResult.map((point, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className={`inline-block h-2 w-2 rounded-full mt-1.5 flex-shrink-0 ${
                      point.importance === 'primary' ? 'bg-primary-600' :
                      point.importance === 'secondary' ? 'bg-primary-400' :
                      'bg-neutral-400'
                    }`}></span>
                    <span className="text-sm text-neutral-800">{point.point}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Expanded Results */}
          {expandedResult && (
            <div className="rounded-lg border border-neutral-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-semibold text-neutral-900">Expanded Text</h2>
              <div className="mt-3 rounded-lg border border-neutral-200 bg-neutral-50 p-4 text-sm">
                <pre className="whitespace-pre-wrap font-mono">{expandedResult}</pre>
              </div>
              <div className="mt-2 text-xs text-neutral-500">
                {inputText.length} → {expandedResult.length} characters ({Math.round((expandedResult.length / inputText.length) * 100)}% of original)
              </div>
            </div>
          )}

          {/* Suggestions Results */}
          {suggestionsResult && (
            <div className="rounded-lg border border-neutral-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-semibold text-neutral-900">Writing Suggestions</h2>
              <div className="mt-3 space-y-3">
                {suggestionsResult.map((suggestion, idx) => (
                  <div key={idx} className="rounded-lg border border-neutral-200 p-4">
                    <div className="flex items-start gap-2">
                      <span className={`inline-block rounded px-2 py-0.5 text-xs font-medium ${
                        suggestion.priority === 'high' ? 'bg-red-100 text-red-800' :
                        suggestion.priority === 'medium' ? 'bg-yellow-100 text-yellow-800' :
                        'bg-neutral-100 text-neutral-800'
                      }`}>
                        {suggestion.category}
                      </span>
                    </div>
                    <p className="mt-2 text-sm font-medium text-neutral-900">{suggestion.issue}</p>
                    <p className="mt-1 text-sm text-neutral-700">{suggestion.suggestion}</p>
                    {suggestion.example && (
                      <div className="mt-2 rounded bg-neutral-50 p-2">
                        <p className="text-xs text-neutral-600">{suggestion.example}</p>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Combined Results */}
          {combinedResult && (
            <div className="rounded-lg border border-green-200 bg-green-50 p-6 shadow-sm">
              <h2 className="text-lg font-semibold text-green-900">Combined Enhancement Results</h2>
              <div className="mt-3 space-y-3 text-sm text-green-800">
                {combinedResult.corrected && <p>✓ Grammar corrected</p>}
                {combinedResult.toneAdjusted && <p>✓ Tone adjusted to {selectedTone}</p>}
                {combinedResult.keyPoints && <p>✓ {combinedResult.keyPoints.length} key points extracted</p>}
                {combinedResult.suggestions && <p>✓ {combinedResult.suggestions.length} suggestions provided</p>}
              </div>
            </div>
          )}
        </div>
      )}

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

const DEFAULT_TEST_TEXT = `The implementation of AI technology in modern software development has become increasingly prevalent. However, many developers struggle to understand the nuances of different AI models and their appropriate use cases. This article explores best practices for integrating AI into production systems, including considerations for latency, cost, and user experience.`

const QUICK_TEST_PROMPTS = [
  'AI is transforming software development.',
  'Draft blog post about climate change and renewable energy',
  'Explain machine learning to beginners in simple terms',
]
