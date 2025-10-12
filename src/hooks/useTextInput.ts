import { useState, useCallback, useEffect } from 'react'
import {
  validateText,
  getTextStats,
  getWarningMessage,
  sanitizeText,
  type TextStats,
  type ValidationResult,
} from '@/lib/utils/textValidation'
import type { ProcessingStatus } from '@/components/input/StatusIndicator'

export interface UseTextInputOptions {
  initialText?: string
  onTextChange?: (text: string) => void
  validateOnChange?: boolean
}

export interface UseTextInputReturn {
  // Text state
  text: string
  setText: (text: string) => void
  clearText: () => void

  // Statistics
  stats: TextStats

  // Validation
  validation: ValidationResult | null
  warningMessage: string | null
  isValid: boolean

  // Processing status
  status: ProcessingStatus
  setStatus: (status: ProcessingStatus) => void
  processingStartTime: number | null
  elapsedTime: number | null

  // Actions
  handlePaste: (event: ClipboardEvent) => void
  handleExampleLoad: (exampleText: string) => void
  startProcessing: () => boolean
  resetProcessing: () => void
}

export const useTextInput = ({
  initialText = '',
  onTextChange,
  validateOnChange = true,
}: UseTextInputOptions = {}): UseTextInputReturn => {
  const [text, setText] = useState(initialText)
  const [validation, setValidation] = useState<ValidationResult | null>(null)
  const [status, setStatus] = useState<ProcessingStatus>('idle')
  const [processingStartTime, setProcessingStartTime] = useState<number | null>(null)
  const [elapsedTime, setElapsedTime] = useState<number | null>(null)

  // Calculate stats
  const stats = getTextStats(text)

  // Get warning message
  const warningMessage = getWarningMessage(stats)

  // Update validation when text changes
  useEffect(() => {
    if (validateOnChange && text.length > 0) {
      const result = validateText(text)
      setValidation(result)
    } else if (text.length === 0) {
      setValidation(null)
    }
  }, [text, validateOnChange])

  // Notify parent of text changes
  useEffect(() => {
    onTextChange?.(text)
  }, [text, onTextChange])

  // Update elapsed time during processing
  useEffect(() => {
    if (processingStartTime && (status === 'validating' || status === 'initializing' || status === 'processing')) {
      const interval = setInterval(() => {
        setElapsedTime(Date.now() - processingStartTime)
      }, 100)

      return () => clearInterval(interval)
    }
  }, [processingStartTime, status])

  // Handle text change
  const handleSetText = useCallback((newText: string) => {
    setText(newText)
  }, [])

  // Clear text
  const clearText = useCallback(() => {
    setText('')
    setValidation(null)
    setStatus('idle')
    setProcessingStartTime(null)
    setElapsedTime(null)
  }, [])

  // Handle paste event with sanitization
  const handlePaste = useCallback((event: ClipboardEvent) => {
    event.preventDefault()
    const pastedText = event.clipboardData?.getData('text/plain') || ''
    const sanitized = sanitizeText(pastedText)
    setText(sanitized)
  }, [])

  // Handle example content load
  const handleExampleLoad = useCallback((exampleText: string) => {
    const sanitized = sanitizeText(exampleText)
    setText(sanitized)
    setStatus('idle')
    setProcessingStartTime(null)
    setElapsedTime(null)
  }, [])

  // Start processing (validates first)
  const startProcessing = useCallback((): boolean => {
    // Validate text
    const validationResult = validateText(text)
    setValidation(validationResult)

    if (!validationResult.isValid) {
      setStatus('error')
      return false
    }

    // Start timing
    setProcessingStartTime(Date.now())
    setElapsedTime(0)
    setStatus('validating')

    return true
  }, [text])

  // Reset processing state
  const resetProcessing = useCallback(() => {
    setStatus('idle')
    setProcessingStartTime(null)
    setElapsedTime(null)
  }, [])

  return {
    // Text state
    text,
    setText: handleSetText,
    clearText,

    // Statistics
    stats,

    // Validation
    validation,
    warningMessage,
    isValid: validation ? validation.isValid : text.length === 0,

    // Processing status
    status,
    setStatus,
    processingStartTime,
    elapsedTime,

    // Actions
    handlePaste,
    handleExampleLoad,
    startProcessing,
    resetProcessing,
  }
}
