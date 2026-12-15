import { defineConfig } from '@playwright/test'
const gpu = process.env.SOFTWARE_GL ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : ['--use-angle=gl', '--ignore-gpu-blocklist']
export default defineConfig({
  testDir: 'e2e', timeout: 180_000, workers: 1, retries: 0, reporter: 'list',
  use: { baseURL: 'http://localhost:4173', viewport: { width: 1280, height: 720 }, launchOptions: { args: [...gpu, '--autoplay-policy=no-user-gesture-required'], env: { ...process.env as Record<string, string>, GALLIUM_DRIVER: 'd3d12' } } },
  webServer: { command: 'npm run build && npm run preview', url: 'http://localhost:4173', reuseExistingServer: false, timeout: 120_000 },
})
