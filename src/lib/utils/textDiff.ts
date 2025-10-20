export interface TextDiffChange {
  value: string
  added?: boolean
  removed?: boolean
}

const tokenize = (input: string): string[] => {
  if (!input) {
    return []
  }

  // Keep whitespace tokens so rendered text preserves formatting
  return input.split(/(\s+)/).filter((token) => token.length > 0)
}

const pushChange = (changes: TextDiffChange[], change: TextDiffChange) => {
  if (!change.value) {
    return
  }

  const last = changes[changes.length - 1]
  if (
    last &&
    Boolean(last.added) === Boolean(change.added) &&
    Boolean(last.removed) === Boolean(change.removed)
  ) {
    last.value += change.value
    return
  }

  changes.push({ ...change })
}

/**
 * Myers O(ND) diff implementation for word tokens.
 * Based on "An O(ND) Difference Algorithm and Its Variations" by Eugene W. Myers.
 */
export const diffWords = (oldText: string, newText: string): TextDiffChange[] => {
  if (oldText === newText) {
    return oldText
      ? [
          {
            value: oldText,
          },
        ]
      : []
  }

  const oldTokens = tokenize(oldText)
  const newTokens = tokenize(newText)
  const n = oldTokens.length
  const m = newTokens.length
  const max = n + m
  const offset = max
  const v = new Array<number>(2 * max + 1).fill(0)
  const trace: number[][] = []

  for (let d = 0; d <= max; d++) {
    trace.push([...v])

    for (let k = -d; k <= d; k += 2) {
      const index = k + offset
      let x: number

      if (k === -d || (k !== d && v[index - 1] < v[index + 1])) {
        x = v[index + 1]
      } else {
        x = v[index - 1] + 1
      }

      let y = x - k

      while (x < n && y < m && oldTokens[x] === newTokens[y]) {
        x++
        y++
      }

      v[index] = x

      if (x >= n && y >= m) {
        return buildChanges(trace, oldTokens, newTokens, offset, d)
      }
    }
  }

  return []
}

const buildChanges = (
  trace: number[][],
  oldTokens: string[],
  newTokens: string[],
  offset: number,
  maxDepth: number,
): TextDiffChange[] => {
  const changes: TextDiffChange[] = []
  let x = oldTokens.length
  let y = newTokens.length

  for (let d = maxDepth; d >= 0; d--) {
    const current = trace[d]
    const k = x - y
    const index = k + offset

    let prevK: number
    if (k === -d || (k !== d && current[index - 1] < current[index + 1])) {
      prevK = k + 1
    } else {
      prevK = k - 1
    }

    const prevIndex = prevK + offset
    const prevX = current[prevIndex]
    const prevY = prevX - prevK

    while (x > prevX && y > prevY) {
      x--
      y--
      pushChange(changes, { value: oldTokens[x] })
    }

    if (d === 0) {
      break
    }

    if (x === prevX) {
      y--
      pushChange(changes, { value: newTokens[y], added: true })
    } else {
      x--
      pushChange(changes, { value: oldTokens[x], removed: true })
    }
  }

  // Reverse to restore original order
  changes.reverse()

  // Handle any leading insertions or deletions not covered in loops
  while (x > 0) {
    x--
    pushChange(changes, { value: oldTokens[x], removed: true })
  }

  while (y > 0) {
    y--
    pushChange(changes, { value: newTokens[y], added: true })
  }

  return mergeAdjacent(changes)
}

const mergeAdjacent = (changes: TextDiffChange[]): TextDiffChange[] => {
  if (changes.length === 0) {
    return changes
  }

  const merged: TextDiffChange[] = []
  for (const change of changes) {
    pushChange(merged, change)
  }
  return merged
}

export const countWordsInChange = (value: string): number => {
  const trimmed = value.trim()
  if (!trimmed) {
    return 0
  }

  return trimmed.split(/\s+/).length
}
