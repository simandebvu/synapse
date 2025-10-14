import { useState, useRef, useEffect, useCallback } from 'react'
import { RewriterService, type ReadingLevel, type AIModelDownloadProgress } from '@/lib/chrome-ai'
import { ChromeAiDiagnostics } from './ChromeAiDiagnostics'
import {
  InlineSpinner,
  ProgressBar,
  PulsingDot,
  ModelDownloadProgress,
  DownloadStatus,
} from '@/components/ui'

/**
 * Test component for Chrome Rewriter API wrapper
 * This component allows manual testing of all RewriterService features
 */
export const RewriterTest = () => {
  const [serviceStatus, setServiceStatus] = useState<'idle' | 'initializing' | 'ready' | 'error'>('idle')
  const [isProcessing, setIsProcessing] = useState(false)
  const [inputText, setInputText] = useState(DEFAULT_TEST_TEXT)
  const [outputText, setOutputText] = useState('')
  const [streamOutput, setStreamOutput] = useState('')
  const [readingLevel, setReadingLevel] = useState<ReadingLevel>('elementary')
  const [error, setError] = useState<string | null>(null)
  const [logs, setLogs] = useState<string[]>([])
  const [progress, setProgress] = useState<{ current: number; total: number } | null>(null)
  const [downloadProgress, setDownloadProgress] = useState<AIModelDownloadProgress | null>(null)
  const [downloadStatus, setDownloadStatus] = useState<string>(DownloadStatus.CHECKING)

  const serviceRef = useRef<RewriterService | null>(null)

  const addLog = (message: string) => {
    const timestamp = new Date().toLocaleTimeString()
    setLogs((prev) => [`[${timestamp}] ${message}`, ...prev].slice(0, 20))
  }

  const handleInitialize = async () => {
    try {
      setServiceStatus('initializing')
      setError(null)
      setDownloadProgress(null)
      setDownloadStatus(DownloadStatus.CHECKING)
      addLog('Initializing RewriterService...')

      const service = new RewriterService({
        enableRetry: true,
        enableChunking: true,
        enableValidation: true,
        language: 'en', // Specify English output
      })

      await service.initialize({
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
      addLog('✓ RewriterService initialized successfully')
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Unknown error'
      setServiceStatus('error')
      setDownloadStatus(DownloadStatus.FAILED)
      setDownloadProgress(null)
      setError(errorMsg)
      addLog(`✗ Initialization failed: ${errorMsg}`)
    }
  }

  const handleSimplify = async () => {
    if (!serviceRef.current) {
      setError('Service not initialized')
      return
    }

    try {
      setIsProcessing(true)
      setError(null)
      setOutputText('')
      setProgress(null)
      addLog(`Starting simplification to ${readingLevel} level...`)

      const result = await serviceRef.current.simplify(inputText, {
        readingLevel,
        onProgress: (current, total) => {
          setProgress({ current, total })
          addLog(`Processing chunk ${current}/${total}`)
        },
      })

      setOutputText(result)
      addLog(`✓ Simplification complete (${result.length} characters)`)
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Unknown error'
      setError(errorMsg)
      addLog(`✗ Simplification failed: ${errorMsg}`)
    } finally {
      setIsProcessing(false)
      setProgress(null)
    }
  }

  const handleStreamRewrite = async () => {
    if (!serviceRef.current) {
      setError('Service not initialized')
      return
    }

    try {
      setIsProcessing(true)
      setError(null)
      setStreamOutput('')
      addLog('Starting streaming rewrite...')

      let chunks = 0
      for await (const chunk of serviceRef.current.rewriteStream(inputText, {
        tone: 'more-casual',
        length: 'shorter',
      })) {
        setStreamOutput((prev) => prev + chunk)
        chunks++
      }

      addLog(`✓ Streaming complete (${chunks} chunks received)`)
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Unknown error'
      setError(errorMsg)
      addLog(`✗ Streaming failed: ${errorMsg}`)
    } finally {
      setIsProcessing(false)
    }
  }

  const handleDestroy = useCallback(() => {
    if (serviceRef.current) {
      serviceRef.current.destroy()
      serviceRef.current = null
      setServiceStatus('idle')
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
        <h1 className="text-2xl font-bold text-neutral-900">Rewriter API Test Suite</h1>
        <p className="mt-2 text-sm text-neutral-600">
          Test the Chrome Rewriter API wrapper with validation, chunking, and retry logic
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
          rows={8}
          placeholder="Enter text to rewrite..."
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

      {/* Controls */}
      <div className="rounded-lg border border-neutral-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-neutral-900">Test Operations</h2>

        <div className="mt-4 space-y-4">
          {/* Simplify Test */}
          <div className="flex items-center gap-4">
            <select
              value={readingLevel}
              onChange={(e) => setReadingLevel(e.target.value as ReadingLevel)}
              className="rounded-lg border border-neutral-300 px-3 py-2 text-sm"
            >
              <option value="elementary">Elementary (3rd-5th grade)</option>
              <option value="middle-school">Middle School (6th-8th grade)</option>
              <option value="high-school">High School (9th-12th grade)</option>
              <option value="adult">Adult (College level)</option>
            </select>
            <button
              onClick={handleSimplify}
              disabled={serviceStatus !== 'ready' || isProcessing}
              className="flex items-center gap-2 rounded-lg bg-primary-600 px-6 py-2 text-sm font-semibold text-white hover:bg-primary-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isProcessing && !progress && <InlineSpinner size="sm" variant="white" />}
              {isProcessing && progress
                ? `Simplifying (${progress.current}/${progress.total})`
                : 'Test Simplify'}
            </button>
          </div>

          {/* Progress indicator for chunked processing */}
          {isProcessing && progress && progress.total > 1 && (
            <div className="mt-3">
              <ProgressBar
                value={progress.current}
                max={progress.total}
                size="md"
                showLabel
                label={`Processing chunk ${progress.current} of ${progress.total}`}
                variant="primary"
              />
            </div>
          )}

          {/* Stream Test */}
          <div>
            <button
              onClick={handleStreamRewrite}
              disabled={serviceStatus !== 'ready' || isProcessing}
              className="flex items-center gap-2 rounded-lg border border-primary-600 bg-white px-6 py-2 text-sm font-semibold text-primary-600 hover:bg-primary-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isProcessing && <InlineSpinner size="sm" variant="primary" />}
              {isProcessing ? 'Streaming...' : 'Test Streaming Rewrite'}
            </button>
          </div>
        </div>
      </div>

      {/* Output Section */}
      {outputText && (
        <div className="rounded-lg border border-neutral-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-neutral-900">Simplified Output</h2>
          <div className="mt-3 rounded-lg border border-neutral-200 bg-neutral-50 p-4 text-sm">
            <pre className="whitespace-pre-wrap font-mono">{outputText}</pre>
          </div>
          <div className="mt-2 text-xs text-neutral-500">{outputText.length} characters</div>
        </div>
      )}

      {/* Stream Output Section */}
      {streamOutput && (
        <div className="rounded-lg border border-neutral-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-neutral-900">Streaming Output</h2>
            {isProcessing && (
              <div className="flex items-center gap-2 text-sm text-neutral-600">
                <span>Streaming</span>
                <PulsingDot />
              </div>
            )}
          </div>
          <div className="mt-3 rounded-lg border border-neutral-200 bg-neutral-50 p-4 text-sm">
            <pre className="whitespace-pre-wrap font-mono">{streamOutput}</pre>
            {isProcessing && (
              <span className="ml-1 inline-block h-4 w-1 animate-pulse bg-primary-600" />
            )}
          </div>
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

const DEFAULT_TEST_TEXT = `Quantum entanglement is a physical phenomenon that occurs when pairs or groups of particles are generated, interact, or share spatial proximity in ways such that the quantum state of each particle cannot be described independently of the state of the others, even when the particles are separated by a large distance. The topic of quantum entanglement is at the heart of the disparity between classical and quantum physics: entanglement is a primary feature of quantum mechanics lacking in classical mechanics.

Measurements of physical properties such as position, momentum, spin, and polarization performed on entangled particles are found to be appropriately correlated. For example, if a pair of particles is generated in such a way that their total spin is known to be zero, and one particle is found to have clockwise spin on a certain axis, the spin of the other particle, measured on the same axis, will be found to be counterclockwise, as to be expected due to their entanglement. However, this behavior gives rise to seemingly paradoxical effects: any measurement of a property of a particle performs an irreversible collapse on that particle and will change the original quantum state.`