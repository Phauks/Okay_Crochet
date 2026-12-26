import { expect, test } from '@playwright/test';

test('teaches a stitch and practises it', async ({ page }) => {
	await page.goto('/');
	await page.getByRole('link', { name: 'Learn', exact: true }).click();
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
		const nav = page.getByRole('navigation', { name: 'Main' });
		for (const name of ['Patterns', 'Add', 'Learn'])
			await expect(nav.getByRole('link', { name, exact: true })).toBeInViewport({ ratio: 1 });
		expect(errors).toEqual([]);
	});

test('the tabs lead everywhere, and back to what you were making', async ({ page }) => {
	await page.goto('/add');
	await page.getByRole('button', { name: /Toadstool/ }).click();
	await page.getByRole('button', { name: 'Start making' }).click();
	await page.getByRole('button', { name: 'I did that stitch' }).click();
	const nav = page.getByRole('navigation', { name: 'Main' });
	await nav.getByRole('link', { name: 'Learn' }).click();
	await expect(page).toHaveURL(/learn$/);
	await nav.getByRole('link', { name: 'Making' }).click();
	await expect(page.getByText('Stitch 2 of 6')).toBeVisible();
	await expect(nav.getByRole('link', { name: 'Making' })).toHaveAttribute('aria-current', 'page');
	await nav.getByRole('link', { name: 'Patterns' }).click();
	await expect(page.getByRole('link', { name: /Toadstool|Cap/ })).toBeVisible();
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
