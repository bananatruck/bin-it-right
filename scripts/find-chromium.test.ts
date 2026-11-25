// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { findChromium } from './find-chromium.ts'

const linux = '/home/u/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome'
const mac = '/Users/u/Library/Caches/ms-playwright/chromium-1255/chrome-mac/Chromium.app/Contents/MacOS/Chromium'
const windows = 'C:\\Users\\u\\AppData\\Local\\ms-playwright\\chromium-1255\\chrome-win\\chrome.exe'

function lookup(env: Record<string, string>, files: string[], bundled: string, dirs: Record<string, string[]> = {}) {
  return findChromium({
    env,
    exists: (path) => files.includes(path),
    list: (dir) => {
      const entries = dirs[dir]
      if (entries === undefined) throw Object.assign(new Error(`ENOENT: ${dir}`), { code: 'ENOENT' })
      return entries
    },
    bundled: () => bundled,
  })
}

describe('findChromium', () => {
  it.each([
    ['CHROMIUM_PATH when it exists', { CHROMIUM_PATH: '/opt/chromium' }, ['/opt/chromium', linux], linux, '/opt/chromium'],
    ["Playwright's own path on Linux", {}, [linux], linux, linux],
    ["Playwright's own path on macOS", {}, [mac], mac, mac],
    ["Playwright's own path on Windows", {}, [windows], windows, windows],
  ])('uses %s', (_name, env, files, bundled, expected) => {
    expect(lookup(env, files, bundled)).toBe(expected)
  })

  it.each([
    ['Linux', linux, '/home/u/.cache/ms-playwright/', '/'],
    ['macOS', mac, '/Users/u/Library/Caches/ms-playwright/', '/'],
    ['Windows', windows, 'C:\\Users\\u\\AppData\\Local\\ms-playwright\\', '\\'],
  ])('uses the newest other installed revision with the same layout on %s', (_name, bundled, root, separator) => {
    const older = bundled.replace('chromium-1255', 'chromium-1248')
    const oldest = bundled.replace('chromium-1255', 'chromium-999')
    expect(lookup({}, [older, oldest], bundled, { [root]: ['chromium-999', 'chromium-1248', 'chromium_headless_shell-1248', 'ffmpeg-1013'] }))
      .toBe(older)
    expect(older.startsWith(`${root}chromium-1248${separator}`)).toBe(true)
  })

  it('reports a CHROMIUM_PATH that does not exist instead of looking elsewhere', () => {
    expect(() => lookup({ CHROMIUM_PATH: '/nowhere/chrome' }, [linux], linux)).toThrow('CHROMIUM_PATH is /nowhere/chrome, which does not exist')
  })

  it('explains how to install Chromium when there is no browser cache at all', () => {
    expect(() => lookup({}, [], linux)).toThrow('No Chromium found. Run `pnpm exec playwright-core install chromium`, or set CHROMIUM_PATH')
  })
})
