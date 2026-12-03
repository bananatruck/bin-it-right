// @vitest-environment node
// Runs public/sw.js against in-memory fakes of the service-worker globals.
import { readFileSync, readdirSync } from 'node:fs'
import { join, sep } from 'node:path'
import { runInNewContext } from 'node:vm'
import ts from 'typescript'

type Handler = (event: Record<string, unknown>) => void

const defaultRelease = { version: 'test-release', urls: ['./', './index.html', './assets/index.js', './assets/style.css', './assets/font.woff2'] }

function loadWorker(fetchImpl: (request: Request) => Promise<Response>, release = defaultRelease,
  stores = new Map<string, Map<string, Response>>()) {
  const handlers = new Map<string, Handler>()
  const matchOptions: Array<{ ignoreVary?: boolean } | undefined> = []
  const open = (name: string) => {
    let store = stores.get(name)
    if (store === undefined) {
      store = new Map()
      stores.set(name, store)
    }
    const s = store
    const key = (request: Request | string) => new URL(typeof request === 'string' ? request : request.url, 'https://example.github.io/bin-it-right/').href
    return Promise.resolve({
      put: (request: Request | string, response: Response) => { s.set(key(request), response.clone()); return Promise.resolve() },
      match: (request: Request | string) => Promise.resolve(s.get(key(request))?.clone()),
      // Like Cache.addAll, a string becomes a Request with default options; a Request keeps its own,
      // including its cache mode.
      addAll: async (requests: Array<Request | string>) => {
        const responses = await Promise.all(requests.map((r) => fetchImpl(typeof r === 'string' ? new Request(key(r)) : new Request(key(r), r))))
        if (responses.some((response) => !response.ok)) throw new Error('Precache request failed')
        requests.forEach((r, i) => {
          const response = responses[i]
          if (response !== undefined) s.set(key(r), response)
        })
      },
    })
  }
  const caches = {
    open,
    keys: () => Promise.resolve([...stores.keys()]),
    delete: (name: string) => Promise.resolve(stores.delete(name)),
    match: async (request: Request | string, options?: { ignoreVary?: boolean }) => {
      matchOptions.push(options)
      for (const name of stores.keys()) {
        const hit = await (await open(name)).match(request)
        if (hit !== undefined) return hit
      }
      return undefined
    },
  }
  const self = {
    location: new URL('https://example.github.io/bin-it-right/sw.js'),
    registration: { scope: 'https://example.github.io/bin-it-right/' },
    addEventListener: (type: string, handler: Handler) => { handlers.set(type, handler) },
    skipWaiting: () => Promise.resolve(),
    clients: { claim: () => Promise.resolve() },
  }
  const source = readFileSync(join(import.meta.dirname, '..', '..', 'public', 'sw.js'), 'utf8')
  // In a worker, a relative Request URL resolves against the worker's own location.
  const WorkerRequest = class extends Request {
    constructor(input: RequestInfo | URL, init?: RequestInit) {
      super(typeof input === 'string' ? new URL(input, self.location).href : input, init)
    }
  }
  runInNewContext(source.replace('/* BUILD_RELEASE */ null', JSON.stringify(release)), { self, caches, fetch: fetchImpl, URL, Request: WorkerRequest, Response, Array, Promise })
  const waited: Array<Promise<unknown>> = []
  const fire = async (type: string, extra: Record<string, unknown> = {}) => {
    const waits: Array<Promise<unknown>> = []
    let responded: Promise<Response> | undefined
    handlers.get(type)?.({ ...extra, waitUntil: (p: Promise<unknown>) => { waits.push(p); waited.push(p) }, respondWith: (p: Promise<Response>) => { responded = p } })
    await Promise.all(waits)
    return responded === undefined ? undefined : await responded
  }
  return { stores, open, fire, matchOptions, waited }
}

const navigate = (url: string) => ({ url, method: 'GET', mode: 'navigate', clone: () => navigate(url) }) as unknown as Request

describe('service worker (round 2 review)', () => {
  it('stages every dependency before activation without a page message', async () => {
    let online = true
    const worker = loadWorker((request) => online
      ? Promise.resolve(new Response(`release ${request.url}`))
      : Promise.reject(new Error('offline')))
    await worker.fire('install')
    await worker.fire('activate')
    online = false
    for (const path of defaultRelease.urls) {
      const url = new URL(path, 'https://example.github.io/bin-it-right/').href
      const request = path.includes('assets/') ? new Request(url) : navigate(url)
      expect(await (await worker.fire('fetch', { request }))?.text()).toBe(`release ${path.includes('assets/') ? url : new URL('index.html', url).href}`)
    }
  })

  // GitHub Pages sends max-age=600, so a page fetched with the default cache mode can be the previous
  // release's copy from the HTTP cache. Fetch: "reload" behaves as if there is no HTTP cache on the way
  // to the network, and still updates it.
  it('installs every release file from the network, not a fresh copy in the HTTP cache', async () => {
    const modes: string[] = []
    const worker = loadWorker((request) => {
      modes.push(request.cache)
      return Promise.resolve(new Response(request.cache === 'reload' || request.cache === 'no-store'
        ? `release ${request.url}` : 'previous release from the HTTP cache'))
    })
    await worker.fire('install')
    expect(modes).toHaveLength(defaultRelease.urls.length)
    const cache = await worker.open('bin-it-right-test-release')
    for (const url of defaultRelease.urls) {
      expect(await (await cache.match(url))?.text()).not.toBe('previous release from the HTTP cache')
    }
  })

  it('preserves the previous complete release when a background installation fails', async () => {
    const previous = loadWorker(() => Promise.resolve(new Response('previous release')),
      { version: 'previous', urls: defaultRelease.urls })
    await previous.fire('install')
    await previous.fire('activate')
    const updated = loadWorker((request) => Promise.resolve(request.url.endsWith('style.css')
      ? new Response('missing', { status: 404 }) : new Response('replacement')),
    { version: 'replacement', urls: defaultRelease.urls }, previous.stores)
    await expect(updated.fire('install')).rejects.toThrow('Precache request failed')
    expect([...previous.stores.keys()]).toContain('bin-it-right-previous')
    const cache = await previous.open('bin-it-right-previous')
    for (const url of defaultRelease.urls) {
      expect(await (await cache.match(url))?.text()).toBe('previous release')
    }
  })

  it('leaves caches of other apps on the same origin alone', async () => {
    const worker = loadWorker(() => Promise.resolve(new Response('ok')))
    await worker.open('another-app-cache')
    await worker.open('bin-it-right-v0')
    await worker.fire('install')
    await worker.fire('activate')
    expect([...worker.stores.keys()]).toContain('another-app-cache')
    expect([...worker.stores.keys()]).not.toContain('bin-it-right-v0')
  })

  it('does not replace the saved app page with an error page', async () => {
    let broken = false
    const worker = loadWorker(() => Promise.resolve(broken ? new Response('not found', { status: 404 }) : new Response('saved shell')))
    await worker.fire('install')
    broken = true
    const request = navigate('https://example.github.io/bin-it-right/')
    const event = { request }
    await worker.fire('fetch', event)
    await new Promise((resolve) => setTimeout(resolve, 0))
    const [name] = [...worker.stores.keys()]
    const saved = await (await worker.open(name ?? '')).match('./index.html')
    expect(await saved?.text()).toBe('saved shell')
  })

  it('precaches the files the page already loaded when the page asks it to', async () => {
    const worker = loadWorker(() => Promise.resolve(new Response('ok')))
    await worker.fire('install')
    await worker.fire('message', {
      data: { type: 'precache', urls: ['https://example.github.io/bin-it-right/assets/index.js', 'https://elsewhere.example/x.js'] },
    })
    const [name] = [...worker.stores.keys()]
    const cache = await worker.open(name ?? '')
    expect(await cache.match('https://example.github.io/bin-it-right/assets/index.js')).toBeDefined()
    expect(await cache.match('https://elsewhere.example/x.js')).toBeUndefined()
  })

  it('matches cached assets regardless of Vary, so precached files serve module requests offline', async () => {
    const worker = loadWorker(() => Promise.resolve(new Response('ok')))
    await worker.fire('install')
    const asset = new Request('https://example.github.io/bin-it-right/assets/uncached.js')
    await worker.fire('fetch', { request: asset })
    expect(worker.matchOptions).toContainEqual(expect.objectContaining({ ignoreVary: true }))
  })

  it('keeps the worker alive until each asset cache write finishes', async () => {
    const worker = loadWorker(() => Promise.resolve(new Response('ok')))
    await worker.fire('install')
    const before = worker.waited.length
    await worker.fire('fetch', { request: new Request('https://example.github.io/bin-it-right/assets/new.js') })
    await worker.fire('fetch', { request: navigate('https://example.github.io/bin-it-right/') })
    // The asset is written; the page is not (the saved page changes only through the precache message).
    expect(worker.waited.length - before).toBe(1)
  })

  describe('offline delivery and shell updates (round 3 review)', () => {
    const page = 'https://example.github.io/bin-it-right/'
    const asset = 'https://example.github.io/bin-it-right/assets/index.js'

    it('serves a cached asset and the cached app page when the network fails', async () => {
      let online = true
      const worker = loadWorker(() => (online ? Promise.resolve(new Response('fresh')) : Promise.reject(new Error('offline'))))
      await worker.fire('install')
      await worker.fire('message', { data: { type: 'precache', urls: [page, asset] } })
      online = false
      const script = await worker.fire('fetch', { request: new Request(asset) })
      expect(await script?.text()).toBe('fresh')
      const shell = await worker.fire('fetch', { request: navigate(page) })
      expect(await shell?.text()).toBe('fresh')
    })

    it('keeps the saved shell and assets intact when a precache batch fails', async () => {
      let failing = false
      const worker = loadWorker((request) => Promise.resolve(
        failing && request.url.endsWith('missing.js')
          ? new Response('missing', { status: 404 })
          : new Response(failing ? 'replacement' : 'complete release'),
      ))
      await worker.fire('install')
      await worker.fire('message', { data: { type: 'precache', urls: [page, asset] } })
      failing = true
      await expect(worker.fire('message', { data: {
        type: 'precache', urls: [page, asset, `${asset}/missing.js`],
      } })).rejects.toThrow('Precache request failed')
      const [name] = [...worker.stores.keys()]
      const cache = await worker.open(name ?? '')
      expect(await (await cache.match('./index.html'))?.text()).toBe('complete release')
      expect(await (await cache.match(asset))?.text()).toBe('complete release')
      expect(await cache.match(`${asset}/missing.js`)).toBeUndefined()
    })

    it('does not replace the saved app page on navigation, only once its files are cached', async () => {
      let body = 'old page'
      const worker = loadWorker(() => Promise.resolve(new Response(body)))
      await worker.fire('install')
      body = 'new page'
      await worker.fire('fetch', { request: navigate(page) })
      const [name] = [...worker.stores.keys()]
      const cache = await worker.open(name ?? '')
      expect(await (await cache.match('./index.html'))?.text()).toBe('old page')
      await worker.fire('message', { data: { type: 'precache', urls: [page, asset] } })
      expect(await (await cache.match('./index.html'))?.text()).toBe('new page')
    })
  })

  // The site has two pages: the landing page at the root and the app at app/. Each keeps its own saved copy.
  describe('two pages: the landing page and the app (design pass 2)', () => {
    const landing = 'https://example.github.io/bin-it-right/'
    const app = 'https://example.github.io/bin-it-right/app/'
    const release = { version: 'two-pages', urls: ['./', './index.html', './app/index.html', './assets/index.js'] }
    const byPath = (request: Request) => Promise.resolve(new Response(new URL(request.url).pathname.includes('/app/') ? 'app page' : 'landing page'))

    it('opens the app offline after a first visit to the landing page only', async () => {
      let online = true
      const worker = loadWorker((request) => (online ? byPath(request) : Promise.reject(new Error('offline'))), release)
      await worker.fire('install')
      await worker.fire('message', { data: { type: 'precache', urls: [landing, 'https://example.github.io/bin-it-right/assets/index.js'] } })
      online = false
      expect(await (await worker.fire('fetch', { request: navigate(app) }))?.text()).toBe('app page')
      expect(await (await worker.fire('fetch', { request: navigate(`${app}index.html`) }))?.text()).toBe('app page')
      expect(await (await worker.fire('fetch', { request: navigate(landing) }))?.text()).toBe('landing page')
    })

    it('saves the app page under its own name, never over the landing page', async () => {
      const worker = loadWorker(byPath, release)
      await worker.fire('install')
      await worker.fire('message', { data: { type: 'precache', urls: [app, 'https://example.github.io/bin-it-right/assets/index.js'] } })
      const [name] = [...worker.stores.keys()]
      const cache = await worker.open(name ?? '')
      expect(await (await cache.match('./index.html'))?.text()).toBe('landing page')
      expect(await (await cache.match('./app/index.html'))?.text()).toBe('app page')
    })
  })
})

// Activation deletes the previous release's cache while tabs of that release may still be open.
// That is safe only because a page loads all of its code at startup: a tab never asks for a script
// of its own release after it has loaded. Code split behind import() or React.lazy would break that.
// The source is parsed, so comments, spacing and strings cannot hide or fake an on-demand load.
function onDemandLoads(fileName: string, text: string): string[] {
  const found: string[] = []
  const visit = (node: ts.Node): void => {
    if (ts.isCallExpression(node)) {
      const callee = node.expression
      const isLazy = (ts.isIdentifier(callee) && callee.text === 'lazy')
        || (ts.isPropertyAccessExpression(callee) && callee.name.text === 'lazy')
      if (callee.kind === ts.SyntaxKind.ImportKeyword || isLazy) found.push(node.getText())
    }
    ts.forEachChild(node, visit)
  }
  visit(ts.createSourceFile(fileName, text, ts.ScriptTarget.Latest, true, fileName.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS))
  return found
}

describe('release switch', () => {
  it.each([
    ["import('./Screen')", 1],
    ["import /* chunk */ ('./Screen')", 1],
    ["import(\n  // chunk\n  './Screen')", 1],
    ["lazy(() => Promise.resolve({ default: () => null }))", 1],
    ["React.lazy(() => Promise.resolve({ default: () => null }))", 1],
    ["import { lazy } from 'react'", 0],
    ["const text = 'import(\\'./Screen\\')' // import('./Screen')", 0],
    ["const url = import.meta.env.BASE_URL", 0],
  ])('counts %j as %i on-demand load', (text, count) => {
    expect(onDemandLoads('probe.tsx', text)).toHaveLength(count)
  })

  it('leaves an open tab of the previous release nothing to load on demand', () => {
    const root = join(import.meta.dirname, '..')
    // Every application source file: tests and the src/test directory only run under Vitest.
    const sources = readdirSync(root, { recursive: true, encoding: 'utf8' })
      .filter((name) => /\.(ts|tsx)$/u.test(name) && !/\.test\.(ts|tsx)$/u.test(name) && name.split(sep)[0] !== 'test')
    expect(sources).toContain('main.tsx')
    for (const name of sources) {
      expect(onDemandLoads(name, readFileSync(join(root, name), 'utf8')), name).toEqual([])
    }
  })
})
