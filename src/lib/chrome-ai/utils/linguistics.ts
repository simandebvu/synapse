import type { ReadingLevel } from '../types'

export interface ReadingLevelAnalysis {
  readingLevel: ReadingLevel
  averageSentenceLength: number
  averageWordLength: number
  sentenceCount: number
  wordCount: number
  complexityScore: number
}

export interface IdiomNote {
  idiom: string
  explanation: string
  culturalContext: string
  index: number
}

const IDIOM_DICTIONARY = [
  {
    pattern: /break the ice/gi,
    idiom: 'break the ice',
    explanation: 'Ease tension or get a conversation started in a new situation.',
    culturalContext:
      'Common in Western business and social settings; implies taking initiative to start interactions.',
  },
  {
    pattern: /hit the books/gi,
    idiom: 'hit the books',
    explanation: 'Begin studying with focus, typically for an upcoming exam.',
    culturalContext:
      'Used in North American academic culture; literal translation can be confusing without context.',
  },
  {
    pattern: /piece of cake/gi,
    idiom: 'piece of cake',
    explanation: 'Something very easy to accomplish.',
    culturalContext:
      'Dessert-based idioms are less common in some cultures; pair with a note that it is figurative.',
  },
  {
    pattern: /under the weather/gi,
    idiom: 'under the weather',
    explanation: 'Feeling mildly ill or unwell.',
    culturalContext:
      'Maritime origin in English; clarify that it refers to sickness, not literal weather.',
  },
  {
    pattern: /once in a blue moon/gi,
    idiom: 'once in a blue moon',
    explanation: 'An event that happens very rarely.',
    culturalContext:
      'References an uncommon lunar event; consider providing an equivalent rare-event phrase in the target culture.',
  },
  {
    pattern: /costs an arm and a leg/gi,
    idiom: 'costs an arm and a leg',
    explanation: 'Extremely expensive.',
    culturalContext:
      'Can sound overly graphic in some cultures; prefer neutral phrasing if no equivalent idiom exists.',
  },
  {
    pattern: /spill the beans/gi,
    idiom: 'spill the beans',
    explanation: 'Reveal a secret or confidential information.',
    culturalContext:
      'Originates from ancient voting practices; clarify figurative meaning when no direct idiom exists.',
  },
] as const

export const analyzeReadingLevel = (text: string): ReadingLevelAnalysis => {
  const sanitized = text.trim()
  if (sanitized.length === 0) {
    return {
      readingLevel: 'elementary',
      averageSentenceLength: 0,
      averageWordLength: 0,
      sentenceCount: 0,
      wordCount: 0,
      complexityScore: 0,
    }
  }

  const sentences = splitIntoSentences(sanitized)
  const words = sanitized.split(/\s+/).filter(Boolean)

  const sentenceCount = Math.max(sentences.length, 1)
  const wordCount = words.length
  const totalWordLength = words.reduce((acc, word) => acc + word.replace(/[^\p{L}]/gu, '').length, 0)

  const averageSentenceLength = wordCount / sentenceCount
  const averageWordLength = wordCount > 0 ? totalWordLength / wordCount : 0

  const complexityScore = averageSentenceLength * (averageWordLength || 1)
  const readingLevel = estimateReadingLevel(averageSentenceLength, averageWordLength)

  return {
    readingLevel,
    averageSentenceLength,
    averageWordLength,
    sentenceCount,
    wordCount,
    complexityScore,
  }
}

export const detectIdioms = (text: string): IdiomNote[] => {
  if (!text || text.trim().length === 0) {
    return []
  }

  const matches: IdiomNote[] = []

  for (const entry of IDIOM_DICTIONARY) {
    entry.pattern.lastIndex = 0
    let match: RegExpExecArray | null
    while ((match = entry.pattern.exec(text)) !== null) {
      matches.push({
        idiom: entry.idiom,
        explanation: entry.explanation,
        culturalContext: entry.culturalContext,
        index: match.index,
      })
    }
  }

  return matches.sort((a, b) => a.index - b.index)
}

export const splitIntoSentences = (text: string): string[] => {
  if (!text) {
    return []
  }

  const blocks = text
    .replace(/([.?!。！？])(\s+)(?=[A-ZÁÉÍÓÚÜÑÄÖËÏÂÊÎÔÛÀÈÌÒÙÝÇ])/g, '$1|$3')
    .replace(/([.?!。！？])(\s+)/g, '$1|')
    .split('|')
    .map((part) => part.trim())
    .filter((part) => part.length > 0)

  if (blocks.length === 0) {
    return [text]
  }

  return blocks
}

export const calculateReadingLevelDelta = (
  source: ReadingLevelAnalysis,
  target: ReadingLevelAnalysis
): number => {
  if (source.complexityScore === 0) {
    return 0
  }

  const ratio = target.complexityScore / source.complexityScore
  return Math.abs(1 - ratio)
}

const estimateReadingLevel = (
  averageSentenceLength: number,
  averageWordLength: number
): ReadingLevel => {
  if (averageSentenceLength <= 10 && averageWordLength <= 4) {
    return 'elementary'
  }

  if (averageSentenceLength <= 16 && averageWordLength <= 4.8) {
    return 'middle-school'
  }

  if (averageSentenceLength <= 22 && averageWordLength <= 5.2) {
    return 'high-school'
  }

  return 'adult'
}
