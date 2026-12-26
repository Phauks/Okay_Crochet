import { expect, test, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';

const BEAR =
	'Little Bear\n\nHead\nRnd 1: 6 sc in MR (6)\nRnd 2: inc x 6 (12)\nRnd 3: (1 sc, inc) x 6 (18)';

async function paste(page: Page, text: string) {
	await page.goto('/add');
	await page.getByLabel('Pattern text').fill(text);
	await page.getByRole('button', { name: 'Read it' }).click();
	await expect(page).toHaveURL(/\/pattern\//);
}

test('keeps a pattern, its corrections and your place', async ({ page }) => {
	await paste(page, BEAR.replace('(1 sc, inc)', '(3 sc, inc)'));
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('1 line needs a look');
	const line = page.getByLabel('Pattern line').last();
	await line.fill('Rnd 3: (1 sc, inc) x 6 (18)');
	await line.blur();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Every stitch count adds up');

	await page.getByRole('button', { name: 'Start making' }).click();
	for (let i = 0; i < 3; i++) await page.getByRole('button', { name: 'I did that stitch' }).click();
	await expect(page.getByText('Stitch 4 of 6')).toBeVisible();
	await page.reload();
	await expect(page.getByText('Stitch 4 of 6')).toBeVisible();

	await page.goto('/');
	const card = page.getByRole('link', { name: /Little Bear/ });
	await expect(card).toContainText('8% made');
	await card.click();
	await expect(page.getByText('Stitch 4 of 6')).toBeVisible();
});

test('saves the plain English as a file', async ({ page }) => {
	await paste(page, BEAR);
	const waiting = page.waitForEvent('download');
	await page.getByRole('button', { name: 'Save the plain English' }).click();
	const file = await waiting;
	expect(file.suggestedFilename()).toBe('Little Bear.txt');
	expect(await readFile(await file.path(), 'utf8')).toContain(
		"Round 1: Make a magic ring and work 6 single crochets into it. You'll have 6 stitches."
	);
});

test('renames, deletes and brings a pattern back from a copy', async ({ page }) => {
	await paste(page, BEAR);
	await page.getByLabel('Pattern name').fill('Bear for Sam');
	await page.getByLabel('Pattern name').blur();
	await page.getByRole('link', { name: 'My patterns' }).click();
	const waiting = page.waitForEvent('download');
	await page.getByRole('button', { name: 'Save a copy of everything' }).click();
	const copy = await (await waiting).path();

	await page.getByRole('link', { name: /Bear for Sam/ }).click();
	await page.getByRole('button', { name: 'Delete this pattern' }).click();
	await page.getByRole('button', { name: 'Delete it' }).click();
	await expect(page.getByRole('link', { name: 'Add your first pattern' })).toBeVisible();

	await page.getByLabel('Open a copy').setInputFiles(copy);
	await expect(page.getByText('Brought in 1 pattern.')).toBeVisible();
	await expect(page.getByRole('link', { name: /Bear for Sam/ })).toBeVisible();
});

for (const file of ['page.jpg', 'page.pdf'])
	test(`reads ${file} on the device`, async ({ page, baseURL }) => {
		test.setTimeout(90_000);
		const outside: string[] = [];
		page.on('request', (r) => {
			if (/^https?:/.test(r.url()) && !r.url().startsWith(baseURL!)) outside.push(r.url());
		});
		await page.goto('/add');
		await page.locator('#file').setInputFiles(`e2e/${file}`);
		await expect(page).toHaveURL(/\/pattern\//, { timeout: 60_000 });
		await expect(page.getByRole('heading', { level: 1 })).toHaveText('Every stitch count adds up');
		await expect(page.getByAltText(/pattern page/)).toBeVisible();
		await page.reload();
		await expect(page.getByAltText(/pattern page/)).toBeVisible();
		expect(outside).toEqual([]);
	});

test('reads two pages chosen together as one pattern', async ({ page }) => {
	test.setTimeout(90_000);
	await page.goto('/add');
	await page.locator('#file').setInputFiles(['e2e/page.pdf', 'e2e/page.jpg']);
	await expect(page).toHaveURL(/\/pattern\//, { timeout: 80_000 });
	const first = await page.getByRole('textbox', { name: 'Pattern line' }).count();
	expect(first).toBeGreaterThan(15);
	const tall = await page
		.getByAltText(/pattern page/)
		.evaluate((i: HTMLImageElement) => i.naturalHeight / i.naturalWidth);
	expect(tall).toBeGreaterThan(1.5);
});
