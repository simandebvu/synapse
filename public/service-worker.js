const CACHE_VERSION = 'synapse-cache-v2'
const PRECACHE_ASSETS = ['/']
const ASSET_PATTERN =
  /\.(?:js|css|woff2?|ttf|otf|png|jpg|jpeg|gif|svg|webp|ico|json|txt)$/i

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_VERSION)
      .then((cache) => cache.addAll(PRECACHE_ASSETS))
      .then(() => self.skipWaiting()),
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
          }),
        ),
      )
      .then(() => self.clients.claim()),
  )
})

const isHtmlRequest = (request) => {
  if (request.mode === 'navigate') return true
  if (request.destination === 'document') return true
  const acceptHeader = request.headers.get('accept') || ''
  return acceptHeader.includes('text/html')
}

const shouldHandleAsset = (requestURL, request) => {
  if (ASSET_PATTERN.test(requestURL.pathname)) {
    return true
  }
  return ['script', 'style', 'font', 'image'].includes(request.destination)
}

const cacheNetworkFirst = async (request) => {
  const cache = await caches.open(CACHE_VERSION)

  try {
    const networkResponse = await fetch(request)

    if (
      networkResponse &&
      networkResponse.status === 200 &&
      (networkResponse.type === 'basic' || networkResponse.type === 'cors')
    ) {
      cache.put(request, networkResponse.clone())
    }

    return networkResponse
  } catch (error) {
    const cachedResponse = await cache.match(request)
    if (cachedResponse) {
      return cachedResponse
    }
    throw error
  }
}

const networkFirstHtml = async (request) => {
  const cache = await caches.open(CACHE_VERSION)

  try {
    const response = await fetch(request)

    if (response && response.status === 200) {
      cache.put(request, response.clone())
    }

    return response
  } catch (error) {
    const cachedResponse = await cache.match(request)
    if (cachedResponse) {
      return cachedResponse
    }

    const fallback = await cache.match('/')
    if (fallback) {
      return fallback
    }

    throw error
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event

  if (request.method !== 'GET') {
    return
  }

  const requestURL = new URL(request.url)

  if (requestURL.origin !== self.location.origin) {
    return
  }

  if (isHtmlRequest(request)) {
    event.respondWith(networkFirstHtml(request))
    return
  }

  if (shouldHandleAsset(requestURL, request)) {
    event.respondWith(cacheNetworkFirst(request))
  }
})
