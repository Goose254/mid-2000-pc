import { defineConfig, devices } from '@playwright/test';

/**
 * Tests de bout en bout : la version de production du site dans un vrai
 * navigateur. Lancer `npm run test:e2e` (le site est construit d'abord).
 */
const PORT = 4173;

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  workers: '100%',
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  // Sur la CI, chaque échec devient une annotation, lisible sans ouvrir le journal.
  reporter: process.env.CI ? [['github'], ['line']] : 'list',
  // Les machines de la CI sont plusieurs fois plus lentes qu'un poste de travail.
  timeout: process.env.CI ? 60_000 : 20_000,
  expect: { timeout: process.env.CI ? 15_000 : 5_000 },
  use: {
    actionTimeout: process.env.CI ? 15_000 : 5_000,
    ...devices['Desktop Chrome'],
    baseURL: `http://127.0.0.1:${PORT}`,
    viewport: { width: 1280, height: 800 },
    locale: 'fr-FR',
    trace: 'on-first-retry',
  },
  webServer: {
    command: `npm run build && npm run preview -- --port ${PORT} --strictPort --host 127.0.0.1`,
    url: `http://127.0.0.1:${PORT}`,
    reuseExistingServer: !process.env.CI,
  },
});
