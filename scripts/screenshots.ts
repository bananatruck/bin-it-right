// Captures README screenshots of a running build in headless Chromium: the landing page at the site's root
// and the app at app/.
// Usage: pnpm build && pnpm preview --port 4791 &   then   pnpm screenshots [baseUrl]   (the site's root)
// Needs a Chromium binary: `pnpm exec playwright-core install chromium`, or set CHROMIUM_PATH (see find-chromium.ts).

import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { chromium, type Page } from 'playwright-core'
import { findChromium } from './find-chromium.ts'

const baseUrl = process.argv[2] ?? 'http://localhost:4791/bin-it-right/'
const outDir = join(import.meta.dirname, '..', 'docs', 'screenshots')

async function search(page: Page, query: string): Promise<void> {
  const input = page.locator('#search')
  await input.fill(query)
  await input.press('Enter')
  await page.locator('.result').first().waitFor()
  await page.waitForTimeout(900)
}

async function main(): Promise<void> {
  mkdirSync(outDir, { recursive: true })
  const browser = await chromium.launch({ executablePath: findChromium() })
  const shots: Array<{ name: string; width: number; height: number; locale?: string; landing?: boolean; dark?: boolean; run: (page: Page) => Promise<void>; full?: boolean }> = [
    // Under reduced motion the landing page's hero is the still of the answered pizza box sample.
    { name: 'desktop-landing', width: 1440, height: 900, landing: true, run: () => Promise.resolve() },
    { name: 'desktop-landing-dark', width: 1440, height: 900, landing: true, dark: true, run: () => Promise.resolve() },
    { name: 'phone-landing', width: 390, height: 844, landing: true, run: () => Promise.resolve() },
    { name: 'phone-home', width: 390, height: 844, run: () => Promise.resolve() },
    { name: 'phone-answer-pizza-box', width: 390, height: 844, run: (page) => search(page, 'greasy pizza box').then(() => page.getByRole('button', { name: /pizza box/i }).first().click()).then(() => page.waitForTimeout(900)), full: true },
    { name: 'phone-did-you-mean-battery', width: 390, height: 844, run: (page) => search(page, 'battery'), full: true },
    { name: 'phone-no-rule', width: 390, height: 844, run: (page) => search(page, 'aluminum foil'), full: true },
    { name: 'phone-spanish-answer', width: 390, height: 844, locale: 'es', run: (page) => search(page, 'bolsa de plástico'), full: true },
    { name: 'desktop-home', width: 1440, height: 900, run: () => Promise.resolve() },
    { name: 'desktop-answer', width: 1440, height: 900, run: (page) => search(page, 'glass jar') },
    { name: 'desktop-hazardous', width: 1440, height: 900, run: (page) => search(page, 'paint') },
  ]
  for (const shot of shots) {
    const context = await browser.newContext({
      viewport: { width: shot.width, height: shot.height },
      deviceScaleFactor: 2,
      locale: shot.locale ?? 'en-US',
      // Reduced motion shows the answer without its reveal, so captures are stable.
      reducedMotion: 'reduce',
      colorScheme: shot.dark === true ? 'dark' : 'light',
    })
    const page = await context.newPage()
    await page.goto(shot.landing === true ? baseUrl : new URL('app/', baseUrl).href, { waitUntil: 'networkidle' })
    await page.evaluate('document.fonts.ready')
    await shot.run(page)
    const path = join(outDir, `${shot.name}.png`)
    await page.screenshot({ path, fullPage: shot.full ?? false })
    console.log(`saved ${path}`)
    await context.close()
  }
  await browser.close()
}

await main()
