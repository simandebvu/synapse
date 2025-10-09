import { useState, useEffect } from 'react'
import { detectChromeAiCapabilities } from '@/lib/chrome-ai/capabilities'

/**
 * Diagnostic component to help debug Chrome AI availability issues
 */
export const ChromeAiDiagnostics = () => {
  const [diagnostics, setDiagnostics] = useState<{
    userAgent: string
    chromeVersion: string | null
    chromeChannel: string
    hasRewriterApi: boolean
    rewriterAvailability: string | null
    capabilities: ReturnType<typeof detectChromeAiCapabilities>
    error: string | null
  } | null>(null)

  useEffect(() => {
    runDiagnostics()
  }, [])

  const runDiagnostics = async () => {
    try {
      // Get Chrome version and channel
      const userAgent = navigator.userAgent
      const chromeMatch = userAgent.match(/Chrome\/(\d+)/)
      const chromeVersion = chromeMatch ? chromeMatch[1] : null

      // Detect Chrome channel (canary, dev, beta, stable)
      const isCanary = userAgent.includes('Chrome/') && userAgent.includes('(canary)')
      const isDev = userAgent.includes('Chrome/') && userAgent.includes('(dev)')
      const isBeta = userAgent.includes('Chrome/') && userAgent.includes('(beta)')
      const chromeChannel = isCanary ? 'canary' : isDev ? 'dev' : isBeta ? 'beta' : 'stable'

      // Check for Rewriter API (global Rewriter object, NOT window.ai.rewriter)
      const hasRewriterApi =
        typeof self !== 'undefined' && 'Rewriter' in self && typeof Rewriter !== 'undefined'

      // Try to get availability
      let rewriterAvailability: string | null = null
      if (hasRewriterApi) {
        try {
          rewriterAvailability = await Rewriter!.availability()
        } catch (e) {
          rewriterAvailability = `Error: ${e instanceof Error ? e.message : String(e)}`
        }
      }

      // Get capabilities
      const capabilities = detectChromeAiCapabilities()

      setDiagnostics({
        userAgent,
        chromeVersion,
        chromeChannel,
        hasRewriterApi,
        rewriterAvailability,
        capabilities,
        error: null,
      })
    } catch (error) {
      setDiagnostics({
        userAgent: navigator.userAgent,
        chromeVersion: null,
        chromeChannel: 'unknown',
        hasRewriterApi: false,
        rewriterAvailability: null,
        capabilities: detectChromeAiCapabilities(),
        error: error instanceof Error ? error.message : String(error),
      })
    }
  }

  if (!diagnostics) {
    return <div className="p-4 text-sm text-neutral-600">Running diagnostics...</div>
  }

  const chromeVersionNum = diagnostics.chromeVersion ? parseInt(diagnostics.chromeVersion) : 0
  const isChrome = chromeVersionNum > 0
  const isChromeVersionOk = chromeVersionNum >= 137
  const isCanaryOrDev = diagnostics.chromeChannel === 'canary' || diagnostics.chromeChannel === 'dev'

  // Detect the "flags enabled but not restarted" scenario
  const flagsEnabledButNotRestarted = isChrome && isChromeVersionOk && !diagnostics.hasRewriterApi

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-neutral-900">Chrome AI Diagnostics</h2>
        <button
          onClick={runDiagnostics}
          className="rounded-lg border border-neutral-300 px-3 py-1 text-xs font-semibold text-neutral-700 hover:border-neutral-400"
        >
          Refresh
        </button>
      </div>

      {/* Browser Check */}
      <div className="space-y-2">
        <h3 className="text-sm font-semibold text-neutral-800">Browser</h3>
        <div className="space-y-1 text-sm">
          <DiagnosticRow
            label="Chrome Detected"
            status={isChrome ? 'pass' : 'fail'}
            value={isChrome ? 'Yes' : 'No - Chrome required'}
          />
          {isChrome && (
            <>
              <DiagnosticRow
                label="Chrome Version"
                status={isChromeVersionOk ? 'pass' : 'fail'}
                value={`${diagnostics.chromeVersion} ${isChromeVersionOk ? '(OK)' : '(Need 137+)'}`}
              />
              <DiagnosticRow
                label="Chrome Channel"
                status={isCanaryOrDev ? 'pass' : 'warn'}
                value={diagnostics.chromeChannel.charAt(0).toUpperCase() + diagnostics.chromeChannel.slice(1)}
              />
            </>
          )}
        </div>
      </div>

      {/* API Availability */}
      <div className="space-y-2">
        <h3 className="text-sm font-semibold text-neutral-800">API Availability</h3>
        <div className="space-y-1 text-sm">
          <DiagnosticRow
            label="Rewriter API exists (self.Rewriter)"
            status={diagnostics.hasRewriterApi ? 'pass' : 'fail'}
            value={diagnostics.hasRewriterApi ? 'Yes' : 'No'}
          />
          {diagnostics.rewriterAvailability && (
            <DiagnosticRow
              label="Rewriter availability"
              status={
                diagnostics.rewriterAvailability === 'available'
                  ? 'pass'
                  : diagnostics.rewriterAvailability === 'downloadable'
                    ? 'warn'
                    : 'fail'
              }
              value={diagnostics.rewriterAvailability}
            />
          )}
        </div>
      </div>

      {/* Capabilities */}
      <div className="space-y-2">
        <h3 className="text-sm font-semibold text-neutral-800">Detected Capabilities</h3>
        <div className="space-y-1 text-sm">
          <DiagnosticRow
            label="Chrome AI Available"
            status={diagnostics.capabilities.available ? 'pass' : 'fail'}
            value={diagnostics.capabilities.available ? 'Yes' : 'No'}
          />
          <DiagnosticRow
            label="Rewriter API"
            status={diagnostics.capabilities.rewriter ? 'pass' : 'fail'}
            value={diagnostics.capabilities.rewriter ? 'Available' : 'Not available'}
          />
          <DiagnosticRow
            label="Translator API"
            status={diagnostics.capabilities.translator ? 'pass' : 'info'}
            value={diagnostics.capabilities.translator ? 'Available' : 'Not available'}
          />
          <DiagnosticRow
            label="Summarizer API"
            status={diagnostics.capabilities.summarizer ? 'pass' : 'info'}
            value={diagnostics.capabilities.summarizer ? 'Available' : 'Not available'}
          />
        </div>
      </div>

      {/* Recommendations */}
      <div className="rounded-lg border-2 border-primary-200 bg-primary-50 p-4">
        <h3 className="text-sm font-semibold text-primary-900">Recommendations</h3>
        <div className="mt-2 space-y-2 text-sm text-primary-800">
          {flagsEnabledButNotRestarted && (
            <Recommendation
              icon="🔴"
              text="CRITICAL: Chrome needs a FULL restart for flags to take effect"
              steps={[
                '1. Close ALL Chrome windows and tabs',
                '2. IMPORTANT: Chrome keeps running in background!',
                '   Windows: Open Task Manager → End ALL "Google Chrome" processes',
                '   macOS: Press Cmd+Q (not just close windows) → Check Activity Monitor',
                '   Linux: Run "killall chrome" or "pkill chrome"',
                '3. Wait 10 seconds',
                '4. Open Chrome Canary again',
                '5. Come back to this page and click "Refresh" button above',
                '',
                'Alternative: Restart your entire computer',
              ]}
            />
          )}
          {!isChrome && (
            <Recommendation
              icon="⚠️"
              text="Use Google Chrome browser (Canary or Dev channel recommended)"
              link="https://www.google.com/chrome/canary/"
              linkText="Download Chrome Canary"
            />
          )}
          {isChrome && !isChromeVersionOk && (
            <Recommendation
              icon="⚠️"
              text={`Chrome ${diagnostics.chromeVersion} detected. Upgrade to Chrome 137+ (Canary/Dev channel)`}
              link="https://www.google.com/chrome/canary/"
              linkText="Download Chrome Canary"
            />
          )}
          {isChrome && !isCanaryOrDev && diagnostics.chromeChannel === 'stable' && (
            <Recommendation
              icon="⚠️"
              text="You are using regular Chrome (stable). Chrome AI requires Canary or Dev channel."
              link="https://www.google.com/chrome/canary/"
              linkText="Download Chrome Canary"
              steps={[
                'Chrome Canary runs alongside regular Chrome',
                'You can have both installed at the same time',
                'Chrome Canary has a yellow icon (vs regular blue/red)',
                'After installing, enable flags in Canary, not regular Chrome',
              ]}
            />
          )}
          {!flagsEnabledButNotRestarted && !diagnostics.hasRewriterApi && isChromeVersionOk && (
            <Recommendation
              icon="🔧"
              text="Enable Chrome AI flags in chrome://flags (if not already done)"
              steps={[
                'Navigate to chrome://flags',
                'Search for: optimization-guide-on-device-model',
                'Set to: Enabled BypassPerfRequirement',
                'Search for: prompt-api-for-gemini-nano',
                'Set to: Enabled',
                'Search for: rewriter-api',
                'Set to: Enabled',
                'Click "Relaunch" button',
                'FULLY RESTART Chrome (close all windows + kill processes)',
              ]}
            />
          )}
          {diagnostics.rewriterAvailability === 'downloadable' && (
            <Recommendation
              icon="⏳"
              text="AI model is downloading. This may take a few minutes (model is ~2GB)"
              steps={[
                'Navigate to chrome://components',
                'Find "Optimization Guide On Device Model"',
                'Click "Check for update"',
                'Wait for download to complete',
                'Refresh this page',
              ]}
            />
          )}
          {diagnostics.hasRewriterApi && diagnostics.rewriterAvailability === 'available' && (
            <Recommendation icon="✅" text="Everything looks good! The Rewriter API is ready to use." />
          )}
        </div>
      </div>

      {/* Debug Info */}
      <details className="rounded-lg border border-neutral-200 bg-neutral-50">
        <summary className="cursor-pointer p-3 text-sm font-semibold text-neutral-700">
          Debug Info
        </summary>
        <div className="border-t border-neutral-200 p-3">
          <pre className="overflow-auto text-xs text-neutral-600">
            {JSON.stringify(diagnostics, null, 2)}
          </pre>
        </div>
      </details>
    </div>
  )
}

const DiagnosticRow = ({
  label,
  status,
  value,
}: {
  label: string
  status: 'pass' | 'fail' | 'warn' | 'info'
  value: string
}) => {
  const statusColors = {
    pass: 'bg-green-500',
    fail: 'bg-red-500',
    warn: 'bg-yellow-500',
    info: 'bg-neutral-400',
  }

  return (
    <div className="flex items-center justify-between rounded-lg border border-neutral-200 bg-white px-3 py-2">
      <span className="text-neutral-700">{label}</span>
      <div className="flex items-center gap-2">
        <span className="text-neutral-900">{value}</span>
        <span className={`h-2.5 w-2.5 rounded-full ${statusColors[status]}`} />
      </div>
    </div>
  )
}

const Recommendation = ({
  icon,
  text,
  link,
  linkText,
  steps,
}: {
  icon: string
  text: string
  link?: string
  linkText?: string
  steps?: string[]
}) => {
  return (
    <div className="rounded-lg border border-primary-300 bg-white p-3">
      <div className="flex items-start gap-2">
        <span className="text-lg">{icon}</span>
        <div className="flex-1">
          <p className="font-medium">{text}</p>
          {link && (
            <a
              href={link}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-1 inline-block text-xs font-semibold text-primary-700 underline hover:text-primary-800"
            >
              {linkText || 'Learn more'}
            </a>
          )}
          {steps && (
            <ol className="mt-2 space-y-1 text-xs">
              {steps.map((step, i) => (
                <li key={i} className="flex gap-2">
                  <span className="font-semibold">{i + 1}.</span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          )}
        </div>
      </div>
    </div>
  )
}
