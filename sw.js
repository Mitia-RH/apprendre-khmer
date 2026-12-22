// Increment the version when changing precached resources.
const prefix = 'sousdei-' + self.registration.scope
const version = prefix + 'v1'
const root = new URL('./', self.registration.scope).href
const assets = ['index.html','manifest.webmanifest','icon-192.png','icon-512.png','icon-180.png'].map(file => root + file)
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(version)
    await cache.addAll(assets.map(url => new Request(url, {cache:'reload'})))
    await self.skipWaiting()
  })())
})
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys()
    await Promise.all(names.filter(n => n.startsWith(prefix) && n !== version).map(n => caches.delete(n)))
    await self.clients.claim()
  })())
})
self.addEventListener('fetch', event => {
  const request = event.request
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  url.search = ''
  const key = url.href === root ? assets[0] : url.href
  if (!assets.includes(key)) return
  event.respondWith((async () => {
    const cache = await caches.open(version)
    if (key !== assets[0]) return (await cache.match(key)) || fetch(request)
    try {
      const response = await fetch(request)
      if (response.ok && response.headers.get('content-type')?.includes('text/html')) {
        await cache.put(key,response.clone()).catch(() => {})
        return response
      }
      return (await cache.match(key)) || response
    } catch (error) {
      const saved = await cache.match(key)
      if (saved) return saved
      throw error
    }
  })())
})
