const CACHE_VERSION = 'synapse-cache-v1'
const PRECACHE_ASSETS = ['/', '/index.html']

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_VERSION).then((cache) => cache.addAll(PRECACHE_ASSETS)).then(() => self.skipWaiting())
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.map((key) => {
            if (key !== CACHE_VERSION) {
              return caches.delete(key)
            }
            return undefined
          })
        )
      )
      .then(() => self.clients.claim())
  )
})

self.addEventListener('fetch', (event) => {
  const { request } = event

  if (request.method !== 'GET') {
    return
  }

  const requestURL = new URL(request.url)

  if (requestURL.origin !== self.location.origin) {
    return
  }

  event.respondWith(
    (async () => {
      const cachedResponse = await caches.match(request)
      if (cachedResponse) {
        return cachedResponse
      }

      try {
        const networkResponse = await fetch(request)

        if (
          networkResponse &&
          networkResponse.status === 200 &&
          networkResponse.type === 'basic'
        ) {
          const cache = await caches.open(CACHE_VERSION)
          cache.put(request, networkResponse.clone())
        }

        return networkResponse
      } catch (error) {
        if (request.mode === 'navigate') {
          const fallback = await caches.match('/')
          if (fallback) {
            return fallback
          }
        }
        throw error
      }
    })()
  )
})
