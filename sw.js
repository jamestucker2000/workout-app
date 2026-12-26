const CACHE = 'workout-b0868541b1c5'
const FILES = ["./","./assets/index-CoG8E36F.js","./assets/index-UrOQNV7D.css","./icon-180.png","./icon-192.png","./icon-512.png","./manifest.webmanifest"]

self.addEventListener('install', (e) => {
  // cache: 'reload' skips the browser's own cache, so an update never mixes old and new files
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()))
})
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith('workout-') && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()))
})
self.addEventListener('fetch', (e) => {
  const { request } = e
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return
  if (request.mode === 'navigate') {
    // Newest page when online, saved page when offline or slow
    e.respondWith(new Promise((done) => {
      const saved = () => caches.match('./', { ignoreSearch: true, ignoreVary: true })
      const slow = setTimeout(() => saved().then((r) => r && done(r)), 2500)
      fetch(request).then((r) => { clearTimeout(slow); r.ok ? done(r) : saved().then((s) => done(s || r)) })
        .catch(() => { clearTimeout(slow); saved().then((r) => done(r || Response.error())) })
    }))
    return
  }
  e.respondWith(caches.match(request, { ignoreSearch: true, ignoreVary: true }).then((r) => r || fetch(request)))
})
