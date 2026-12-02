// @vitest-environment node
import { readdirSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { describe, expect, it } from 'vitest'
import { isMain } from './is-main.ts'

describe('script entrypoints', () => {
  it('runs a directly invoked script when import.meta.main is unavailable', () => {
    const url = pathToFileURL(resolve('scripts/fetch-sources.ts')).href
    expect(isMain({ url }, 'scripts/fetch-sources.ts')).toBe(true)
    expect(isMain({ url }, resolve('scripts/fetch-sources.ts'))).toBe(true)
  })

  it('keeps imported helpers safe and handles a process without an entrypoint', () => {
    const url = pathToFileURL(resolve('scripts/record-demo.ts')).href
    expect(isMain({ url }, 'scripts/record-demo.test.ts')).toBe(false)
    expect(isMain({ url }, '')).toBe(false)
  })
})

// package.json allows Node 24.0, and import.meta.main only exists from Node 24.2, where it is
// simply undefined before: a script guarded by it would exit without doing anything.
describe('script entrypoint guards', () => {
  it('never rely on import.meta.main', () => {
    const scripts = readdirSync('scripts').filter((name) => name.endsWith('.ts') && !name.endsWith('.test.ts'))
    expect(scripts.length).toBeGreaterThan(0)
    for (const name of scripts) {
      expect(readFileSync(resolve('scripts', name), 'utf8'), name).not.toMatch(/^(?!\s*\/\/).*import\.meta\.main/mu)
    }
  })
})
