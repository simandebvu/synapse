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

  const set = <T>(key: string, value: T) => {
    if (!isBrowser()) return
    const serialized = safeStringify(value)
    if (!serialized) return

    window.localStorage.setItem(buildKey(key), serialized)
    notify(key, value)
  }

  const remove = (key: string) => {
    if (!isBrowser()) return
    window.localStorage.removeItem(buildKey(key))
    notify(key, null)
  }

  const clear = () => {
    if (!isBrowser()) return
    const prefix = `${namespace}:`
    const keysToRemove: string[] = []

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
  }

  const subscribe = <T>(key: string, listener: Subscriber<T>) => {
    const namespacedKey = buildKey(key)
    if (!subscribers.has(namespacedKey)) {
      subscribers.set(namespacedKey, new Set())
    }
    subscribers.get(namespacedKey)?.add(listener as Subscriber<unknown>)

    return () => subscribers.get(namespacedKey)?.delete(listener as Subscriber<unknown>)
  }

  return {
    namespace,
    get,
    set,
    remove,
    clear,
    subscribe,
  }
}
