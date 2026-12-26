import { defineConfig, devices } from '@playwright/test';
import { existsSync } from 'node:fs';

// Cloud sandboxes have a Chromium installed already; anywhere else uses Playwright's own.
const sandbox = '/opt/pw-browsers/chromium';
const PORT = 8787;

export default defineConfig({
	testDir: 'e2e',
	testMatch: '**/*.e2e.ts',
	fullyParallel: true,
	forbidOnly: !!process.env.CI,
	retries: process.env.CI ? 1 : 0,
	reporter: process.env.CI ? 'github' : 'list',
	use: {
		baseURL: `http://localhost:${PORT}`,
		reducedMotion: 'reduce',
		serviceWorkers: 'block',
		launchOptions: { executablePath: existsSync(sandbox) ? sandbox : undefined },
		trace: process.env.CI ? 'on-first-retry' : 'retain-on-failure'
	},
	projects: [
		{ name: 'phone', use: { ...devices['Pixel 7'] } },
		{ name: 'laptop', use: { ...devices['Desktop Chrome'] } }
	],
	webServer: {
		command: `npx wrangler dev --local --port ${PORT}`,
		url: `http://localhost:${PORT}`,
		reuseExistingServer: !process.env.CI
	}
});
