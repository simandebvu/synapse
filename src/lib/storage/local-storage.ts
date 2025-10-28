type Subscriber<T> = (payload: { key: string; value: T | null }) => void

const isBrowser = () => typeof window !== 'undefined' && !!window.localStorage

const safeParse = <T>(value: string | null): T | null => {
  if (!value) return null
  try {
    return JSON.parse(value) as T
  } catch (error) {
    console.warn('[storage] Failed to parse value from localStorage', error)
    return null
  }
}

const safeStringify = <T>(value: T) => {
  try {
    return JSON.stringify(value)
  } catch (error) {
    console.warn('[storage] Failed to serialize value for localStorage', error)
    return null
  }
}

export type LocalStorageNamespace = ReturnType<typeof createLocalStorageNamespace>

export const createLocalStorageNamespace = (namespace: string) => {
  const subscribers = new Map<string, Set<Subscriber<unknown>>>()

  const buildKey = (key: string) => `${namespace}:${key}`

  const notify = <T>(key: string, value: T | null) => {
    const namespacedKey = buildKey(key)
    const listeners = subscribers.get(namespacedKey)

    if (!listeners) return
    listeners.forEach((listener) =>
      listener({ key, value }) // key without namespace for DX
    )
  }

  const get = <T>(key: string, fallback?: T): T | null => {
    if (!isBrowser()) return fallback ?? null
    const value = window.localStorage.getItem(buildKey(key))
    const parsed = safeParse<T>(value)
    return parsed ?? fallback ?? null
  }

  const set = <T>(key: string, value: T): boolean => {
    if (!isBrowser()) return false
    const serialized = safeStringify(value)
    if (!serialized) return false

    try {
      window.localStorage.setItem(buildKey(key), serialized)
      notify(key, value)
      return true
    } catch (error) {
      // Handle QuotaExceededError and other storage errors
      if (error instanceof Error && error.name === 'QuotaExceededError') {
        console.error('[storage] localStorage quota exceeded', {
          key: buildKey(key),
          attemptedSize: serialized.length * 2, // UTF-16 bytes
          namespace,
        })
      } else {
        console.error('[storage] Failed to write to localStorage', error)
      }
      return false
    }
  }

  const remove = (key: string): boolean => {
    if (!isBrowser()) return false
    try {
      window.localStorage.removeItem(buildKey(key))
      notify(key, null)
      return true
    } catch (error) {
      console.error('[storage] Failed to remove from localStorage', error)
      return false
    }
  }

  const clear = (): boolean => {
    if (!isBrowser()) return false
    const prefix = `${namespace}:`
    const keysToRemove: string[] = []

    try {
      for (let index = 0; index < window.localStorage.length; index += 1) {
        const key = window.localStorage.key(index)
        if (key?.startsWith(prefix)) {
          keysToRemove.push(key)
        }
      }

      keysToRemove.forEach((fullKey) => {
        window.localStorage.removeItem(fullKey)
        notify(fullKey.replace(prefix, ''), null)
      })
      return true
    } catch (error) {
      console.error('[storage] Failed to clear localStorage', error)
      return false
    }
  }

  const subscribe = <T>(key: string, listener: Subscriber<T>) => {
    const namespacedKey = buildKey(key)
    if (!subscribers.has(namespacedKey)) {
      subscribers.set(namespacedKey, new Set())
    }
    subscribers.get(namespacedKey)?.add(listener as Subscriber<unknown>)

    return () => subscribers.get(namespacedKey)?.delete(listener as Subscriber<unknown>)
  }

  const getAllKeys = (): string[] => {
    if (!isBrowser()) return []
    const prefix = `${namespace}:`
    const keys: string[] = []

    for (let i = 0; i < window.localStorage.length; i++) {
      const key = window.localStorage.key(i)
      if (key?.startsWith(prefix)) {
        keys.push(key.replace(prefix, ''))
      }
    }

    return keys
  }

  const exportData = (): Record<string, unknown> => {
    if (!isBrowser()) return {}
    const prefix = `${namespace}:`
    const data: Record<string, unknown> = {}

    for (let i = 0; i < window.localStorage.length; i++) {
      const key = window.localStorage.key(i)
      if (key?.startsWith(prefix)) {
        const shortKey = key.replace(prefix, '')
        const value = window.localStorage.getItem(key)
        data[shortKey] = safeParse(value)
      }
    }

    return data
  }

  const getSize = (): number => {
    if (!isBrowser()) return 0
    let size = 0
    const prefix = `${namespace}:`

    for (let i = 0; i < window.localStorage.length; i++) {
      const key = window.localStorage.key(i)
      if (key?.startsWith(prefix)) {
        const value = window.localStorage.getItem(key)
        size += (key.length + (value?.length || 0)) * 2 // UTF-16 chars = 2 bytes each
      }
    }

    return size
  }

  return {
    namespace,
    get,
    set,
    remove,
    clear,
    subscribe,
    getAllKeys,
    exportData,
    getSize,
  }
}
