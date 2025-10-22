import { useState, useEffect } from 'react'
import { useWritingEnhancement } from '@/hooks/useWritingEnhancement'
import { detectChromeAiCapabilities } from '@/lib/chrome-ai/capabilities'
import type { WritingEnhancementResult } from '@/lib/chrome-ai/services/WritingEnhancementService'

type EnhancementType = 'grammar' | 'tone' | 'keypoints' | 'expand' | 'suggestions'

interface FeatureAvailability {
  grammar: boolean
  tone: boolean
  keypoints: boolean
  expand: boolean
  suggestions: boolean
}

export const WritingEnhancementPanel = () => {
  const [inputText, setInputText] = useState('')
  const [selectedEnhancements, setSelectedEnhancements] = useState<Set<EnhancementType>>(
    new Set(['keypoints', 'suggestions'])
  )
  const [selectedTone, setSelectedTone] = useState<'professional' | 'casual' | 'academic' | 'simple'>('professional')
  const [result, setResult] = useState<WritingEnhancementResult | null>(null)
  const [featureAvailability, setFeatureAvailability] = useState<FeatureAvailability>({
    grammar: false,
    tone: false,
    keypoints: true,
    expand: false,
    suggestions: true,
  })

  const {
    isReady,
    isInitializing,
    isProcessing,
    error,
    enhanceText,
    clearError,
  } = useWritingEnhancement(true)

  // Detect feature availability on mount
  useEffect(() => {
    const capabilities = detectChromeAiCapabilities()
    setFeatureAvailability({
      grammar: capabilities.proofreader,
      tone: capabilities.writer || capabilities.rewriter,
      keypoints: capabilities.prompt,
      expand: capabilities.writer,
      suggestions: capabilities.prompt,
    })
  }, [])

  const handleEnhance = async () => {
    if (!inputText.trim()) return

    // Clear previous results
    setResult(null)

    try {
      console.log('Starting enhancement with options:', {
        correctGrammar: selectedEnhancements.has('grammar') && featureAvailability.grammar,
        extractKeyPoints: selectedEnhancements.has('keypoints') && featureAvailability.keypoints,
        getSuggestions: selectedEnhancements.has('suggestions') && featureAvailability.suggestions,
        adjustTone: selectedEnhancements.has('tone') && featureAvailability.tone ? selectedTone : undefined,
        expand: selectedEnhancements.has('expand') && featureAvailability.expand,
      })

      const enhancementResult = await enhanceText(inputText, {
        correctGrammar: selectedEnhancements.has('grammar') && featureAvailability.grammar,
        extractKeyPoints: selectedEnhancements.has('keypoints') && featureAvailability.keypoints,
        getSuggestions: selectedEnhancements.has('suggestions') && featureAvailability.suggestions,
        adjustTone: selectedEnhancements.has('tone') && featureAvailability.tone ? selectedTone : undefined,
        expand: selectedEnhancements.has('expand') && featureAvailability.expand,
      })

      console.log('Enhancement completed:', enhancementResult)
      setResult(enhancementResult)
    } catch (err) {
      console.error('Enhancement failed:', err)
      // Error is already handled by the hook
    }
  }

  const getFeatureRequirement = (feature: EnhancementType): string => {
    switch (feature) {
      case 'grammar':
        return 'Requires Proofreader API (Chrome 137+ with chrome://flags/#writer-api)'
      case 'tone':
      case 'expand':
        return 'Requires Writer API (Chrome 137+ with chrome://flags/#writer-api)'
      case 'keypoints':
      case 'suggestions':
        return 'Requires Prompt API (Chrome 137+ with chrome://flags/#prompt-api-for-gemini-nano)'
      default:
        return ''
    }
  }

  const toggleEnhancement = (type: EnhancementType) => {
    setSelectedEnhancements((prev) => {
      const next = new Set(prev)
      if (next.has(type)) {
        next.delete(type)
      } else {
        next.add(type)
      }
      return next
    })
  }

  if (!isReady && !isInitializing) {
    return (
      <div className="rounded-xl border border-neutral-200 bg-white p-8 text-center">
        <p className="text-neutral-600">Writing enhancement is not available in this browser.</p>
        <p className="mt-2 text-sm text-neutral-500">
          Chrome AI APIs are required. Please use Chrome Canary with the appropriate flags enabled.
        </p>
      </div>
    )
  }

  if (isInitializing) {
    return (
      <div className="rounded-xl border border-neutral-200 bg-white p-8 text-center">
        <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-neutral-200 border-t-primary-600"></div>
        <p className="mt-4 text-neutral-600">Initializing writing enhancement...</p>
      </div>
    )
  }

  const availableCount = Object.values(featureAvailability).filter(Boolean).length
  const totalCount = Object.keys(featureAvailability).length
  const hasAnyUnavailable = availableCount < totalCount

  return (
    <div className="grid gap-6">
      {/* Feature Availability Banner */}
      {hasAnyUnavailable && (
        <div className="rounded-xl border border-blue-200 bg-blue-50 p-4">
          <div className="flex items-start gap-3">
            <svg className="h-5 w-5 text-blue-600 flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
            </svg>
            <div className="flex-1">
              <p className="font-medium text-blue-900">
                {availableCount} of {totalCount} features available
              </p>
              <p className="mt-1 text-sm text-blue-700">
                Some features require additional Chrome AI APIs. You can still use available features.
                {!featureAvailability.grammar && !featureAvailability.expand && (
                  <> Enable Writer and Proofreader APIs in Chrome 137+ to unlock all features.</>
                )}
              </p>
              <a
                href="https://github.com/simandebvu/synapse/blob/main/docs/SETUP.md"
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 inline-flex items-center gap-1 text-sm font-medium text-blue-800 hover:text-blue-900 underline"
              >
                View setup guide
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Input Section */}
      <div className="rounded-xl border border-neutral-200 bg-white p-6">
        <label htmlFor="writing-input" className="block text-sm font-semibold text-neutral-700">
          Enter text to enhance
        </label>
        <textarea
          id="writing-input"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          disabled={isProcessing}
          placeholder="Paste or type your text here..."
          className="mt-2 w-full rounded-lg border border-neutral-300 p-4 font-mono text-sm focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-100 disabled:cursor-not-allowed disabled:opacity-60 disabled:bg-neutral-50"
          rows={8}
        />
      </div>

      {/* Enhancement Options */}
      <div className="rounded-xl border border-neutral-200 bg-white p-6">
        <h3 className="text-sm font-semibold text-neutral-700">Enhancement Options</h3>
        <div className="mt-4 grid gap-3">
          <label className={`flex items-center gap-3 ${featureAvailability.grammar && !isProcessing ? 'cursor-pointer' : 'cursor-not-allowed opacity-60'}`}>
            <input
              type="checkbox"
              checked={selectedEnhancements.has('grammar')}
              onChange={() => toggleEnhancement('grammar')}
              disabled={!featureAvailability.grammar || isProcessing}
              className="h-4 w-4 rounded border-neutral-300 text-primary-600 focus:ring-primary-500 disabled:cursor-not-allowed disabled:opacity-50"
            />
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <span className="font-medium text-neutral-900">Grammar & Spelling</span>
                {!featureAvailability.grammar && (
                  <span className="text-xs px-2 py-0.5 rounded-full bg-orange-100 text-orange-700 font-medium">
                    Unavailable
                  </span>
                )}
              </div>
              <p className="text-sm text-neutral-600">
                {featureAvailability.grammar
                  ? 'Correct errors and improve accuracy'
                  : getFeatureRequirement('grammar')}
              </p>
            </div>
          </label>

          <label className={`flex items-center gap-3 ${featureAvailability.tone && !isProcessing ? 'cursor-pointer' : 'cursor-not-allowed opacity-60'}`}>
            <input
              type="checkbox"
              checked={selectedEnhancements.has('tone')}
              onChange={() => toggleEnhancement('tone')}
              disabled={!featureAvailability.tone || isProcessing}
              className="h-4 w-4 rounded border-neutral-300 text-primary-600 focus:ring-primary-500 disabled:cursor-not-allowed disabled:opacity-50"
            />
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <span className="font-medium text-neutral-900">Adjust Tone</span>
                {!featureAvailability.tone && (
                  <span className="text-xs px-2 py-0.5 rounded-full bg-orange-100 text-orange-700 font-medium">
                    Unavailable
                  </span>
                )}
              </div>
              <p className="text-sm text-neutral-600">
                {featureAvailability.tone
                  ? 'Change writing style'
                  : getFeatureRequirement('tone')}
              </p>
            </div>
          </label>

          {selectedEnhancements.has('tone') && (
            <div className="ml-7 flex gap-2">
              {(['professional', 'casual', 'academic', 'simple'] as const).map((tone) => (
                <button
                  key={tone}
                  type="button"
                  onClick={() => setSelectedTone(tone)}
                  className={`rounded-lg px-3 py-1 text-sm font-medium transition ${
                    selectedTone === tone
                      ? 'bg-primary-600 text-white'
                      : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
                  }`}
                >
                  {tone.charAt(0).toUpperCase() + tone.slice(1)}
                </button>
              ))}
            </div>
          )}

          <label className={`flex items-center gap-3 ${featureAvailability.keypoints && !isProcessing ? 'cursor-pointer' : 'cursor-not-allowed opacity-60'}`}>
            <input
              type="checkbox"
              checked={selectedEnhancements.has('keypoints')}
              onChange={() => toggleEnhancement('keypoints')}
              disabled={!featureAvailability.keypoints || isProcessing}
              className="h-4 w-4 rounded border-neutral-300 text-primary-600 focus:ring-primary-500 disabled:cursor-not-allowed disabled:opacity-50"
            />
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <span className="font-medium text-neutral-900">Extract Key Points</span>
                {!featureAvailability.keypoints && (
                  <span className="text-xs px-2 py-0.5 rounded-full bg-orange-100 text-orange-700 font-medium">
                    Unavailable
                  </span>
                )}
              </div>
              <p className="text-sm text-neutral-600">
                {featureAvailability.keypoints
                  ? 'Identify main ideas for summaries'
                  : getFeatureRequirement('keypoints')}
              </p>
            </div>
          </label>

          <label className={`flex items-center gap-3 ${featureAvailability.expand && !isProcessing ? 'cursor-pointer' : 'cursor-not-allowed opacity-60'}`}>
            <input
              type="checkbox"
              checked={selectedEnhancements.has('expand')}
              onChange={() => toggleEnhancement('expand')}
              disabled={!featureAvailability.expand || isProcessing}
              className="h-4 w-4 rounded border-neutral-300 text-primary-600 focus:ring-primary-500 disabled:cursor-not-allowed disabled:opacity-50"
            />
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <span className="font-medium text-neutral-900">Expand Text</span>
                {!featureAvailability.expand && (
                  <span className="text-xs px-2 py-0.5 rounded-full bg-orange-100 text-orange-700 font-medium">
                    Unavailable
                  </span>
                )}
              </div>
              <p className="text-sm text-neutral-600">
                {featureAvailability.expand
                  ? 'Add more detail and elaboration'
                  : getFeatureRequirement('expand')}
              </p>
            </div>
          </label>

          <label className={`flex items-center gap-3 ${featureAvailability.suggestions && !isProcessing ? 'cursor-pointer' : 'cursor-not-allowed opacity-60'}`}>
            <input
              type="checkbox"
              checked={selectedEnhancements.has('suggestions')}
              onChange={() => toggleEnhancement('suggestions')}
              disabled={!featureAvailability.suggestions || isProcessing}
              className="h-4 w-4 rounded border-neutral-300 text-primary-600 focus:ring-primary-500 disabled:cursor-not-allowed disabled:opacity-50"
            />
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <span className="font-medium text-neutral-900">Writing Suggestions</span>
                {!featureAvailability.suggestions && (
                  <span className="text-xs px-2 py-0.5 rounded-full bg-orange-100 text-orange-700 font-medium">
                    Unavailable
                  </span>
                )}
              </div>
              <p className="text-sm text-neutral-600">
                {featureAvailability.suggestions
                  ? 'Get actionable improvement tips'
                  : getFeatureRequirement('suggestions')}
              </p>
            </div>
          </label>
        </div>

        <button
          type="button"
          onClick={handleEnhance}
          disabled={!inputText.trim() || isProcessing || selectedEnhancements.size === 0}
          className="mt-6 w-full rounded-lg bg-primary-600 px-6 py-3 font-semibold text-white transition hover:bg-primary-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isProcessing ? 'Enhancing...' : 'Enhance Text'}
        </button>
      </div>

      {/* Error Display */}
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4">
          <div className="flex items-start gap-3">
            <svg className="h-5 w-5 text-red-600 flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
            </svg>
            <div className="flex-1">
              <p className="font-medium text-red-900">Enhancement failed</p>
              <p className="mt-1 text-sm text-red-700 whitespace-pre-wrap">{error.message}</p>
              {error.message.includes('chrome://flags') && (
                <div className="mt-3 space-y-2">
                  <a
                    href="chrome://flags"
                    className="inline-flex items-center gap-1 text-sm font-medium text-red-800 hover:text-red-900 underline"
                  >
                    Open Chrome Flags
                    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                    </svg>
                  </a>
                  <p className="text-xs text-red-600">
                    Need help? See the{' '}
                    <a
                      href="https://github.com/simandebvu/synapse/blob/main/docs/SETUP.md"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline font-medium"
                    >
                      setup guide
                    </a>
                    {' '}for step-by-step instructions.
                  </p>
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={clearError}
              className="text-red-600 hover:text-red-800"
            >
              <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
              </svg>
            </button>
          </div>
        </div>
      )}

      {/* Results Display */}
      {result && (
        <div className="grid gap-4">
          {result.corrected && result.corrections && (
            <div className="rounded-xl border border-neutral-200 bg-white p-6">
              <h3 className="font-semibold text-neutral-900">Grammar & Spelling</h3>
              <div className="mt-4 rounded-lg bg-neutral-50 p-4">
                <p className="text-sm text-neutral-800 whitespace-pre-wrap">{result.corrected}</p>
              </div>
              <div className="mt-4 flex gap-4 text-sm">
                <span className="text-neutral-600">
                  {result.corrections.stats.totalCorrections} corrections
                </span>
                <span className="text-neutral-600">
                  {result.corrections.stats.grammarErrors} grammar
                </span>
                <span className="text-neutral-600">
                  {result.corrections.stats.spellingErrors} spelling
                </span>
              </div>
            </div>
          )}

          {result.toneAdjusted && (
            <div className="rounded-xl border border-neutral-200 bg-white p-6">
              <h3 className="font-semibold text-neutral-900">Tone Adjusted ({selectedTone})</h3>
              <div className="mt-4 rounded-lg bg-neutral-50 p-4">
                <p className="text-sm text-neutral-800 whitespace-pre-wrap">{result.toneAdjusted}</p>
              </div>
            </div>
          )}

          {result.keyPoints && result.keyPoints.length > 0 && (
            <div className="rounded-xl border border-neutral-200 bg-white p-6">
              <h3 className="font-semibold text-neutral-900">Key Points</h3>
              <ul className="mt-4 space-y-2">
                {result.keyPoints.map((point, idx) => (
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

          {result.expanded && (
            <div className="rounded-xl border border-neutral-200 bg-white p-6">
              <h3 className="font-semibold text-neutral-900">Expanded Text</h3>
              <div className="mt-4 rounded-lg bg-neutral-50 p-4">
                <p className="text-sm text-neutral-800 whitespace-pre-wrap">{result.expanded}</p>
              </div>
            </div>
          )}

          {result.suggestions && result.suggestions.length > 0 && (
            <div className="rounded-xl border border-neutral-200 bg-white p-6">
              <h3 className="font-semibold text-neutral-900">Writing Suggestions</h3>
              <div className="mt-4 space-y-3">
                {result.suggestions.map((suggestion, idx) => (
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
        </div>
      )}
    </div>
  )
}
