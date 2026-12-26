import { expect, test } from '@playwright/test';

test('teaches a stitch and practises it', async ({ page }) => {
	await page.goto('/');
	await page.getByRole('link', { name: 'Learn stitches' }).click();
	await page.getByRole('link', { name: /^Lemon peel/ }).click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Lemon peel');
	await page.getByRole('link', { name: /Practise it/ }).click();
	await page.getByRole('button', { name: 'I did that stitch' }).click();
	await expect(page.getByText('Stitch 2 of 13')).toBeVisible();
	await page.getByRole('link', { name: 'Lemon peel' }).click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Lemon peel');
});

for (const path of [
	'/',
	'/add',
	'/learn',
	'/learn/ball',
	'/learn/ball/practise',
	'/pattern/none',
	'/learn/none'
])
	test(`${path} fits, has a way back and no errors`, async ({ page }) => {
		const errors: string[] = [];
		page.on('pageerror', (e) => errors.push(e.message));
		page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
		await page.goto(path);
		await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
		expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
			true
		);
		if (path !== '/') await expect(page.locator('a[href]').first()).toBeVisible();
		expect(errors).toEqual([]);
	});

test.describe('offline', () => {
	test.use({ serviceWorkers: 'allow' });
	test('opens and keeps working with no connection', async ({ page, context }) => {
		await page.goto('/');
		await page.evaluate(async () => {
			await navigator.serviceWorker.ready;
			if (!navigator.serviceWorker.controller)
				await new Promise((r) => navigator.serviceWorker.addEventListener('controllerchange', r));
		});
		await context.setOffline(true);
		await page.goto('/add');
		await page.getByRole('button', { name: /Toadstool/ }).click();
		await page.getByRole('button', { name: 'Start making' }).click();
		await expect(page.getByText('Stitch 1 of 6')).toBeVisible();
	});
});
