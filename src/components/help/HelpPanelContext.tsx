/**
 * HelpPanelContext
 *
 * Context provider for sharing help panel state across the application.
 * Allows any component to open the help panel from anywhere in the app.
 */

/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useState, useCallback, type ReactNode } from 'react'

interface HelpPanelContextValue {
  isOpen: boolean
  topicId: string | undefined
  openHelp: () => void
  closeHelp: () => void
  openHelpTopic: (topicId: string) => void
}

const HelpPanelContext = createContext<HelpPanelContextValue | undefined>(undefined)

interface HelpPanelProviderProps {
  children: ReactNode
}

export const HelpPanelProvider = ({ children }: HelpPanelProviderProps) => {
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

  const value: HelpPanelContextValue = {
    isOpen,
    topicId,
    openHelp,
    closeHelp,
    openHelpTopic,
  }

  return <HelpPanelContext.Provider value={value}>{children}</HelpPanelContext.Provider>
}

/**
 * Hook to access the help panel context
 */
export const useHelpPanelContext = (): HelpPanelContextValue => {
  const context = useContext(HelpPanelContext)

  if (!context) {
    throw new Error('useHelpPanelContext must be used within HelpPanelProvider')
  }

  return context
}
