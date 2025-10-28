
import { useState, useRef } from 'react'
import {
  exportAllData,
  clearAllData,
  getStorageStats,
  formatBytes,
  importData,
  type ImportResult,
} from '@/lib/storage/data-export'
import { preferencesStorage, loadPreferences, persistPreferences, PreferenceKey } from '@/lib/storage/preferences'
import { setupPdfFonts } from '@/lib/utils/fileProcessor'

export const DataManagementPage = () => {
  const [stats, setStats] = useState(getStorageStats())
  const [showConfirmClear, setShowConfirmClear] = useState(false)
  const [useExternalPdfFonts, setUseExternalPdfFonts] = useState(
    () => loadPreferences().useExternalPdfFonts
  )
  const [error, setError] = useState<string | null>(null)
  const [importResult, setImportResult] = useState<ImportResult | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)
  const [showExportPreview, setShowExportPreview] = useState(false)
  const [exportPreviewData, setExportPreviewData] = useState<string | null>(null)
  const [isImporting, setIsImporting] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleExport = () => {
    const data = exportAllData()
    if (!data) {
      setError('Failed to export data. Please try again or clear some storage space.')
      return
    }

    setError(null)
    setExportPreviewData(data)
    setShowExportPreview(true)
  }

  const handleDownloadExport = () => {
    if (!exportPreviewData) return

    try {
      const blob = new Blob([exportPreviewData], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `synapse-data-${new Date().toISOString().split('T')[0]}.json`
      a.click()
      URL.revokeObjectURL(url)
      setShowExportPreview(false)
      setSuccessMessage('Export downloaded successfully!')
      setTimeout(() => setSuccessMessage(null), 3000)
    } catch (_err) {
      setError('Failed to download export file. Please try again.')
      setShowExportPreview(false)
    }
  }

  const handleCancelExport = () => {
    setShowExportPreview(false)
    setExportPreviewData(null)
  }

  const handleClearAll = () => {
    const success = clearAllData()
    if (!success) {
      setError('Failed to clear data. Please try again.')
      setShowConfirmClear(false)
      return
    }

    setStats(getStorageStats())
    setShowConfirmClear(false)
    setError(null)
    // Reload the page to reflect the changes
    window.location.reload()
  }

  const handleClearPreferences = () => {
    const success = preferencesStorage.clear()
    if (!success) {
      setError('Failed to clear preferences. Please try again.')
      return
    }

    setStats(getStorageStats())
    setError(null)
    // Reload the page to reflect the changes
    window.location.reload()
  }

  const handleTogglePdfFonts = (enabled: boolean) => {
    const success = persistPreferences({
      [PreferenceKey.UseExternalPdfFonts]: enabled,
    })

    if (!success) {
      setError('Failed to save PDF font preference. Storage may be full.')
      return
    }

    setUseExternalPdfFonts(enabled)
    setError(null)

    // Dynamically reconfigure PDF.js fonts without page reload
    setupPdfFonts()

    // Show success message
    setSuccessMessage(
      enabled
        ? 'PDF fonts enabled. External fonts will be used for better rendering quality.'
        : 'PDF fonts disabled. Using fallback fonts for privacy.'
    )

    // Clear success message after 3 seconds
    setTimeout(() => setSuccessMessage(null), 3000)
  }

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    // Clear previous results and set loading state
    setImportResult(null)
    setError(null)
    setSuccessMessage(null)
    setIsImporting(true)

    // Show processing message
    setSuccessMessage(`Processing ${file.name}...`)

    // Read file
    const reader = new FileReader()
    reader.onload = (e) => {
      const content = e.target?.result as string

      // Add slight delay to show processing state for small files
      setTimeout(() => {
        const result = importData(content)
        setIsImporting(false)

        if (result.success) {
          setSuccessMessage(result.message)
          setStats(getStorageStats())
          // Reload page after successful import to reflect changes
          setTimeout(() => {
            window.location.reload()
          }, 2000)
        } else {
          setImportResult(result)
          if (!result.errors || result.errors.length === 0) {
            setError(result.message)
          }
          setSuccessMessage(null)
        }
      }, 300)
    }

    reader.onerror = () => {
      setIsImporting(false)
      setSuccessMessage(null)
      setError('Failed to read file. Please try again.')
    }

    reader.readAsText(file)

    // Reset file input
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const handleImportClick = () => {
    fileInputRef.current?.click()
  }

  return (
    <div className="grid gap-10">
      {/* Header */}
      <section className="grid gap-4">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-primary-100 p-2">
            <svg
              className="h-6 w-6 text-primary-600"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
              />
            </svg>
          </div>
          <div>
            <h1 className="font-display text-3xl font-semibold text-neutral-900">
              Data & Privacy
            </h1>
            <p className="mt-1 text-sm text-neutral-600">
              Manage your locally stored data and export your preferences
            </p>
          </div>
        </div>
      </section>

      {/* Error Message */}
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4">
          <div className="flex items-start gap-3">
            <svg
              className="mt-0.5 h-5 w-5 flex-shrink-0 text-red-600"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
            <div className="flex-1">
              <p className="text-sm font-semibold text-red-900">Error</p>
              <p className="mt-1 text-sm text-red-700">{error}</p>
            </div>
            <button
              onClick={() => setError(null)}
              className="text-red-700 hover:text-red-900"
              aria-label="Dismiss error"
            >
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>
          </div>
        </div>
      )}

      {/* Success Message */}
      {successMessage && (
        <div className={`rounded-xl border p-4 ${
          isImporting
            ? 'border-blue-200 bg-blue-50'
            : 'border-green-200 bg-green-50'
        }`}>
          <div className="flex items-start gap-3">
            {isImporting ? (
              <svg
                className="mt-0.5 h-5 w-5 flex-shrink-0 text-blue-600 animate-spin"
                fill="none"
                viewBox="0 0 24 24"
              >
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                />
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                />
              </svg>
            ) : (
              <svg
                className="mt-0.5 h-5 w-5 flex-shrink-0 text-green-600"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
            )}
            <div className="flex-1">
              <p className={`text-sm font-semibold ${
                isImporting ? 'text-blue-900' : 'text-green-900'
              }`}>
                {isImporting ? 'Processing' : 'Success'}
              </p>
              <p className={`mt-1 text-sm ${
                isImporting ? 'text-blue-700' : 'text-green-700'
              }`}>
                {successMessage}
              </p>
              {!isImporting && successMessage.includes('imported') && (
                <p className="mt-1 text-xs text-green-600">
                  Reloading page to apply changes...
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Import Result with Errors */}
      {importResult && !importResult.success && importResult.errors && importResult.errors.length > 0 && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
          <div className="flex items-start gap-3">
            <svg
              className="mt-0.5 h-5 w-5 flex-shrink-0 text-amber-600"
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
            <div className="flex-1">
              <p className="text-sm font-semibold text-amber-900">Partial Import</p>
              <p className="mt-1 text-sm text-amber-700">{importResult.message}</p>
              {importResult.errors.length > 0 && (
                <details className="mt-2">
                  <summary className="cursor-pointer text-xs font-medium text-amber-800 hover:text-amber-900">
                    View errors ({importResult.errors.length})
                  </summary>
                  <ul className="mt-2 space-y-1 text-xs text-amber-700">
                    {importResult.errors.map((err, idx) => (
                      <li key={idx} className="font-mono">
                        {err}
                      </li>
                    ))}
                  </ul>
                </details>
              )}
            </div>
            <button
              onClick={() => setImportResult(null)}
              className="text-amber-700 hover:text-amber-900"
              aria-label="Dismiss"
            >
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>
          </div>
        </div>
      )}

      {/* Storage Statistics */}
      <section className="rounded-3xl border border-neutral-200 bg-white p-8 shadow-soft">
        <h2 className="mb-6 font-display text-2xl font-semibold text-neutral-900">
          Storage Overview
        </h2>

        <div className="grid gap-4 md:grid-cols-3">
          <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-4">
            <div className="text-sm text-neutral-600">Total Storage Used</div>
            <div className="mt-2 text-2xl font-semibold text-neutral-900">
              {formatBytes(stats.totalSize)}
            </div>
          </div>

          <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-4">
            <div className="text-sm text-neutral-600">Stored Items</div>
            <div className="mt-2 text-2xl font-semibold text-neutral-900">
              {stats.itemCount}
            </div>
          </div>

          <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-4">
            <div className="text-sm text-neutral-600">Data Categories</div>
            <div className="mt-2 text-2xl font-semibold text-neutral-900">
              {stats.namespaces.length}
            </div>
          </div>
        </div>

        {/* What's Stored */}
        <div className="mt-6 rounded-xl border border-neutral-200 bg-neutral-50 p-6">
          <h3 className="mb-3 font-semibold text-neutral-900">
            What data is stored?
          </h3>
          <ul className="grid gap-2 text-sm text-neutral-700">
            <li className="flex items-start gap-2">
              <span className="mt-1 h-1.5 w-1.5 rounded-full bg-primary-500" />
              <span>
                <strong>Preferences:</strong> Your format selections, language
                choices, reading level, and theme settings
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="mt-1 h-1.5 w-1.5 rounded-full bg-primary-500" />
              <span>
                <strong>Favorites:</strong> Your favorite language pairs for
                translation
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="mt-1 h-1.5 w-1.5 rounded-full bg-primary-500" />
              <span>
                <strong>Privacy Settings:</strong> Record of your privacy notice
                acknowledgment
              </span>
            </li>
          </ul>

          <div className="mt-4 rounded-lg border border-blue-200 bg-blue-50 p-4">
            <div className="flex gap-3">
              <svg
                className="mt-0.5 h-5 w-5 flex-shrink-0 text-blue-600"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
              <div className="text-sm text-blue-900">
                <strong>100% Local Storage:</strong> All data is stored only in
                your browser's localStorage. Nothing is sent to external
                servers. Your data never leaves your device except when you
                explicitly use the URL extraction feature.
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Actions */}
      <section className="rounded-3xl border border-neutral-200 bg-white p-8 shadow-soft">
        <h2 className="mb-6 font-display text-2xl font-semibold text-neutral-900">
          Data Management
        </h2>

        <div className="grid gap-4">
          {/* Export Data */}
          <div className="rounded-xl border border-neutral-200 p-6">
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1">
                <h3 className="font-semibold text-neutral-900">
                  Export Your Data
                </h3>
                <p className="mt-1 text-sm text-neutral-600">
                  Download all your preferences and settings as a JSON file
                </p>
              </div>
              <button
                onClick={handleExport}
                className="flex items-center gap-2 rounded-xl bg-primary-600 px-6 py-3 text-sm font-semibold text-white shadow-soft transition hover:bg-primary-700"
              >
                <svg
                  className="h-5 w-5"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
                  />
                </svg>
                Export Data
              </button>
            </div>
          </div>

          {/* Import Data */}
          <div className="rounded-xl border border-neutral-200 p-6">
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1">
                <h3 className="font-semibold text-neutral-900">
                  Import Your Data
                </h3>
                <p className="mt-1 text-sm text-neutral-600">
                  Restore previously exported preferences and settings from a
                  JSON file
                </p>
                <p className="mt-2 text-xs text-neutral-500">
                  <strong>Note:</strong> This will merge with existing data.
                  Duplicate keys will be overwritten.
                </p>
              </div>
              <button
                onClick={handleImportClick}
                disabled={isImporting}
                className="flex items-center gap-2 rounded-xl border border-primary-600 bg-white px-6 py-3 text-sm font-semibold text-primary-600 shadow-soft transition hover:bg-primary-50 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-white"
              >
                {isImporting ? (
                  <>
                    <svg
                      className="h-5 w-5 animate-spin"
                      fill="none"
                      viewBox="0 0 24 24"
                    >
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                      />
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                      />
                    </svg>
                    Importing...
                  </>
                ) : (
                  <>
                    <svg
                      className="h-5 w-5"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12"
                      />
                    </svg>
                    Import Data
                  </>
                )}
              </button>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleFileSelect}
              className="hidden"
              aria-label="Import data file"
              disabled={isImporting}
            />
          </div>

          {/* Clear Preferences */}
          <div className="rounded-xl border border-yellow-200 bg-yellow-50 p-6">
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1">
                <h3 className="font-semibold text-yellow-900">
                  Clear Preferences
                </h3>
                <p className="mt-1 text-sm text-yellow-800">
                  Reset all preferences to default values (keeps privacy
                  settings)
                </p>
              </div>
              <button
                onClick={handleClearPreferences}
                className="flex items-center gap-2 rounded-xl border border-yellow-600 bg-white px-6 py-3 text-sm font-semibold text-yellow-700 transition hover:bg-yellow-50"
              >
                Reset Preferences
              </button>
            </div>
          </div>

          {/* Clear All Data */}
          <div className="rounded-xl border border-red-200 bg-red-50 p-6">
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1">
                <h3 className="font-semibold text-red-900">Clear All Data</h3>
                <p className="mt-1 text-sm text-red-800">
                  Permanently delete all stored preferences, settings, and
                  favorites. This cannot be undone.
                </p>
              </div>
              <button
                onClick={() => setShowConfirmClear(true)}
                className="flex items-center gap-2 rounded-xl bg-red-600 px-6 py-3 text-sm font-semibold text-white shadow-soft transition hover:bg-red-700"
              >
                <svg
                  className="h-5 w-5"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                  />
                </svg>
                Clear All Data
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* External Resources */}
      <section className="rounded-3xl border border-neutral-200 bg-white p-8 shadow-soft">
        <h2 className="mb-6 font-display text-2xl font-semibold text-neutral-900">
          External Resources
        </h2>

        <div className="rounded-xl border border-neutral-200 p-6">
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1">
              <h3 className="font-semibold text-neutral-900">
                PDF Standard Fonts (CDN)
              </h3>
              <p className="mt-1 text-sm text-neutral-600">
                Enable loading standard fonts from jsDelivr CDN for better PDF
                rendering quality. When disabled, PDFs use fallback fonts
                (slightly degraded visual quality but fully functional).
              </p>
              <p className="mt-2 text-xs text-neutral-500">
                <strong>Privacy impact:</strong> When enabled, font files are
                loaded from cdn.jsdelivr.net during PDF processing, which
                exposes your IP address and browser metadata to the CDN.
              </p>
            </div>
            <label className="flex items-center gap-3">
              <input
                type="checkbox"
                checked={useExternalPdfFonts}
                onChange={(e) => handleTogglePdfFonts(e.target.checked)}
                className="h-5 w-5 rounded border-neutral-300 text-primary-600 focus:ring-primary-500"
              />
              <span className="text-sm font-medium text-neutral-700">
                {useExternalPdfFonts ? 'Enabled' : 'Disabled'}
              </span>
            </label>
          </div>
        </div>

        {useExternalPdfFonts && (
          <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-4">
            <div className="flex gap-3">
              <svg
                className="mt-0.5 h-5 w-5 flex-shrink-0 text-amber-600"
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
              <div className="text-sm text-amber-900">
                <strong>External requests enabled:</strong> PDF processing will
                load fonts from cdn.jsdelivr.net. Your IP address will be
                visible to the CDN.
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Confirmation Modal */}
      {showConfirmClear && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-w-md rounded-2xl bg-white p-8 shadow-2xl">
            <h3 className="font-display text-2xl font-semibold text-neutral-900">
              Clear All Data?
            </h3>
            <p className="mt-4 text-sm text-neutral-600">
              This will permanently delete all your preferences, settings, and
              favorites. This action cannot be undone.
            </p>
            <div className="mt-6 flex gap-3">
              <button
                onClick={() => setShowConfirmClear(false)}
                className="flex-1 rounded-xl border border-neutral-300 px-6 py-3 text-sm font-semibold text-neutral-700 transition hover:bg-neutral-50"
              >
                Cancel
              </button>
              <button
                onClick={handleClearAll}
                className="flex-1 rounded-xl bg-red-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-red-700"
              >
                Clear All Data
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Export Preview Modal */}
      {showExportPreview && exportPreviewData && (() => {
        const parsed = JSON.parse(exportPreviewData)
        const dataSize = new Blob([exportPreviewData]).size
        const itemCount = Object.keys(parsed.data).length
        const namespaces = new Set<string>()

        Object.keys(parsed.data).forEach((key) => {
          const namespace = key.split(/[:.]/)[0]
          namespaces.add(namespace)
        })

        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="max-w-4xl w-full rounded-2xl bg-white p-8 shadow-2xl max-h-[90vh] flex flex-col">
              <div className="flex items-start justify-between mb-6">
                <div>
                  <h3 className="font-display text-2xl font-semibold text-neutral-900">
                    Export Preview
                  </h3>
                  <p className="mt-1 text-sm text-neutral-600">
                    Review your data before downloading
                  </p>
                </div>
                <button
                  onClick={handleCancelExport}
                  className="text-neutral-400 hover:text-neutral-600 transition"
                  aria-label="Close preview"
                >
                  <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M6 18L18 6M6 6l12 12"
                    />
                  </svg>
                </button>
              </div>

              {/* Data Stats */}
              <div className="grid grid-cols-3 gap-4 mb-6">
                <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-4">
                  <div className="text-xs text-neutral-600">File Size</div>
                  <div className="mt-1 text-lg font-semibold text-neutral-900">
                    {formatBytes(dataSize)}
                  </div>
                </div>
                <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-4">
                  <div className="text-xs text-neutral-600">Items</div>
                  <div className="mt-1 text-lg font-semibold text-neutral-900">
                    {itemCount}
                  </div>
                </div>
                <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-4">
                  <div className="text-xs text-neutral-600">Categories</div>
                  <div className="mt-1 text-lg font-semibold text-neutral-900">
                    {namespaces.size}
                  </div>
                </div>
              </div>

              {/* Data Structure */}
              <div className="mb-4">
                <h4 className="text-sm font-semibold text-neutral-900 mb-2">
                  Export Contents
                </h4>
                <div className="flex flex-wrap gap-2">
                  {Array.from(namespaces).sort().map((ns) => (
                    <span
                      key={ns}
                      className="rounded-full bg-primary-100 px-3 py-1 text-xs font-medium text-primary-700"
                    >
                      {ns}
                    </span>
                  ))}
                </div>
              </div>

              {/* JSON Preview */}
              <div className="flex-1 overflow-hidden mb-6 flex flex-col">
                <h4 className="text-sm font-semibold text-neutral-900 mb-2">
                  JSON Preview
                </h4>
                <div className="flex-1 overflow-auto rounded-xl border border-neutral-200 bg-neutral-50">
                  <pre className="p-4 text-xs font-mono text-neutral-700 whitespace-pre-wrap break-words">
                    {exportPreviewData}
                  </pre>
                </div>
              </div>

              {/* Actions */}
              <div className="flex gap-3">
                <button
                  onClick={handleCancelExport}
                  className="flex-1 rounded-xl border border-neutral-300 px-6 py-3 text-sm font-semibold text-neutral-700 transition hover:bg-neutral-50"
                >
                  Cancel
                </button>
                <button
                  onClick={handleDownloadExport}
                  className="flex-1 rounded-xl bg-primary-600 px-6 py-3 text-sm font-semibold text-white shadow-soft transition hover:bg-primary-700 flex items-center justify-center gap-2"
                >
                  <svg
                    className="h-5 w-5"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
                    />
                  </svg>
                  Download Export
                </button>
              </div>
            </div>
          </div>
        )
      })()}
    </div>
  )
}
