// Bin It Right service worker: keeps the app usable offline after the first visit.
// Everything the app needs (code, fonts, the rules dataset) is same-origin and static.
// GitHub Pages serves every project of an account from one origin, so this worker only
// ever touches caches whose names start with its own prefix.
const PREFIX = 'bin-it-right-'
// The production build replaces this marker with its release id and complete asset list.
const RELEASE = /* BUILD_RELEASE */ null
if (RELEASE === null) throw new Error('Missing precache release')
const CACHE = `${PREFIX}${RELEASE.version}`
const SCOPE = self.registration.scope

const inScope = (url) => typeof url === 'string' && url.startsWith(SCOPE)
// Module scripts and fonts are requested with an Origin header, the precached copies without one,
// and servers may answer with "Vary: Origin". The files are static and hashed, so Vary is ignored.
const MATCH = { ignoreVary: true }

// The release's files come from the network: GitHub Pages lets browsers reuse its pages for ten
// minutes, so the default cache mode could store the previous release's page with this release's
// scripts. "reload" skips the HTTP cache on the way to the network and still updates it (Fetch).
self.addEventListener('install', (event) => {
  const requests = RELEASE.urls.map((url) => new Request(url, { cache: 'reload' }))
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(requests)).then(() => self.skipWaiting()),
  )
})

// Activation deletes older releases, including one that a still-open tab was loaded from. That tab
// already has all of its code, because the app loads no code on demand (src/test/sw.test.ts,
// "release switch"); hashed fonts that are the same in both releases stay in this release's cache.
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key.startsWith(PREFIX) && key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  )
})

const SCOPE_PATH = new URL(SCOPE).pathname
// The site has two pages: the landing page at the root and the app at app/.
// Each has its own saved copy, which is what a navigation gets when the network fails.
const savedPageFor = (url) => {
  const path = new URL(url).pathname
  if (path === `${SCOPE_PATH}app/` || path === `${SCOPE_PATH}app/index.html`) return './app/index.html'
  if (path === SCOPE_PATH || path === `${SCOPE_PATH}index.html`) return './index.html'
  return undefined
}
const offlinePageFor = (url) => (new URL(url).pathname.startsWith(`${SCOPE_PATH}app/`) ? './app/index.html' : './index.html')

// Installation stages the complete shell and dependencies before activation deletes older releases.
// A rejected addAll keeps the previous worker active and its complete cache untouched.
// The page sends the files it has already loaded (page, scripts, styles, fonts), so the very first
// visit is enough to work offline. Only files inside this app's scope are cached. addAll stores all
// of them or none, and only then does the saved copy of that page (./index.html or ./app/index.html)
// move to the new version, so an offline page never points at a script that is not cached.
self.addEventListener('message', (event) => {
  const data = event.data
  if (data === null || typeof data !== 'object' || data.type !== 'precache' || !Array.isArray(data.urls)) return
  // These are the copies the page has just loaded, so the default cache mode is right here:
  // fetching them again from the network could pair a newer page with the scripts of this one.
  const urls = data.urls.filter(inScope)
  const page = urls.find((url) => savedPageFor(url) !== undefined)
  event.waitUntil(
    caches.open(CACHE).then(async (cache) => {
      await cache.addAll(urls)
      if (page === undefined) return
      const saved = await cache.match(page, MATCH)
      if (saved !== undefined) await cache.put(savedPageFor(page), saved)
    }),
  )
})

// Network first for pages (so a new deploy shows up), cache first for hashed assets.
// Pages are not stored here: a saved page changes only through the precache message above.
// Only successful asset responses are stored, so an error page is never cached.
self.addEventListener('fetch', (event) => {
  const request = event.request
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return
  if (request.mode === 'navigate') {
    const offlinePage = offlinePageFor(request.url)
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) return response
          return caches.match(offlinePage, MATCH).then((cached) => cached ?? response)
        })
        .catch(() => caches.match(offlinePage, MATCH).then((cached) => cached ?? Response.error())),
    )
    return
  }
  event.respondWith(
    caches.match(request, MATCH).then(
      (cached) =>
        cached ??
        fetch(request).then((response) => {
          if (response.ok) {
            const copy = response.clone()
            // waitUntil keeps the worker alive until the copy is stored; a failed write only loses the update.
            event.waitUntil(caches.open(CACHE).then((cache) => cache.put(request, copy)).catch(() => undefined))
          }
          return response
        }),
    ),
  )
})
