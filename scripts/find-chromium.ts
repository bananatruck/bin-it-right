import { existsSync, readdirSync } from 'node:fs'
import { chromium } from 'playwright-core'

interface Lookup {
  env?: Record<string, string | undefined>
  exists?: (path: string) => boolean
  list?: (dir: string) => string[]
  /** Playwright's own Chromium path for this platform and its pinned revision. */
  bundled?: () => string
}

// The browser scripts' Chromium, on Linux, macOS and Windows:
// 1. CHROMIUM_PATH, which must exist when it is set;
// 2. the Chromium that `pnpm exec playwright-core install chromium` installs for this platform;
// 3. the same layout in another installed revision of Playwright's browser cache, newest first.
// Playwright knows each platform's cache folder and executable layout, so none is spelled out here.
export function findChromium({
  env = process.env,
  exists = existsSync,
  list = (dir) => readdirSync(dir),
  bundled = () => chromium.executablePath(),
}: Lookup = {}): string {
  const fromEnv = env.CHROMIUM_PATH
  if (fromEnv !== undefined && fromEnv !== '') {
    if (exists(fromEnv)) return fromEnv
    throw new Error(`CHROMIUM_PATH is ${fromEnv}, which does not exist`)
  }
  const own = bundled()
  if (exists(own)) return own
  const parts = /^(?<root>.*[\\/])chromium-\d+(?<rest>[\\/].*)$/u.exec(own)?.groups
  if (parts?.root !== undefined && parts.rest !== undefined) {
    let installed: string[] = []
    try {
      installed = list(parts.root)
    } catch {
      // No browser cache yet.
    }
    const revisions = installed
      .map((name) => /^chromium-(\d+)$/u.exec(name)?.[1])
      .filter((revision) => revision !== undefined)
      .map(Number)
      .sort((a, b) => b - a)
    for (const revision of revisions) {
      const candidate = `${parts.root}chromium-${String(revision)}${parts.rest}`
      if (exists(candidate)) return candidate
    }
  }
  throw new Error('No Chromium found. Run `pnpm exec playwright-core install chromium`, or set CHROMIUM_PATH to a Chromium executable.')
}
