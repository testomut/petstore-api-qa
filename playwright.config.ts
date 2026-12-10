import { existsSync } from 'node:fs';
import { defineConfig, type ReporterDescription } from '@playwright/test';

if (existsSync('.env')) process.loadEnvFile('.env');
const value = process.env.PLAYWRIGHT_WORKERS ?? '1';
const workers = Number(value);
if (!/^\d+$/.test(value) || !Number.isInteger(workers) || workers < 1 || workers > 16) {
  throw new Error('PLAYWRIGHT_WORKERS must be an integer from 1 to 16');
}
const reporter: ReporterDescription[] = [
  ['list'],
  ['html', { open: 'never' }],
  ['json', { outputFile: 'test-results/results.json' }],
];
if (process.env.QASE_MODE === 'testops' && process.env.QASE_TESTOPS_API_TOKEN && process.env.QASE_TESTOPS_PROJECT) {
  reporter.push(['playwright-qase-reporter', { debug: false }]);
}

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  reporter,
  workers,
  retries: 0,
  timeout: 20_000,
  use: { baseURL: process.env.PETSTORE_BASE_URL ?? 'http://localhost:8080' },
});
