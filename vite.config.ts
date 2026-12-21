import { existsSync, readFileSync } from 'node:fs'
import { defineConfig } from 'vitest/config'
import { preloadScript, worldFiles } from './src/preload'

const MANIFEST = 'public/world/manifest.json'
export default defineConfig({
  base: './',
  build: { target: 'es2022', chunkSizeWarningLimit: 1200 },
  plugins: [{ name: 'preload-world', transformIndexHtml: html => existsSync(MANIFEST) ? html.replace('</title>', '</title>\n' + preloadScript(worldFiles(JSON.parse(readFileSync(MANIFEST, 'utf8'))))) : html }],
  test: { include: ['tests/**/*.test.ts'], environment: 'happy-dom', testTimeout: 60_000 },
})
