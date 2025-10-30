/**
 * HelpPanel Component
 *
 * A searchable help panel (side drawer) displaying help topics.
 *
 * Features:
 * - Slide-in drawer from right side
 * - Search functionality
 * - Category filtering
 * - Topic browsing
 * - Related topics
 * - Keyboard navigation
 * - Responsive design
 */

import {
  getRelatedTopics,
  getTopicsByCategory,
  searchHelpTopics,
  type HelpTopic,
} from '@/lib/help/helpContent'
import { useEffect, useState } from 'react'

interface HelpPanelProps {
  isOpen: boolean
  onClose: () => void
  initialTopicId?: string
}

// Category labels
const categoryLabels: Record<HelpTopic['category'], string> = {
  'getting-started': 'Getting Started',
  features: 'Features',
  troubleshooting: 'Troubleshooting',
  privacy: 'Privacy & Data',
  advanced: 'Advanced',
}

// Icons
const SearchIcon = () => (
  <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
  </svg>
)

const CloseIcon = () => (
  <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
  </svg>
)

const BackIcon = () => (
  <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
  </svg>
)

export const HelpPanel = ({ isOpen, onClose, initialTopicId }: HelpPanelProps) => {
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedTopic, setSelectedTopic] = useState<HelpTopic | null>(null)
  const [selectedCategory, setSelectedCategory] = useState<HelpTopic['category'] | 'all'>('all')

  // Set initial topic if provided
  useEffect(() => {
    if (initialTopicId && isOpen) {
      const topic = searchHelpTopics('').find((t) => t.id === initialTopicId)
      if (topic) {
        setSelectedTopic(topic)
      }
    }
  }, [initialTopicId, isOpen])

  // Reset state when panel closes
  useEffect(() => {
    if (!isOpen) {
      setSearchQuery('')
      setSelectedTopic(null)
      setSelectedCategory('all')
    }
  }, [isOpen])

  // Get filtered topics
  const getFilteredTopics = () => {
    let topics = searchHelpTopics(searchQuery)

    if (selectedCategory !== 'all') {
      topics = getTopicsByCategory(selectedCategory)
      if (searchQuery) {
        topics = topics.filter((topic) => {
          const searchableText = [topic.title, topic.description, ...topic.keywords]
            .join(' ')
            .toLowerCase()
          return searchableText.includes(searchQuery.toLowerCase())
        })
      }
    }

    return topics
  }

  const filteredTopics = getFilteredTopics()

  // Handle escape key
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (selectedTopic) {
          setSelectedTopic(null)
        } else {
          onClose()
        }
      }
    }

    if (isOpen) {
      document.addEventListener('keydown', handleEscape)
      return () => document.removeEventListener('keydown', handleEscape)
    }
  }, [isOpen, selectedTopic, onClose])

  if (!isOpen) {
    return null
  }

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-40 bg-black/30 transition-opacity dark:bg-black/50"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Panel */}
      <div
        className="fixed bottom-0 right-0 top-0 z-50 flex w-full max-w-md flex-col bg-white shadow-2xl transition-transform dark:bg-neutral-900 sm:max-w-lg"
        role="dialog"
        aria-labelledby="help-panel-title"
        aria-modal="true"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-neutral-200 p-4 dark:border-neutral-800">
          {selectedTopic ? (
            <button
              onClick={() => setSelectedTopic(null)}
              className="flex items-center gap-2 text-sm font-medium text-neutral-700 transition-colors hover:text-neutral-900 dark:text-neutral-300 dark:hover:text-neutral-100"
            >
              <BackIcon />
              Back to topics
            </button>
          ) : (
            <h2 id="help-panel-title" className="text-lg font-semibold text-neutral-900 dark:text-neutral-100">
              Help & Documentation
            </h2>
          )}

          <button
            onClick={onClose}
            className="rounded-lg p-2 text-neutral-500 transition-colors hover:bg-neutral-100 hover:text-neutral-700 dark:text-neutral-400 dark:hover:bg-neutral-800 dark:hover:text-neutral-200"
            aria-label="Close help panel"
          >
            <CloseIcon />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto">
          {selectedTopic ? (
            /* Topic Detail View */
            <div className="p-6">
              <div className="mb-4">
                <span className="inline-block rounded-full bg-synapse-primary/10 px-3 py-1 text-xs font-medium text-synapse-primary">
                  {categoryLabels[selectedTopic.category]}
                </span>
              </div>

              <h3 className="mb-2 text-2xl font-bold text-neutral-900 dark:text-neutral-100">
                {selectedTopic.title}
              </h3>

              <p className="mb-6 text-sm text-neutral-600 dark:text-neutral-400">
                {selectedTopic.description}
              </p>

              <div className="prose prose-sm dark:prose-invert max-w-none">
                <div
                  className="whitespace-pre-wrap text-neutral-700 dark:text-neutral-300"
                  dangerouslySetInnerHTML={{ __html: selectedTopic.content.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>').replace(/`(.*?)`/g, '<code class="rounded bg-neutral-100 dark:bg-neutral-800 px-1.5 py-0.5 text-xs font-mono">$1</code>') }}
                />
              </div>

              {/* Related Topics */}
              {selectedTopic.relatedTopics && selectedTopic.relatedTopics.length > 0 && (
                <div className="mt-8 border-t border-neutral-200 pt-6 dark:border-neutral-800">
                  <h4 className="mb-3 text-sm font-semibold text-neutral-700 dark:text-neutral-300">
                    Related Topics
                  </h4>
                  <div className="space-y-2">
                    {getRelatedTopics(selectedTopic.id).map((relatedTopic) => (
                      <button
                        key={relatedTopic.id}
                        onClick={() => setSelectedTopic(relatedTopic)}
                        className="block w-full rounded-lg border border-neutral-200 p-3 text-left transition-colors hover:border-synapse-primary hover:bg-synapse-primary/5 dark:border-neutral-800 dark:hover:border-synapse-primary dark:hover:bg-synapse-primary/10"
                      >
                        <div className="text-sm font-medium text-neutral-900 dark:text-neutral-100">
                          {relatedTopic.title}
                        </div>
                        <div className="text-xs text-neutral-600 dark:text-neutral-400">
                          {relatedTopic.description}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            /* Topics List View */
            <div className="p-4">
              {/* Search */}
              <div className="relative mb-4">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-neutral-500 dark:text-neutral-400">
                  <SearchIcon />
                </div>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search help topics..."
                  className="w-full rounded-lg border border-neutral-300 bg-white py-2 pl-10 pr-4 text-sm focus:border-synapse-primary focus:outline-none focus:ring-2 focus:ring-synapse-primary/20 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-100"
                />
              </div>

              {/* Category Filter */}
              <div className="mb-4 flex flex-wrap gap-2">
                <button
                  onClick={() => setSelectedCategory('all')}
                  className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                    selectedCategory === 'all'
                      ? 'bg-synapse-primary text-white'
                      : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200 dark:bg-neutral-800 dark:text-neutral-300 dark:hover:bg-neutral-700'
                  }`}
                >
                  All
                </button>
                {Object.entries(categoryLabels).map(([category, label]) => (
                  <button
                    key={category}
                    onClick={() => setSelectedCategory(category as HelpTopic['category'])}
                    className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                      selectedCategory === category
                        ? 'bg-synapse-primary text-white'
                        : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200 dark:bg-neutral-800 dark:text-neutral-300 dark:hover:bg-neutral-700'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {/* Topics List */}
              <div className="space-y-2">
                {filteredTopics.length === 0 ? (
                  <div className="py-12 text-center text-sm text-neutral-500 dark:text-neutral-400">
                    No help topics found for "{searchQuery}"
                  </div>
                ) : (
                  filteredTopics.map((topic) => (
                    <button
                      key={topic.id}
                      onClick={() => setSelectedTopic(topic)}
                      className="block w-full rounded-lg border border-neutral-200 p-4 text-left transition-colors hover:border-synapse-primary hover:bg-synapse-primary/5 dark:border-neutral-800 dark:hover:border-synapse-primary dark:hover:bg-synapse-primary/10"
                    >
                      <div className="mb-1 flex items-center justify-between">
                        <span className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                          {topic.title}
                        </span>
                        <span className="text-xs text-neutral-500 dark:text-neutral-400">
                          {categoryLabels[topic.category]}
                        </span>
                      </div>
                      <p className="text-xs text-neutral-600 dark:text-neutral-400">
                        {topic.description}
                      </p>
                    </button>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  )
}
