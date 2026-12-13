import { defineConfig } from '@playwright/test'

const baseURL = 'http://127.0.0.1:5187'
export default defineConfig({
  webServer: { command: 'npm run dev -- --host 127.0.0.1 --port 5187 --strictPort', url: baseURL },
  use: { baseURL, channel: 'chrome' },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1366, height: 768 } } },
    { name: 'mobile', use: { viewport: { width: 360, height: 740 } } }
  ]
})
