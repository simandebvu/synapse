const DEFAULT_MAX_TERMS = 12

const STOPWORDS = new Set([
  'the',
  'a',
  'an',
  'and',
  'for',
  'with',
  'from',
  'into',
  'about',
  'this',
  'that',
  'these',
  'those',
  'data',
  'information',
  'system',
  'example',
  'technology',
  'application',
  'program',
  'service',
  'user',
])

export interface TechnicalTermExtractionOptions {
  /**
   * Maximum number of technical terms to return.
   */
  maxTerms?: number

  /**
   * Optional additional terms provided by the caller that should be prioritised.
   */
  additionalTerms?: string[]
}

interface TermInfo {
  term: string
  count: number
  length: number
  userPriority: number
}

/**
 * Extract likely technical terms from text using lightweight heuristics.
 * The extractor looks for acronyms, camelCase identifiers, multi-word proper nouns,
 * hyphenated compounds, and alphanumeric tokens that often indicate jargon.
 *
 * The function is intentionally conservative: it favours longer and repeated terms
 * and filters out common stop-words and short tokens.
 *
 * @param text - Source text to analyse.
 * @param options - Extraction options.
 * @returns Array of unique technical terms sorted by relevance.
 */
export function extractTechnicalTerms(
  text: string,
  options: TechnicalTermExtractionOptions = {}
): string[] {
  const { maxTerms = DEFAULT_MAX_TERMS, additionalTerms = [] } = options

  const termMap = new Map<string, TermInfo>()

  const normalise = (candidate: string): string => candidate.trim().replace(/\s+/g, ' ')

  const register = (candidate: string, userPriority = 0) => {
    const normalised = normalise(candidate)
    if (!normalised || normalised.length < 2) {
      return
    }

    const lower = normalised.toLowerCase()
    if (STOPWORDS.has(lower)) {
      return
    }

    const info = termMap.get(lower)
    if (info) {
      info.count += 1
      info.length = Math.max(info.length, normalised.length)
      info.userPriority = Math.max(info.userPriority, userPriority)
      return
    }

    termMap.set(lower, {
      term: normalised,
      count: 1,
      length: normalised.length,
      userPriority,
    })
  }

  for (const provided of additionalTerms) {
    if (provided) {
      register(provided, 2) // Ensure supplied terms surface to the top.
    }
  }

  if (!text) {
    return Array.from(termMap.values())
      .sort(sortTerms)
      .slice(0, maxTerms)
      .map((entry) => entry.term)
  }

  const patterns: RegExp[] = [
    /\b[A-Z]{2,}(?:\d+[A-Z]+)?\b/g, // Acronyms (e.g., API, GPU, HTTP2)
    /\b[A-Z][a-z]+(?:\s+[A-Z][a-z]+){1,3}\b/g, // Proper multi-word terms (e.g., Neural Network)
    /\b[A-Za-z]+(?:[-/][A-Za-z0-9]+)+\b/g, // Hyphenated or slashed compounds (e.g., client-server)
    /\b[A-Za-z]*\d+[A-Za-z0-9]*\b/g, // Alpha-numeric tokens (e.g., IPv6, 2FA)
    /\b[A-Z][a-z]+(?:[A-Z][a-z]+)+\b/g, // CamelCase identifiers (e.g., GraphQLResolver)
  ]

  for (const pattern of patterns) {
    const matches = text.match(pattern)
    if (!matches) {
      continue
    }
    for (const match of matches) {
      register(match)
    }
  }

  // Deduplicate case-insensitive but prefer the longest observed casing.
  const sorted = Array.from(termMap.values()).sort(sortTerms)
  return sorted.slice(0, maxTerms).map((entry) => entry.term)
}

function sortTerms(a: TermInfo, b: TermInfo): number {
  if (a.userPriority !== b.userPriority) {
    return b.userPriority - a.userPriority
  }
  if (a.count !== b.count) {
    return b.count - a.count
  }
  if (a.length !== b.length) {
    return b.length - a.length
  }
  return a.term.localeCompare(b.term)
}
