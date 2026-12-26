import { existsSync } from 'node:fs'
import { defineConfig } from '@playwright/test'

const chromium = '/opt/pw-browsers/chromium'

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  workers: process.env.CI ? 2 : 3,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['github']] : 'list',
  timeout: 90_000,
  use: {
    baseURL: 'http://localhost:4174/',
    hasTouch: true,
    isMobile: true,
    locale: 'fr-FR',
    timezoneId: 'Europe/Paris',
    trace: 'off',
    actionTimeout: 15_000,
    launchOptions: { args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'], ...(existsSync(chromium) && { executablePath: chromium }) },
  },
  projects: [
    { name: 'paysage', use: { viewport: { width: 844, height: 390 } }, testIgnore: /portrait/ },
    { name: 'portrait', use: { viewport: { width: 390, height: 844 } }, testMatch: /portrait/ },
  ],
  webServer: { command: 'npm run apercu', url: 'http://localhost:4174/', reuseExistingServer: !process.env.CI },
})
