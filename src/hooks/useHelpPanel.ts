/**
 * useHelpPanel Hook
 *
 * Hook for managing the help panel state.
 *
 * Usage:
 * ```tsx
 * const { isOpen, openHelp, closeHelp, openHelpTopic } = useHelpPanel()
 *
 * // Open help panel
 * <button onClick={openHelp}>Help</button>
 *
 * // Open specific topic
 * <button onClick={() => openHelpTopic('getting-started')}>Getting Started</button>
 * ```
 */

import { useState, useCallback } from 'react'

interface UseHelpPanelReturn {
  isOpen: boolean
  topicId: string | undefined
  openHelp: () => void
  closeHelp: () => void
  openHelpTopic: (topicId: string) => void
}

export const useHelpPanel = (): UseHelpPanelReturn => {
  const [isOpen, setIsOpen] = useState(false)
  const [topicId, setTopicId] = useState<string | undefined>(undefined)

  const openHelp = useCallback(() => {
    setIsOpen(true)
    setTopicId(undefined)
  }, [])

  const closeHelp = useCallback(() => {
    setIsOpen(false)
    // Clear topic after transition
    setTimeout(() => setTopicId(undefined), 300)
  }, [])

  const openHelpTopic = useCallback((id: string) => {
    setTopicId(id)
    setIsOpen(true)
  }, [])

  return {
    isOpen,
    topicId,
    openHelp,
    closeHelp,
    openHelpTopic,
  }
}
