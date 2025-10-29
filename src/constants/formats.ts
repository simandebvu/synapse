import type { FormatConfig, FormatPreset, FormatType } from '@/lib/chrome-ai/types'

// Re-export FormatType for convenience
export type { FormatType } from '@/lib/chrome-ai/types'

/**
 * Configuration for all available content restructuring formats
 */
export const FORMAT_OPTIONS: Record<FormatType, FormatConfig> = {
  bullets: {
    type: 'bullets',
    label: 'Bullet Points',
    description: 'Break down content into concise, scannable bullet points',
    icon: 'list-bullet',
    preview: `• Key concept explained clearly
• Important details highlighted
• Action items and takeaways
• Supporting information organized`,
    supportsCombination: true,
  },
  paragraphs: {
    type: 'paragraphs',
    label: 'Paragraphs',
    description: 'Organize content into flowing, narrative paragraphs',
    icon: 'document-text',
    preview: `This is the first paragraph explaining the main concept in a clear and flowing manner. It provides context and sets up the topic.

The second paragraph builds on the first, adding important details and examples that help deepen understanding of the subject matter.`,
    supportsCombination: true,
  },
  steps: {
    type: 'steps',
    label: 'Step-by-Step',
    description: 'Present information as sequential, numbered steps',
    icon: 'numbered-list',
    preview: `1. Begin with the first action or concept
2. Follow with the next logical step
3. Continue the sequence systematically
4. Conclude with the final step`,
    supportsCombination: true,
  },
  qa: {
    type: 'qa',
    label: 'Q&A Format',
    description: 'Transform content into question-answer pairs',
    icon: 'question-mark-circle',
    preview: `Q: What is the main concept?
A: The main concept is clearly explained here.

Q: Why is this important?
A: This is important because it helps you understand the key principles.`,
    supportsCombination: true,
  },
  summary: {
    type: 'summary',
    label: 'Summary',
    description: 'Condense content into a brief summary',
    icon: 'document-duplicate',
    preview: `Summary: This concise overview captures the essential points and key takeaways from the content, providing a quick understanding of the main ideas without requiring a full read.`,
    supportsCombination: false,
  },
}

/**
 * Predefined format preset combinations for common use cases
 */
export const FORMAT_PRESETS: FormatPreset[] = [
  {
    id: 'study-guide',
    label: 'Study Guide',
    description: 'Summary + Q&A for learning',
    formats: ['summary', 'qa'],
    icon: 'academic-cap',
  },
  {
    id: 'quick-reference',
    label: 'Quick Reference',
    description: 'Bullets + steps for fast scanning',
    formats: ['bullets', 'steps'],
    icon: 'lightning-bolt',
  },
  {
    id: 'comprehensive',
    label: 'Comprehensive',
    description: 'Paragraphs + bullets + Q&A',
    formats: ['paragraphs', 'bullets', 'qa'],
    icon: 'collection',
  },
  {
    id: 'tutorial',
    label: 'Tutorial',
    description: 'Steps + Q&A for instruction',
    formats: ['steps', 'qa'],
    icon: 'light-bulb',
  },
]

/**
 * Get configuration for a specific format type
 */
export const getFormatConfig = (type: FormatType): FormatConfig | undefined => {
  return FORMAT_OPTIONS[type]
}

/**
 * Get all available format configurations
 */
export const getAllFormats = (): FormatConfig[] => {
  return Object.values(FORMAT_OPTIONS)
}

/**
 * Get a preset by its ID
 */
export const getFormatPreset = (id: string): FormatPreset | undefined => {
  return FORMAT_PRESETS.find((preset) => preset.id === id)
}

/**
 * Validate if a format combination is allowed
 */
export const isValidFormatCombination = (formats: FormatType[]): boolean => {
  // Empty selection is invalid
  if (formats.length === 0) {
    return false
  }

  // Summary cannot be combined with other formats
  if (formats.includes('summary') && formats.length > 1) {
    return false
  }

  // All other combinations are valid
  return true
}

/**
 * Get format labels as a comma-separated string
 */
export const getFormatLabels = (formats: FormatType[]): string => {
  return formats.map((type) => FORMAT_OPTIONS[type]?.label || type).join(', ')
}
