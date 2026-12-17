const cacheName = 'straits-tax-atlas-v11'
const root = new URL(self.registration.scope)
const index = new URL('index.html', root).href
const offlineFiles = [
  index,
  ...['manifest.json', 'icons/atlas-192.png', 'icons/atlas-512.png']
    .map(path => new URL(path, root).href)
]
const files = new Set(offlineFiles)

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName)
    await cache.addAll(offlineFiles.map(url => new Request(url, { cache: 'reload' })))
    await self.skipWaiting()
  })())
})

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys()
    await Promise.all(names.filter(name =>
      name !== cacheName && (name.startsWith('straits-tax-atlas-v') || name === 'tax-v9')
    ).map(name => caches.delete(name)))
    await self.clients.claim()
  })())
})

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return
  const url = new URL(event.request.url)
  if (url.origin !== root.origin) return

  const isCalculator = event.request.mode === 'navigate' &&
    (url.pathname === root.pathname || url.pathname === new URL(index).pathname)
  if (isCalculator) {
    event.respondWith((async () => {
      const cache = await caches.open(cacheName)
      try {
        const response = await fetch(event.request)
        if (response.ok) await cache.put(index, response.clone())
        return response
      } catch {
        return await cache.match(index) ?? Response.error()
      }
    })())
    return
  }

  if (files.has(url.href)) {
    event.respondWith((async () => {
      const cache = await caches.open(cacheName)
      return await cache.match(event.request) ?? fetch(event.request)
    })())
  }
})
