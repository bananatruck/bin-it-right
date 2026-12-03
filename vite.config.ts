/// <reference types="vitest/config" />
import { createHash } from 'node:crypto'
import { readFileSync, readdirSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { fileURLToPath, URL } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// The commit the dataset is built from: GitHub Actions provides it; locally, ask git.
const datasetCommit = process.env.GITHUB_SHA ?? execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim()

// GitHub Pages serves the site from /bin-it-right/.
export default defineConfig({
  base: process.env.BASE_PATH ?? '/bin-it-right/',
  plugins: [react(), tailwindcss(), {
    name: 'precache-release',
    generateBundle: {
      order: 'post',
      handler(_options, bundle) {
        const template = readFileSync(new URL('./public/sw.js', import.meta.url), 'utf8')
        const hash = createHash('sha256').update(datasetCommit).update(template)
        for (const name of Object.keys(bundle).sort()) {
          const output = bundle[name]
          if (output !== undefined) hash.update(name).update(output.type === 'chunk' ? output.code : output.source)
        }
        // The release is everything the offline app needs, the files of public/ included: index.html
        // links favicon.svg and manifest.webmanifest. They deploy together with the rest of dist, and if
        // any request fails the install fails as a whole and the previous worker stays (public/sw.js).
        const release = {
          version: hash.digest('hex'),
          urls: ['./', ...Object.keys(bundle).map((name) => `./${name}`),
            ...readdirSync(new URL('./public/', import.meta.url)).filter((name) => name !== 'sw.js').map((name) => `./${name}`)],
        }
        this.emitFile({
          type: 'asset', fileName: 'sw.js',
          source: template.replace('/* BUILD_RELEASE */ null', JSON.stringify(release)),
        })
      },
    },
  }],
  define: { __DATASET_COMMIT__: JSON.stringify(datasetCommit) },
  build: {
    rolldownOptions: {
      // Two pages: the landing page at the site's root, and the app at app/.
      input: {
        main: fileURLToPath(new URL('./index.html', import.meta.url)),
        app: fileURLToPath(new URL('./app/index.html', import.meta.url)),
      },
      output: {
        // Vendor code changes less often than the app and the rules data, so it caches separately.
        codeSplitting: {
          groups: [
            { name: 'react', test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/ },
            { name: 'motion', test: /node_modules[\\/](motion|motion-dom|motion-utils|framer-motion)[\\/]/ },
            { name: 'vendor', test: /node_modules[\\/]/ },
            // The app's code that both pages use: components, matcher, rules, strings, styles and fonts.
            { name: 'shared', test: /src[\\/](components|data|engine|i18n|lib|styles)[\\/]|src[\\/](fonts\.ts|index\.css)$/ },
          ],
        },
      },
    },
  },
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}', 'scripts/**/*.test.ts'],
  },
})
