export interface DiffChange {
  value: string
  count?: number
  added?: boolean
  removed?: boolean
}

export type TextDiffChange = DiffChange

const tokenize = (input: string): string[] => {
  if (!input) {
    return []
  }

  const matches = input.match(/(\s+|\S+)/g)
  return matches ?? []
}

const pushSegment = (
  changes: DiffChange[],
  segment: string,
  kind: 'common' | 'added' | 'removed',
) => {
  if (!segment) {
    return
  }

  const last = changes[changes.length - 1]
  const incrementCount = (current: DiffChange) => {
    current.count = (current.count ?? 0) + 1
  }

  if (kind === 'common') {
    if (last && !last.added && !last.removed) {
      last.value += segment
      incrementCount(last)
    } else {
      changes.push({ value: segment, count: 1 })
    }
    return
  }

  if (kind === 'added') {
    if (last && last.added) {
      last.value += segment
      incrementCount(last)
    } else {
      changes.push({ value: segment, added: true, count: 1 })
    }
    return
  }

  if (last && last.removed) {
    last.value += segment
    incrementCount(last)
  } else {
    changes.push({ value: segment, removed: true, count: 1 })
  }
}

/**
 * Lightweight word diff implementation based on longest common subsequence.
 * Preserves whitespace segments so original formatting stays intact.
 */
export const diffWords = (original: string, updated: string): DiffChange[] => {
  if (original === updated) {
    return original ? [{ value: original, count: tokenize(original).length }] : []
  }

  const originalTokens = tokenize(original)
  const updatedTokens = tokenize(updated)

  const originalLength = originalTokens.length
  const updatedLength = updatedTokens.length

  const lcs: number[][] = Array.from({ length: originalLength + 1 }, () =>
    Array(updatedLength + 1).fill(0),
  )

  for (let i = originalLength - 1; i >= 0; i--) {
    for (let j = updatedLength - 1; j >= 0; j--) {
      if (originalTokens[i] === updatedTokens[j]) {
        lcs[i][j] = lcs[i + 1][j + 1] + 1
      } else {
        lcs[i][j] = Math.max(lcs[i + 1][j], lcs[i][j + 1])
      }
    }
  }

  const changes: DiffChange[] = []
  let i = 0
  let j = 0

  while (i < originalLength && j < updatedLength) {
    if (originalTokens[i] === updatedTokens[j]) {
      pushSegment(changes, originalTokens[i], 'common')
      i++
      j++
    } else if (lcs[i + 1][j] >= lcs[i][j + 1]) {
      pushSegment(changes, originalTokens[i], 'removed')
      i++
    } else {
      pushSegment(changes, updatedTokens[j], 'added')
      j++
    }
  }

  while (i < originalLength) {
    pushSegment(changes, originalTokens[i], 'removed')
    i++
  }

  while (j < updatedLength) {
    pushSegment(changes, updatedTokens[j], 'added')
    j++
  }

  return changes
}

export const countWordsInChange = (value: string): number => {
  const trimmed = value.trim()
  if (!trimmed) {
    return 0
  }
  return trimmed.split(/\s+/).length
}
