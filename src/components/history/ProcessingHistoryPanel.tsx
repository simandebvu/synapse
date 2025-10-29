import { useMemo, useState, type ReactNode } from 'react'
import { motion } from 'framer-motion'
import { InlineHelp } from '@/components/common/InlineHelp'
import type { FormatType } from '@/lib/chrome-ai/types'
import {
  MAX_HISTORY_ENTRIES,
  type ProcessingHistoryEntry,
  type ProcessingHistorySource,
} from '@/lib/storage/history'
import { FORMAT_OPTIONS } from '@/constants/formats'

export interface ProcessingHistoryPanelProps {
  entries: ProcessingHistoryEntry[]
  onToggleFavorite: (id: string) => void
  onClearHistory: () => void
  onExportHistory: () => void
  onRestoreEntry?: (entry: ProcessingHistoryEntry) => void
}

type FormatFilter = FormatType | 'all'

const formatFilters: FormatFilter[] = ['all', ...(Object.keys(FORMAT_OPTIONS) as FormatType[])]

const sourceMeta: Record<
  ProcessingHistorySource,
  { label: string; icon: ReactNode; accentClass: string }
> = {
  text: {
    label: 'Direct input',
    accentClass: 'bg-synapse-100 text-synapse-700',
    icon: (
      <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor">
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M7 8h10M7 12h5m-5 4h8m4 1V7a2 2 0 00-2-2h-2.586a1 1 0 01-.707-.293l-1.414-1.414A1 1 0 0013.586 3H7a2 2 0 00-2 2v12a2 2 0 002 2h10"
        />
      </svg>
    ),
  },
  file: {
    label: 'From file',
    accentClass: 'bg-amber-100 text-amber-700',
    icon: (
      <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor">
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M12 11V7m0 8h.01M5 7h14l-1 12a2 2 0 01-2 2H8a2 2 0 01-2-2L5 7zm9-4H9a1 1 0 00-1 1v3h8V4a1 1 0 00-1-1z"
        />
      </svg>
    ),
  },
  url: {
    label: 'From URL',
    accentClass: 'bg-emerald-100 text-emerald-700',
    icon: (
      <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor">
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M10 14L21 3m-4 0h4v4M14 10h-4a7 7 0 00-7 7v1m0 0h4m-4 0v4"
        />
      </svg>
    ),
  },
  unknown: {
    label: 'Unknown source',
    accentClass: 'bg-neutral-200 text-neutral-700',
    icon: (
      <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor">
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M12 18h.01M12 6a4 4 0 00-4 4h2a2 2 0 114 0c0 2-3 1.75-3 5h2c0-2.25 3-2.5 3-5a4 4 0 00-4-4z"
        />
      </svg>
    ),
  },
}

const formatTimestamp = (iso: string) => {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) {
    return 'Unknown date'
  }

  return date.toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  })
}

const previewText = (text: string, maxLength = 200) => {
  if (text.length <= maxLength) return text
  return `${text.slice(0, maxLength).trimEnd()}…`
}

const formatLabel = (format: FormatType) => FORMAT_OPTIONS[format]?.label ?? format

export const ProcessingHistoryPanel = ({
  entries,
  onToggleFavorite,
  onClearHistory,
  onExportHistory,
  onRestoreEntry,
}: ProcessingHistoryPanelProps) => {
  const [searchTerm, setSearchTerm] = useState('')
  const [formatFilter, setFormatFilter] = useState<FormatFilter>('all')
  const [showFavoritesOnly, setShowFavoritesOnly] = useState(false)
  const [expandedEntryId, setExpandedEntryId] = useState<string | null>(null)

  const lowerSearch = searchTerm.trim().toLowerCase()

  const filteredEntries = useMemo(() => {
    const matchesSearch = (entry: ProcessingHistoryEntry) => {
      if (!lowerSearch) return true
      if (entry.input.text.toLowerCase().includes(lowerSearch)) return true
      if (
        entry.formats.some((format) =>
          formatLabel(format).toLowerCase().includes(lowerSearch)
        )
      ) {
        return true
      }
      return Object.values(entry.results).some((content) => {
        if (!content) return false
        return content.toLowerCase().includes(lowerSearch)
      })
    }

    const matchesFormat = (entry: ProcessingHistoryEntry) =>
      formatFilter === 'all' || entry.formats.includes(formatFilter)

    const matchesFavorite = (entry: ProcessingHistoryEntry) =>
      !showFavoritesOnly || entry.favorite

    return entries
      .filter((entry) => matchesSearch(entry) && matchesFormat(entry) && matchesFavorite(entry))
      .slice()
      .sort((a, b) => {
        if (a.favorite !== b.favorite) {
          return a.favorite ? -1 : 1
        }
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      })
  }, [entries, formatFilter, lowerSearch, showFavoritesOnly])

  const totalFavorites = useMemo(
    () => entries.filter((entry) => entry.favorite).length,
    [entries]
  )

  const handleToggleExpanded = (entryId: string) => {
    setExpandedEntryId((current) => (current === entryId ? null : entryId))
  }

  const handleClearHistory = () => {
    if (!entries.length) return
    if (typeof window !== 'undefined') {
      const confirmed = window.confirm('Clear your processing history? This cannot be undone.')
      if (!confirmed) {
        return
      }
    }
    onClearHistory()
    setExpandedEntryId(null)
  }

  const handleExportHistory = () => {
    if (!entries.length) return
    onExportHistory()
  }

  return (
    <motion.section
      className="rounded-3xl border border-neutral-200 bg-white p-8 shadow-soft transition dark:border-neutral-700 dark:bg-neutral-900/70"
      initial={{ opacity: 0, transform: 'translateY(20px)' }}
      animate={{ opacity: 1, transform: 'translateY(0)' }}
      transition={{ duration: 0.5, ease: 'easeOut' }}
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="font-display text-2xl font-semibold text-neutral-900">
              Processing history
            </h2>
            <InlineHelp label="How is processing history stored?">
              Entries are kept in your browser storage only. Favorites stay pinned, and you can
              export the full log as JSON. Clearing the history does not delete your preferences.
            </InlineHelp>
          </div>
          <p className="mt-1 text-sm text-neutral-600">
            Stored locally. Favorites stay pinned; the most recent {MAX_HISTORY_ENTRIES} entries are
            retained.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportHistory}
            disabled={!entries.length}
            className="flex items-center gap-2 rounded-xl border border-synapse-200 px-4 py-2 text-sm font-semibold text-synapse-700 transition hover:-translate-y-0.5 hover:border-synapse-300 hover:bg-synapse-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-synapse-500 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0 disabled:hover:border-synapse-200 disabled:hover:bg-white dark:border-synapse-500/40 dark:text-synapse-200 dark:hover:border-synapse-400/60 dark:hover:bg-neutral-900/60"
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2m-5-4l-3 3m0 0l-3-3m3 3V4"
              />
            </svg>
            Export
          </button>
          <button
            type="button"
            onClick={handleClearHistory}
            disabled={!entries.length}
            className="flex items-center gap-2 rounded-xl border border-accessibility-error/30 px-4 py-2 text-sm font-semibold text-accessibility-error transition hover:-translate-y-0.5 hover:border-accessibility-error/50 hover:bg-accessibility-error/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-accessibility-error/60 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0 disabled:hover:border-accessibility-error/30 disabled:hover:bg-transparent dark:border-accessibility-error/40 dark:text-accessibility-error"
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
            Clear
          </button>
        </div>
      </div>

      <div className="mt-6 grid gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-[200px] flex-1">
            <input
              type="search"
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              placeholder="Search original or transformed text"
              className="w-full rounded-xl border border-neutral-300 bg-white py-2.5 pl-10 pr-3 text-sm text-neutral-800 shadow-sm transition focus:border-synapse-500 focus:outline-none focus:ring-2 focus:ring-synapse-200 dark:border-neutral-700 dark:bg-neutral-900/70 dark:text-neutral-200 dark:focus:border-synapse-400/70 dark:focus:ring-synapse-400/40"
            />
            <div className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400">
              <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M21 21l-4.35-4.35M10 17a7 7 0 100-14 7 7 0 000 14z"
                />
              </svg>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowFavoritesOnly((prev) => !prev)}
            className={`flex items-center gap-2 rounded-xl border px-4 py-2 text-sm font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-synapse-500 ${
              showFavoritesOnly
                ? 'border-amber-300 bg-amber-50 text-amber-700 dark:border-amber-400/40 dark:bg-amber-500/10 dark:text-amber-200'
                : 'border-synapse-200 text-neutral-700 hover:border-synapse-300 hover:bg-synapse-50 dark:border-synapse-500/40 dark:text-neutral-200 dark:hover:border-synapse-400/60 dark:hover:bg-neutral-900/60'
            }`}
            aria-pressed={showFavoritesOnly}
          >
            <svg
              className={`h-4 w-4 ${showFavoritesOnly ? 'text-amber-500' : 'text-neutral-400'}`}
              viewBox="0 0 24 24"
              fill={showFavoritesOnly ? 'currentColor' : 'none'}
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={showFavoritesOnly ? 0 : 2}
                d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"
              />
            </svg>
            Favorites {totalFavorites > 0 ? `(${totalFavorites})` : ''}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {formatFilters.map((filter) => (
            <button
              key={filter}
              type="button"
              onClick={() => setFormatFilter(filter)}
              className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-synapse-500 ${
                formatFilter === filter
                  ? 'border-synapse-300 bg-synapse-600 text-white shadow-brand dark:border-synapse-500 dark:bg-synapse-500 dark:text-neutral-50'
                  : 'border-neutral-300 text-neutral-600 hover:border-synapse-300 hover:bg-synapse-50 dark:border-neutral-700 dark:text-neutral-300 dark:hover:border-synapse-400/60 dark:hover:bg-neutral-900/60'
              }`}
            >
              <span
                aria-hidden
                className={`h-1.5 w-1.5 rounded-full ${
                  formatFilter === filter
                    ? 'bg-white/80'
                    : 'bg-synapse-400 dark:bg-synapse-300/80'
                }`}
              />
              {filter === 'all' ? 'All formats' : formatLabel(filter as FormatType)}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-8">
        {filteredEntries.length === 0 ? (
          <div className="rounded-2xl border border-neutral-200 bg-neutral-50 p-6 text-center">
            <svg className="mx-auto h-10 w-10 text-neutral-400" viewBox="0 0 24 24" fill="none" stroke="currentColor">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9 13h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
              />
            </svg>
            <p className="mt-3 text-sm font-semibold text-neutral-700">
              No matching history entries
            </p>
            <p className="mt-1 text-sm text-neutral-500">
              Process some text to build up your recent transformations.
            </p>
          </div>
        ) : (
          <ul className="grid gap-4">
            {filteredEntries.map((entry) => {
              const source = sourceMeta[entry.source] ?? sourceMeta.unknown
              const isExpanded = expandedEntryId === entry.id
              const primaryFormat = entry.formats[0]
              const primaryResult = primaryFormat ? entry.results[primaryFormat] : undefined

              return (
                <li
                  key={entry.id}
                  className="rounded-2xl border border-neutral-200 bg-white p-5 transition hover:border-synapse-200 hover:shadow-brand"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="grid gap-2">
                      <span className="text-xs font-medium uppercase tracking-wide text-neutral-500">
                        {formatTimestamp(entry.createdAt)}
                      </span>
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium ${source.accentClass}`}
                        >
                          {source.icon}
                          <span>{source.label}</span>
                        </span>
                        {entry.formats.map((format) => (
                          <span
                            key={`${entry.id}-${format}`}
                            className="inline-flex items-center gap-1 rounded-full border border-neutral-200 bg-neutral-50 px-2.5 py-1 text-xs font-medium text-neutral-700"
                          >
                            <svg className="h-3.5 w-3.5 text-synapse-500" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M5 13l4 4L19 7"
                              />
                            </svg>
                            {formatLabel(format)}
                          </span>
                        ))}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onToggleFavorite(entry.id)}
                      className={`flex h-9 w-9 items-center justify-center rounded-full border transition ${
                        entry.favorite
                          ? 'border-amber-200 bg-amber-50 text-amber-500'
                          : 'border-neutral-200 text-neutral-400 hover:border-neutral-300 hover:bg-neutral-50 hover:text-amber-400'
                      }`}
                      aria-pressed={entry.favorite}
                      aria-label={entry.favorite ? 'Remove from favorites' : 'Add to favorites'}
                    >
                      <svg
                        className="h-5 w-5"
                        viewBox="0 0 24 24"
                        fill={entry.favorite ? 'currentColor' : 'none'}
                        stroke="currentColor"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={entry.favorite ? 0 : 2}
                          d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"
                        />
                      </svg>
                    </button>
                  </div>

                  <div className="mt-4 rounded-xl border border-neutral-200 bg-neutral-50 p-4">
                    <p
                      className="text-sm leading-relaxed text-neutral-700"
                      style={{
                        display: '-webkit-box',
                        WebkitLineClamp: 4,
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden',
                      }}
                    >
                      {entry.input.text || 'Original text unavailable'}
                    </p>
                  </div>

                  {primaryResult && (
                    <div className="mt-3 text-xs text-neutral-500">
                      Preview: {previewText(primaryResult, 140)}
                    </div>
                  )}

                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    {onRestoreEntry && (
                      <button
                        type="button"
                        onClick={() => onRestoreEntry(entry)}
                        className="flex items-center gap-2 rounded-xl border border-synapse-500 px-4 py-2 text-sm font-semibold text-synapse-600 transition hover:bg-synapse-50"
                      >
                        <svg className="h-4 w-4 text-synapse-600" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M12 4v16m8-8H4"
                          />
                        </svg>
                        Load into editor
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => handleToggleExpanded(entry.id)}
                      className="flex items-center gap-2 rounded-xl border border-neutral-300 px-4 py-2 text-sm font-medium text-neutral-700 transition hover:border-neutral-400 hover:bg-neutral-50"
                      aria-expanded={isExpanded}
                    >
                      <svg
                        className={`h-4 w-4 transition-transform ${isExpanded ? 'rotate-180' : ''}`}
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M19 9l-7 7-7-7"
                        />
                      </svg>
                      {isExpanded ? 'Hide details' : 'Show details'}
                    </button>
                  </div>

                  {isExpanded && (
                    <div className="mt-4 grid gap-4">
                      {entry.formats.map((format) => {
                        const content = entry.results[format]
                        return (
                          <div key={`${entry.id}-${format}`} className="rounded-xl border border-neutral-200 bg-neutral-50 p-4">
                            <div className="flex items-center justify-between">
                              <h3 className="text-sm font-semibold text-neutral-800">
                                {formatLabel(format)}
                              </h3>
                              {content && (
                                <button
                                  type="button"
                                  onClick={() => navigator.clipboard.writeText(content)}
                                  className="flex items-center gap-1 rounded-lg border border-neutral-300 px-2 py-1 text-xs font-medium text-neutral-600 transition hover:border-neutral-400 hover:bg-neutral-100"
                                >
                                  <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                                    <path
                                      strokeLinecap="round"
                                      strokeLinejoin="round"
                                      strokeWidth={2}
                                      d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"
                                    />
                                  </svg>
                                  Copy
                                </button>
                              )}
                            </div>
                            <div className="mt-2 rounded-lg border border-neutral-200 bg-white p-3">
                              <pre className="max-h-64 overflow-y-auto whitespace-pre-wrap text-sm leading-relaxed text-neutral-700">
                                {content || 'No result captured for this format'}
                              </pre>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </motion.section>
  )
}
