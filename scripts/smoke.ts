// Browser smoke test of a build. The landing page: it renders, its hero walkthrough runs and pauses, it is a
// still under reduced motion, and its "Open the app" link reaches the app. The app (at app/): quick searches
// in a row, Spanish, console and network, offline after one visit.
// Usage: pnpm smoke [url]      (the site's root; default: the live site; also works with `pnpm build && pnpm preview`)
// It types each query right after the previous answer, as a person would. This caught a bug where the search
// box ignored typing while the previous query's vanish animation played, so each answer lagged one query behind.

import { isMain } from './is-main.ts'
import { chromium, type Browser, type Page } from 'playwright-core'
import { findChromium } from './find-chromium.ts'

const url = process.argv[2] ?? 'https://bananatruck.github.io/bin-it-right/'

async function ask(page: Page, query: string): Promise<string> {
  const input = page.locator('#search')
  await input.fill(query)
  await input.press('Enter')
  await page.waitForTimeout(700)
  return page.getByRole('status').innerText()
}

const expectations: Array<[string, string]> = [
  ['pizza box', 'Food-soiled paper (napkins, paper towels, pizza boxes): Green organics cart'],
  ['battery', 'No exact match for "battery". 2 suggestions.'],
  ['aluminum foil', 'No official rule found in this app for "aluminum foil"'],
  ['gasoline', 'Gasoline: Household hazardous waste drop-off'],
]

// The landing page's own checks, in a separate browser context with reduced motion.
async function stillUnderReducedMotion(browser: Browser, problems: string[]): Promise<void> {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
  try {
    const page = await context.newPage()
    await page.goto(url, { waitUntil: 'networkidle' })
    if (await page.locator('[data-testid="hero-product"] [data-still="true"]').count() !== 1) problems.push('reduced motion: the hero is not a still')
    if (await page.locator('.painted__pause').count() !== 0) problems.push('reduced motion: the hero still shows a pause control')
    const answer = await page.locator('[data-testid="hero-product"] .slab__title').innerText()
    if (!answer.includes('Green organics cart')) problems.push(`reduced motion: the hero still shows "${answer}"`)
  } finally {
    await context.close()
  }
}

async function walkthroughRunsAndPauses(page: Page, problems: string[]): Promise<void> {
  const heading = await page.getByRole('heading', { level: 1 }).innerText()
  if (!heading.includes('Long Beach cart')) problems.push(`landing headline reads "${heading}"`)
  const state = () => page.locator('[data-testid="hero-product"] .demo').getAttribute('data-state')
  const typed = () => page.locator('[data-testid="hero-product"] .demo__field').innerText()
  const seen = new Set<string>()
  for (let i = 0; i < 20 && !(seen.has('typing') && seen.has('answered')); i++) {
    seen.add((await state()) ?? '')
    await page.waitForTimeout(500)
  }
  if (!seen.has('typing') || !seen.has('answered')) problems.push(`hero walkthrough did not run (states seen: ${[...seen].join(', ')})`)
  await page.getByRole('button', { name: 'Pause the walkthrough' }).click()
  const before = `${String(await state())} ${await typed()}`
  await page.waitForTimeout(2500)
  const after = `${String(await state())} ${await typed()}`
  if (before !== after) problems.push(`hero walkthrough kept moving while paused: "${before}" then "${after}"`)
  await page.getByRole('button', { name: 'Play the walkthrough' }).click()
}

export async function main(): Promise<void> {
  const browser = await chromium.launch({ executablePath: findChromium() })
  const problems: string[] = []
  try {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 } })
    const page = await context.newPage()
    page.on('pageerror', (error) => problems.push(`page error: ${error.message}`))
    page.on('console', (message) => {
      if (message.type() === 'error' || message.type() === 'warning') problems.push(`console ${message.type()}: ${message.text()}`)
    })
    page.on('requestfailed', (request) => problems.push(`failed request: ${request.url()}`))
    await page.goto(url, { waitUntil: 'networkidle' })
    await walkthroughRunsAndPauses(page, problems)
    await page.getByRole('link', { name: 'Open the app' }).first().click()
    await page.locator('#search').waitFor({ timeout: 10_000 })
    if (!page.url().endsWith('/app/')) problems.push(`"Open the app" went to ${page.url()}`)

    for (const [query, expected] of expectations) {
      const status = await ask(page, query)
      if (status !== expected) problems.push(`"${query}" announced "${status}", expected "${expected}"`)
    }
    await page.getByRole('button', { name: 'Español' }).click()
    const spanish = await ask(page, 'café molido')
    if (spanish !== 'Coffee grounds: Orgánicos') problems.push(`"café molido" announced "${spanish}"`)

    const ready = await page.evaluate(
      'Promise.race([navigator.serviceWorker.ready.then(() => true), new Promise((resolve) => setTimeout(() => resolve(false), 20000))])',
    )
    if (!ready) throw new Error('Service worker was not ready within 20 seconds')
    await page.waitForTimeout(3000)
    await context.setOffline(true)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.locator('#search').waitFor({ timeout: 10_000 })
    const offline = await ask(page, 'colchón')
    if (!offline.endsWith('24/7 mattress drop-off')) problems.push(`offline "colchón" announced "${offline}"`)
    await page.goto(url, { waitUntil: 'domcontentloaded' })
    await page.getByRole('heading', { level: 1 }).waitFor({ timeout: 10_000 })
    await context.setOffline(false)
    await stillUnderReducedMotion(browser, problems)
  } catch (error) {
    problems.push(error instanceof Error ? error.message : String(error))
  } finally {
    await browser.close()
  }

  if (problems.length > 0) {
    console.error(problems.join('\n'))
    process.exitCode = 1
  } else {
    console.log(`smoke passed: ${String(expectations.length + 10)} checks on ${url} and ${url}app/`)
  }
}

if (isMain(import.meta)) await main()
