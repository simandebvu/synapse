import { useState, useRef, useEffect, useCallback, useMemo, type ChangeEvent } from 'react'
import {
  PromptService,
  ImageAnalysisService,
  type AIPromptMessage,
  type AIModelDownloadProgress,
  type ImageAnalysisBatchResult,
  type PromptImageInput,
  type ReadingLevel,
  getAllReadingLevels,
} from '@/lib/chrome-ai'
import { ChromeAiDiagnostics } from './ChromeAiDiagnostics'
import { ImageUploadPanel } from '@/components/input/ImageUploadPanel'
import type { UploadedImage } from '@/types/images'
import { InlineSpinner, PulsingDot, ModelDownloadProgress, DownloadStatus } from '@/components/ui'

/**
 * Test component for Chrome Prompt API (Language Model) wrapper
 * This component allows manual testing of conversational AI features
 */
export const PromptTest = () => {
  const [serviceStatus, setServiceStatus] = useState<'idle' | 'initializing' | 'ready' | 'error'>(
    'idle'
  )
  const [isProcessing, setIsProcessing] = useState(false)
  const [inputText, setInputText] = useState('')
  const [conversation, setConversation] = useState<AIPromptMessage[]>([])
  const [streamOutput, setStreamOutput] = useState('')
  const [isStreaming, setIsStreaming] = useState(false)
  const [temperature, setTemperature] = useState(1.0)
  const [topK, setTopK] = useState(3)
  const [systemPrompt, setSystemPrompt] = useState(DEFAULT_SYSTEM_PROMPT)
  const [error, setError] = useState<string | null>(null)
  const [logs, setLogs] = useState<string[]>([])
  const [downloadProgress, setDownloadProgress] = useState<AIModelDownloadProgress | null>(null)
  const [downloadStatus, setDownloadStatus] = useState<string>(DownloadStatus.CHECKING)
  const [imageInputs, setImageInputs] = useState<UploadedImage[]>([])

  const [analysisImages, setAnalysisImages] = useState<PromptImageInput[]>([])
  const [imageAnalysis, setImageAnalysis] = useState<ImageAnalysisBatchResult | null>(null)
  const [imageReadingLevel, setImageReadingLevel] = useState<ReadingLevel>('adult')
  const [imageContext, setImageContext] = useState('')
  const [focusHints, setFocusHints] = useState<string[]>(['accessibility'])
  const [isImageAnalyzing, setIsImageAnalyzing] = useState(false)
  const [imageError, setImageError] = useState<string | null>(null)

  const serviceRef = useRef<PromptService | null>(null)
  const conversationEndRef = useRef<HTMLDivElement>(null)
  const imageServiceRef = useRef<ImageAnalysisService | null>(null)
  const imageFileInputRef = useRef<HTMLInputElement | null>(null)
  const readingLevels = useMemo(() => getAllReadingLevels(), [])

  const handleImagesChange = useCallback((items: UploadedImage[]) => {
    setImageInputs(items)
  }, [])

  const addLog = useCallback((message: string) => {
    const timestamp = new Date().toLocaleTimeString()
    setLogs((prev) => [`[${timestamp}] ${message}`, ...prev].slice(0, 30))
  }, [])

  // Auto-scroll to bottom of conversation
  useEffect(() => {
    conversationEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [conversation, streamOutput])

  const handleInitialize = async () => {
    try {
      setServiceStatus('initializing')
      setError(null)
      setDownloadProgress(null)
      setDownloadStatus(DownloadStatus.CHECKING)
      addLog('Initializing PromptService...')

      const initialPrompts: AIPromptMessage[] = systemPrompt.trim()
        ? [{ role: 'system', content: systemPrompt }]
        : []

      const service = new PromptService({
        enableRetry: true,
        enableValidation: true,
        temperature,
        topK,
        initialPrompts,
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

      await service.initialize()
      serviceRef.current = service

      setDownloadStatus(DownloadStatus.READY)
      setDownloadProgress(null)
      setServiceStatus('ready')
      addLog(
        `✓ PromptService initialized (temperature: ${temperature}, topK: ${topK}${systemPrompt.trim() ? ', with system prompt' : ''})`
      )

      // Add system prompt to conversation display
      if (systemPrompt.trim()) {
        setConversation([{ role: 'system', content: systemPrompt }])
      }
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Unknown error'
      setServiceStatus('error')
      setDownloadStatus(DownloadStatus.FAILED)
      setDownloadProgress(null)
      setError(errorMsg)
      addLog(`✗ Initialization failed: ${errorMsg}`)
    }
  }

  const handleSendPrompt = async () => {
    if (!serviceRef.current || !inputText.trim()) {
      setError('Service not initialized or input is empty')
      return
    }

    const userMessage = inputText.trim()
    setInputText('')

    try {
      setIsProcessing(true)
      setError(null)

      // Add user message to conversation
      setConversation((prev) => [...prev, { role: 'user', content: userMessage }])
      addLog(`Sending prompt: "${userMessage.substring(0, 50)}${userMessage.length > 50 ? '...' : ''}"`)

      const response = await serviceRef.current.prompt(userMessage)

      // Add assistant response to conversation
      setConversation((prev) => [...prev, { role: 'assistant', content: response }])
      addLog(`✓ Received response (${response.length} characters)`)
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Unknown error'
      setError(errorMsg)
      addLog(`✗ Prompt failed: ${errorMsg}`)
    } finally {
      setIsProcessing(false)
    }
  }

  const handleStreamPrompt = async () => {
    if (!serviceRef.current || !inputText.trim()) {
      setError('Service not initialized or input is empty')
      return
    }

    const userMessage = inputText.trim()
    setInputText('')

    try {
      setIsStreaming(true)
      setIsProcessing(true)
      setError(null)
      setStreamOutput('')

      // Add user message to conversation
      setConversation((prev) => [...prev, { role: 'user', content: userMessage }])
      addLog(`Starting streaming prompt: "${userMessage.substring(0, 50)}${userMessage.length > 50 ? '...' : ''}"`)

      let chunks = 0
      let fullResponse = ''

      for await (const chunk of serviceRef.current.promptStream(userMessage)) {
        fullResponse += chunk
        setStreamOutput(fullResponse)
        chunks++
      }

      // Add complete assistant response to conversation
      setConversation((prev) => [...prev, { role: 'assistant', content: fullResponse }])
      addLog(`✓ Streaming complete (${chunks} chunks, ${fullResponse.length} characters)`)

      // Clear stream output after brief delay
      setTimeout(() => setStreamOutput(''), 500)
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Unknown error'
      setError(errorMsg)
      addLog(`✗ Streaming failed: ${errorMsg}`)
    } finally {
      setIsStreaming(false)
      setIsProcessing(false)
    }
  }

  const handleClearConversation = () => {
    setConversation([])
    if (serviceRef.current) {
      serviceRef.current.clearHistory()
    }
    addLog('Conversation cleared')
  }

  const handleDestroy = useCallback(() => {
    if (serviceRef.current) {
      serviceRef.current.destroy()
      serviceRef.current = null
      setServiceStatus('idle')
      setConversation([])
      addLog('Service destroyed')
    }
  }, [addLog])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      handleDestroy()
    }
  }, [handleDestroy])

  useEffect(() => {
    return () => {
      if (imageServiceRef.current) {
        imageServiceRef.current.destroy()
        imageServiceRef.current = null
      }
    }
  }, [])

  const ensureImageService = () => {
    if (!imageServiceRef.current) {
      imageServiceRef.current = new ImageAnalysisService({
        defaultReadingLevel: 'adult',
        promptConfig: {
          enableRetry: true,
          enableValidation: true,
        },
      })
    }
    return imageServiceRef.current
  }

  const handleImageFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files
    if (!files || files.length === 0) {
      return
    }

    const availableSlots = MAX_IMAGE_UPLOADS - analysisImages.length
    if (availableSlots <= 0) {
      setImageError(`You can analyze up to ${MAX_IMAGE_UPLOADS} images at once.`)
      event.target.value = ''
      return
    }

    const selectedFiles = Array.from(files).slice(0, availableSlots)
    const processed: PromptImageInput[] = []
    const errors: string[] = []

    for (const file of selectedFiles) {
      try {
        const dataUrl = await readFileAsDataUrl(file)
        processed.push({
          id: createAnalysisImageId(),
          data: dataUrl,
          binary: file,
          mimeType: file.type || undefined,
          filename: file.name,
        })
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Unable to read image file.'
        errors.push(`${file.name}: ${message}`)
      }
    }

    if (processed.length > 0) {
      const totalAfter = analysisImages.length + processed.length
      setAnalysisImages((prev) => [...prev, ...processed])
      setImageAnalysis(null)
      addLog(
        `Added ${processed.length} image${processed.length === 1 ? '' : 's'} for analysis (total: ${totalAfter}).`
      )
    }

    const overflowMessage =
      files.length > selectedFiles.length
        ? `Only the first ${selectedFiles.length} image${selectedFiles.length === 1 ? '' : 's'} were added (limit ${MAX_IMAGE_UPLOADS}).`
        : null
    const messages = [...errors]
    if (overflowMessage) {
      messages.push(overflowMessage)
    }
    setImageError(messages.length > 0 ? messages.join('\n') : null)

    event.target.value = ''
  }

  const handleRemoveImage = (id: string) => {
    setAnalysisImages((prev) => prev.filter((image) => image.id !== id))
    setImageAnalysis(null)
  }

  const handleToggleFocusHint = (hint: string) => {
    setFocusHints((prev) => {
      if (prev.includes(hint)) {
        return prev.filter((item) => item !== hint)
      }
      return [...prev, hint]
    })
  }

  const handleResetImageAnalysis = () => {
    setAnalysisImages([])
    setImageAnalysis(null)
    setImageError(null)
    if (imageFileInputRef.current) {
      imageFileInputRef.current.value = ''
    }
    addLog('Image analysis state reset')
  }

  const handleAnalyzeImages = async () => {
    if (analysisImages.length === 0) {
      setImageError('Add at least one image to analyze.')
      return
    }

    try {
      setIsImageAnalyzing(true)
      setImageError(null)

      addLog(
        `Analyzing ${analysisImages.length} image${analysisImages.length === 1 ? '' : 's'} · reading level ${imageReadingLevel}`
      )

      const service = ensureImageService()
      const result = await service.analyze(analysisImages, {
        readingLevel: imageReadingLevel,
        additionalContext: imageContext.trim() || undefined,
        focusHints: focusHints.length > 0 ? focusHints : undefined,
      })

      setImageAnalysis(result)
      addLog(
        `✓ Image analysis complete (${result.totalImages} image${result.totalImages === 1 ? '' : 's'} processed in ${result.processingTimeMs ?? 0} ms)`
      )
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown error'
      setImageError(message)
      addLog(`✗ Image analysis failed: ${message}`)
    } finally {
      setIsImageAnalyzing(false)
    }
  }

  // Handle Enter key to send
  const handleKeyPress = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSendPrompt()
    }
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-6">
      {/* Header */}
      <div className="rounded-lg border border-neutral-200 bg-white p-6 shadow-sm">
        <h1 className="text-2xl font-bold text-neutral-900">Prompt API Test Suite</h1>
        <p className="mt-2 text-sm text-neutral-600">
          Test the Chrome Language Model (Prompt) API with conversational AI, temperature control,
          and streaming responses
        </p>
      </div>

      {/* Diagnostics */}
      <div className="rounded-lg border border-neutral-200 bg-white p-6 shadow-sm">
        <ChromeAiDiagnostics />
      </div>

      {/* Configuration */}
      <div className="rounded-lg border border-neutral-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-neutral-900">Configuration</h2>
        <p className="mt-1 text-sm text-neutral-600">
          Set parameters before initializing the service
        </p>

        <div className="mt-4 space-y-4">
          {/* System Prompt */}
          <div>
            <label className="block text-sm font-medium text-neutral-700">
              System Prompt (optional)
            </label>
            <textarea
              value={systemPrompt}
              onChange={(e) => setSystemPrompt(e.target.value)}
              disabled={serviceStatus === 'ready'}
              className="mt-1 w-full rounded-lg border border-neutral-300 p-3 text-sm disabled:bg-neutral-100 disabled:text-neutral-500"
              rows={3}
              placeholder="Enter a system prompt to guide the AI's behavior..."
            />
          </div>

          {/* Temperature and TopK */}
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-neutral-700">
                Temperature: {temperature.toFixed(1)}
              </label>
              <p className="mb-2 text-xs text-neutral-500">
                Controls randomness (0.0 = deterministic, 2.0 = creative)
              </p>
              <input
                type="range"
                min="0"
                max="2"
                step="0.1"
                value={temperature}
                onChange={(e) => setTemperature(parseFloat(e.target.value))}
                disabled={serviceStatus === 'ready'}
                className="w-full disabled:opacity-50"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-neutral-700">Top-K: {topK}</label>
              <p className="mb-2 text-xs text-neutral-500">
                Controls diversity (1 = focused, 128 = diverse)
              </p>
              <input
                type="range"
                min="1"
                max="128"
                step="1"
                value={topK}
                onChange={(e) => setTopK(parseInt(e.target.value))}
                disabled={serviceStatus === 'ready'}
                className="w-full disabled:opacity-50"
              />
            </div>
          </div>
        </div>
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

      {/* Image Upload */}
      <div className="rounded-lg border border-neutral-200 bg-white p-6 shadow-sm">
        <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-neutral-900">Image Upload & Preview</h2>
            <p className="mt-1 text-sm text-neutral-600">
              Prepare images for multimodal prompts. Supports PNG, JPG, GIF, and WEBP with live previews.
            </p>
          </div>
          <div className="flex items-center gap-2 rounded-lg bg-neutral-100 px-3 py-1 text-xs font-medium text-neutral-600">
            <svg
              className="h-4 w-4 text-neutral-500"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M3 7a4 4 0 014-4h10a4 4 0 014 4v10a4 4 0 01-4 4H7a4 4 0 01-4-4V7z"
              />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 11l3 3 5-5" />
            </svg>
            {imageInputs.length} image{imageInputs.length === 1 ? '' : 's'} selected
          </div>
        </div>
        <div className="mt-6">
          <ImageUploadPanel images={imageInputs} onImagesChange={handleImagesChange} />
        </div>
        <p className="mt-4 text-xs text-neutral-500">
          Images stay on this device and will be included in upcoming Prompt API multimodal tests.
        </p>
      </div>

      {/* Conversation */}
      <div className="rounded-lg border border-neutral-200 bg-white p-6 shadow-sm">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-neutral-900">Conversation</h2>
          <button
            onClick={handleClearConversation}
            disabled={conversation.length === 0}
            className="text-sm text-neutral-600 hover:text-neutral-900 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Clear History
          </button>
        </div>

        {/* Messages */}
        <div className="mb-4 max-h-96 space-y-3 overflow-y-auto rounded-lg border border-neutral-200 bg-neutral-50 p-4">
          {conversation.length === 0 && !streamOutput ? (
            <p className="text-center text-sm text-neutral-500">
              No messages yet. Start a conversation below.
            </p>
          ) : (
            <>
              {conversation.map((message, i) => (
                <div
                  key={i}
                  className={`rounded-lg p-3 ${
                    message.role === 'system'
                      ? 'border border-blue-200 bg-blue-50'
                      : message.role === 'user'
                        ? 'border border-green-200 bg-green-50'
                        : 'border border-neutral-300 bg-white'
                  }`}
                >
                  <div className="mb-1 flex items-center gap-2">
                    <span
                      className={`text-xs font-semibold uppercase ${
                        message.role === 'system'
                          ? 'text-blue-700'
                          : message.role === 'user'
                            ? 'text-green-700'
                            : 'text-neutral-700'
                      }`}
                    >
                      {message.role}
                    </span>
                  </div>
                  <div className="whitespace-pre-wrap text-sm text-neutral-800">
                    {typeof message.content === 'string'
                      ? message.content
                      : '[Multimodal content]'}
                  </div>
                </div>
              ))}

              {/* Streaming output */}
              {streamOutput && (
                <div className="rounded-lg border border-purple-200 bg-purple-50 p-3">
                  <div className="mb-1 flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold uppercase text-purple-700">
                      Assistant
                    </span>
                    {isStreaming && (
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs text-purple-600">Streaming</span>
                        <PulsingDot variant="primary" />
                      </div>
                    )}
                  </div>
                  <div className="whitespace-pre-wrap text-sm text-neutral-800">
                    {streamOutput}
                    {isStreaming && (
                      <span className="ml-1 inline-block h-4 w-1 animate-pulse bg-purple-600" />
                    )}
                  </div>
                </div>
              )}
              <div ref={conversationEndRef} />
            </>
          )}
        </div>

        {/* Input */}
        <div className="space-y-2">
          <textarea
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyPress={handleKeyPress}
            disabled={serviceStatus !== 'ready' || isProcessing}
            className="w-full rounded-lg border border-neutral-300 p-3 text-sm disabled:bg-neutral-100 disabled:text-neutral-500"
            rows={3}
            placeholder="Type your message... (Press Enter to send, Shift+Enter for new line)"
          />

          <div className="flex gap-2">
            <button
              onClick={handleSendPrompt}
              disabled={serviceStatus !== 'ready' || isProcessing || !inputText.trim()}
              className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-primary-600 px-6 py-2 text-sm font-semibold text-white hover:bg-primary-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isProcessing && !isStreaming && <InlineSpinner size="sm" variant="white" />}
              {isProcessing && !isStreaming ? 'Sending...' : 'Send Prompt'}
            </button>

            <button
              onClick={handleStreamPrompt}
              disabled={serviceStatus !== 'ready' || isProcessing || !inputText.trim()}
              className="flex flex-1 items-center justify-center gap-2 rounded-lg border border-primary-600 bg-white px-6 py-2 text-sm font-semibold text-primary-600 hover:bg-primary-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isStreaming && <InlineSpinner size="sm" variant="primary" />}
              {isStreaming ? 'Streaming...' : 'Stream Prompt'}
            </button>
          </div>
        </div>
      </div>

      {/* Image Analysis */}
      <div className="rounded-lg border border-neutral-200 bg-white p-6 shadow-sm">
        <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-neutral-900">Multimodal Image Analysis</h2>
            <p className="mt-1 text-sm text-neutral-600">
              Generate alt text, extract on-screen text, and explain visual data using Chrome&apos;s
              multimodal Prompt API. Processing is limited to 10 seconds per batch.
            </p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => imageFileInputRef.current?.click()}
              className="rounded-lg border border-primary-600 bg-white px-4 py-2 text-sm font-semibold text-primary-600 hover:bg-primary-50"
            >
              Add Images
            </button>
            <button
              type="button"
              onClick={handleResetImageAnalysis}
              disabled={analysisImages.length === 0 && !imageAnalysis}
              className="rounded-lg border border-neutral-300 px-4 py-2 text-sm font-semibold text-neutral-700 hover:border-neutral-400 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Reset
            </button>
          </div>
        </div>

        <input
          ref={imageFileInputRef}
          type="file"
          className="hidden"
          accept="image/*"
          multiple
          onChange={handleImageFileChange}
        />

        <div className="mt-4 space-y-5">
          <div>
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-neutral-700">
                Selected Images ({analysisImages.length}/{MAX_IMAGE_UPLOADS})
              </h3>
              {analysisImages.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setAnalysisImages([])
                    setImageAnalysis(null)
                    setImageError(null)
                  }}
                  className="text-xs font-semibold text-neutral-500 hover:text-neutral-800"
                >
                  Clear list
                </button>
              )}
            </div>
            {analysisImages.length === 0 ? (
              <p className="mt-2 rounded-lg border border-dashed border-neutral-300 p-4 text-sm text-neutral-500">
                No images selected yet. Add screenshots, charts, or photos to analyze.
              </p>
            ) : (
              <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {analysisImages.map((image, index) => (
                  <div
                    key={image.id}
                    className="group relative overflow-hidden rounded-lg border border-neutral-200 bg-neutral-50"
                  >
                    <img
                      src={image.data}
                      alt={image.filename ?? `Image ${index + 1}`}
                      className="h-40 w-full object-cover"
                    />
                    <div className="flex items-start justify-between gap-2 p-3 text-xs text-neutral-600">
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-neutral-700">
                          {image.filename ?? `Image ${index + 1}`}
                        </p>
                        <p className="mt-1 text-[10px] uppercase tracking-wide text-neutral-500">
                          {image.mimeType || 'Unknown type'}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveImage(image.id)}
                        className="rounded-md border border-neutral-300 px-2 py-1 text-[11px] font-semibold text-neutral-600 hover:border-neutral-400"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            <div>
              <label className="block text-sm font-semibold text-neutral-700">Reading Level</label>
              <select
                value={imageReadingLevel}
                onChange={(e) => setImageReadingLevel(e.target.value as ReadingLevel)}
                className="mt-1 w-full rounded-lg border border-neutral-300 p-2 text-sm text-neutral-800"
              >
                {readingLevels.map((level) => (
                  <option key={level.level} value={level.level}>
                    {level.label}
                  </option>
                ))}
              </select>
              <p className="mt-1 text-xs text-neutral-500">
                {readingLevels.find((level) => level.level === imageReadingLevel)?.description}
              </p>
            </div>
            <div className="lg:col-span-2">
              <label className="block text-sm font-semibold text-neutral-700">
                Additional Context (optional)
              </label>
              <textarea
                value={imageContext}
                onChange={(e) => setImageContext(e.target.value)}
                rows={3}
                className="mt-1 w-full rounded-lg border border-neutral-300 p-2 text-sm text-neutral-800"
                placeholder="Provide any background information that applies to all images in this batch."
              />
            </div>
          </div>

          <div>
            <span className="block text-sm font-semibold text-neutral-700">Focus Hints</span>
            <p className="mt-1 text-xs text-neutral-500">
              Toggle what the model should prioritize. Hints are additive and help steer the
              analysis.
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {FOCUS_HINT_OPTIONS.map((option) => {
                const isActive = focusHints.includes(option.key)
                return (
                  <button
                    key={option.key}
                    type="button"
                    onClick={() => handleToggleFocusHint(option.key)}
                    className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${isActive ? 'border-primary-600 bg-primary-50 text-primary-700' : 'border-neutral-300 bg-white text-neutral-600 hover:border-neutral-400'}`}
                  >
                    {option.label}
                  </button>
                )
              })}
            </div>
          </div>

          {imageError && (
            <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
              {imageError}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleAnalyzeImages}
              disabled={isImageAnalyzing || analysisImages.length === 0}
              className="flex items-center gap-2 rounded-lg bg-primary-600 px-5 py-2 text-sm font-semibold text-white hover:bg-primary-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isImageAnalyzing && <InlineSpinner size="sm" variant="white" />}
              {isImageAnalyzing ? 'Analyzing...' : 'Analyze Images'}
            </button>
            <button
              type="button"
              onClick={handleResetImageAnalysis}
              disabled={analysisImages.length === 0 && !imageAnalysis}
              className="rounded-lg border border-neutral-300 px-4 py-2 text-sm font-semibold text-neutral-700 hover:border-neutral-400 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Reset Analyzer
            </button>
            {imageAnalysis && (
              <span className="text-xs text-neutral-500">
                Last run: {imageAnalysis.processingTimeMs ?? 0} ms · Target level:{' '}
                {imageAnalysis.readingLevel}
              </span>
            )}
          </div>

          {imageAnalysis && (
            <div className="space-y-4">
              {imageAnalysis.results.map((result) => {
                const source = analysisImages.find((input) => input.id === result.id)
                return (
                  <div
                    key={result.id}
                    className="rounded-lg border border-neutral-200 bg-white p-4 shadow-sm"
                  >
                    <div className="flex flex-col gap-4 lg:flex-row">
                      {source && (
                        <div className="lg:w-48">
                          <img
                            src={source.data}
                            alt={source.filename ?? result.id}
                            className="w-full rounded-md border border-neutral-200 object-cover"
                          />
                          <p className="mt-2 text-xs text-neutral-500">
                            {source.filename ?? result.id}
                          </p>
                        </div>
                      )}
                      <div className="flex-1 space-y-3">
                        <div>
                          <h3 className="text-sm font-semibold text-neutral-900">Alt Text</h3>
                          <p className="mt-1 text-sm text-neutral-700">{result.altText}</p>
                        </div>
                        <div>
                          <h3 className="text-sm font-semibold text-neutral-900">Summary</h3>
                          <p className="mt-1 text-sm text-neutral-700">{result.summary}</p>
                        </div>
                        <div>
                          <h3 className="text-sm font-semibold text-neutral-900">Extracted Text</h3>
                          <pre className="mt-1 max-h-32 overflow-y-auto rounded-md bg-neutral-50 p-2 text-xs text-neutral-700">
                            {result.extractedText || '—'}
                          </pre>
                        </div>
                        <div>
                          <h3 className="text-sm font-semibold text-neutral-900">Chart Explanation</h3>
                          <p className="mt-1 text-sm text-neutral-700">
                            {result.chartExplanation || 'Not applicable'}
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-500">
                          <span className="rounded-full bg-neutral-100 px-2 py-1 font-semibold text-neutral-700">
                            Reading level: {result.readingLevel}
                          </span>
                          {result.tags && result.tags.length > 0 && (
                            <div className="flex flex-wrap items-center gap-1">
                              <span className="font-semibold text-neutral-600">Tags:</span>
                              {result.tags.map((tag) => (
                                <span
                                  key={tag}
                                  className="rounded-full bg-primary-50 px-2 py-0.5 text-primary-700"
                                >
                                  {tag}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                        {result.warnings && result.warnings.length > 0 && (
                          <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
                            <strong>Notes:</strong>
                            <ul className="mt-1 list-disc space-y-1 pl-4">
                              {result.warnings.map((warning, idx) => (
                                <li key={idx}>{warning}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )
              })}

              <details className="rounded-lg border border-neutral-200 bg-neutral-50 p-4 text-sm text-neutral-700">
                <summary className="cursor-pointer select-none font-semibold text-neutral-900">
                  View raw JSON response
                </summary>
                <pre className="mt-2 max-h-64 overflow-y-auto rounded-md bg-black p-3 font-mono text-xs text-green-200">
                  {imageAnalysis.rawResponse}
                </pre>
              </details>
            </div>
          )}
        </div>
      </div>

      {/* Quick Prompts */}
      <div className="rounded-lg border border-neutral-200 bg-white p-6 shadow-sm">
        <h2 className="mb-4 text-lg font-semibold text-neutral-900">Quick Prompts</h2>
        <div className="grid gap-2 md:grid-cols-2">
          {QUICK_PROMPTS.map((prompt, i) => (
            <button
              key={i}
              onClick={() => setInputText(prompt)}
              disabled={serviceStatus !== 'ready'}
              className="rounded-lg border border-neutral-300 bg-white px-4 py-2 text-left text-sm text-neutral-700 hover:border-primary-300 hover:bg-primary-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {prompt}
            </button>
          ))}
        </div>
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

const DEFAULT_SYSTEM_PROMPT = 'You are a helpful AI assistant. Provide clear, accurate, and concise responses.'

const QUICK_PROMPTS = [
  'Explain quantum computing in simple terms',
  'Write a haiku about programming',
  'What is the difference between TypeScript and JavaScript?',
  'Suggest 3 healthy breakfast ideas',
  'Explain the concept of recursion with an example',
  'What are the benefits of regular exercise?',
]

const MAX_IMAGE_UPLOADS = 6

const FOCUS_HINT_OPTIONS = [
  { key: 'accessibility', label: 'Accessibility Alt Text' },
  { key: 'ocr', label: 'Text Extraction (OCR)' },
  { key: 'chart-insight', label: 'Charts & Diagrams' },
  { key: 'tone-match', label: 'Match Reading Level Tone' },
]

const createAnalysisImageId = () => {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID()
  }
  return `analysis-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
}

const readFileAsDataUrl = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result)
      } else {
        reject(new Error('Unsupported file result type.'))
      }
    }
    reader.onerror = () => {
      reject(reader.error ?? new Error('Failed to read file.'))
    }
    reader.readAsDataURL(file)
  })
