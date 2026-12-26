import { expect, test } from '@playwright/test';
import { copyFileSync, existsSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// Chromium plays this file as if a camera were pointed at the page. One JPEG is a one-frame film.
const dir = join(tmpdir(), 'okay-crochet-e2e');
mkdirSync(dir, { recursive: true });
const film = join(dir, 'page.mjpeg');
if (!existsSync(film)) copyFileSync('e2e/page.jpg', film);
const sandbox = '/opt/pw-browsers/chromium';

test.use({
	permissions: ['camera'],
	launchOptions: {
		executablePath: existsSync(sandbox) ? sandbox : undefined,
		args: [
			'--use-fake-ui-for-media-stream',
			'--use-fake-device-for-media-stream',
			`--use-file-for-fake-video-capture=${film}`
		]
	}
});

test('takes a photo of a page and reads it', async ({ page }) => {
	test.setTimeout(90_000);
	await page.goto('/add');
	await page.getByRole('button', { name: 'Take photos' }).click();
	await expect(page.getByText('That looks good. Take it.')).toBeVisible();
	await page.getByRole('button', { name: 'Take the photo' }).click();
	await expect(page.getByText('That looks clear enough to read.')).toBeVisible();
	await page.getByRole('button', { name: 'Add another page' }).click();
	await expect(page.getByText('1 page so far')).toBeVisible();
	await page.getByRole('button', { name: 'Read 1 page' }).click();
	await expect(page).toHaveURL(/\/pattern\//, { timeout: 60_000 });
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Every stitch count adds up');
});

test('going back closes the camera and turns it off', async ({ page }) => {
	await page.goto('/add');
	await page.getByRole('button', { name: 'Take photos' }).click();
	const video = page.locator('video');
	await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.videoWidth)).toBeGreaterThan(0);
	const live = await video.evaluateHandle((v: HTMLVideoElement) => v.srcObject as MediaStream);
	await page.goBack();
	await expect(video).toHaveCount(0);
	await expect(page).toHaveURL(/\/add$/);
	expect(await live.evaluate((s) => s.getTracks().every((t) => t.readyState === 'ended'))).toBe(
		true
	);
});
