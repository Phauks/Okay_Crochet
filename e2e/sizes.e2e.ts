import { expect, test, type Page } from '@playwright/test';

const HAT = `Sample hat

Sizes: S (M, L)
To fit head: 18 (20, 22) inches
Gauge: 14 sts x 10 rnds = 4 inches in hdc
Yarn: 90 (110, 130) yards of medium yarn

Hat
Rnd 1: 8 hdc in MR (8)
Rnd 2: 2 hdc in each st around (16)
Rnds 3-4 (5, 6): hdc in each st around (16)`;

async function paste(page: Page, text: string) {
	await page.goto('/add');
	await page.getByLabel('Pattern text').fill(text);
	await page.getByRole('button', { name: 'Read it' }).click();
	await expect(page).toHaveURL(/\/pattern\//);
}
const size = (page: Page, name: RegExp) =>
	page.getByRole('group', { name: 'Choose your size' }).getByRole('button', { name });
const piece = (page: Page) => page.getByRole('application', { name: /in 3D/ });

test('asks for a size first, then follows it everywhere', async ({ page }) => {
	await paste(page, HAT);
	await expect(page.getByText('Showing S until you choose.')).toBeVisible();
	await page.getByRole('button', { name: 'Choose a size first' }).click();
	await expect(page).toHaveURL(/\/pattern\/[^/]+$/);

	await size(page, /^M/).click();
	await expect(size(page, /^M/)).toHaveAttribute('aria-pressed', 'true');
	await expect(size(page, /^M/)).toContainText('20 inches');
	const last = page.getByLabel('Pattern line').last();
	await expect(last).toHaveValue('Rnds 3-4 (5, 6): hdc in each st around (16)');
	await expect(page.getByRole('button', { name: /^Rounds 3 to 5/ })).toBeVisible();
	await page.getByRole('tab', { name: 'Materials' }).click();
	await expect(page.getByText('110 yards of medium yarn')).toBeVisible();
	await expect(page.getByText(/^Gauge: 14 stitches/)).toBeVisible();

	await page.reload();
	await expect(size(page, /^M/)).toHaveAttribute('aria-pressed', 'true');
	await page.getByRole('button', { name: 'Create' }).click();
	await expect(page).toHaveURL(/make/);
	await expect(page.getByRole('button', { name: 'Round 1 done' })).toBeVisible();
});

test('changing a line keeps the other sizes', async ({ page }) => {
	await paste(page, HAT);
	await size(page, /^L/).click();
	const last = page.getByLabel('Pattern line').last();
	await last.fill('Rnds 3-4 (5, 7): hdc in each st around (16)');
	await last.blur();
	await expect(page.getByRole('button', { name: /^Rounds 3 to 7/ })).toBeVisible();
	await size(page, /^S/).click();
	await expect(page.getByRole('button', { name: /^Rounds 3 to 4/ })).toBeVisible();
	await expect(last).toHaveValue('Rnds 3-4 (5, 7): hdc in each st around (16)');
});

test('a library pattern changes with its size and its options, and keeps them', async ({
	page
}) => {
	await page.goto('/library/everyday-hat');
	await expect(piece(page)).toBeVisible({ timeout: 20_000 });
	const look = async () => (await piece(page).screenshot()).toString('base64');
	const first = await look();
	await size(page, /^Adult/).click();
	await expect(piece(page)).toBeVisible({ timeout: 20_000 });
	await expect.poll(look, { timeout: 20_000 }).not.toBe(first);
	await expect(page.getByRole('button', { name: 'Choose an option first' })).toBeVisible();
	await page.getByRole('button', { name: 'Folded brim' }).click();
	await page.getByRole('button', { name: 'Create' }).click();
	await expect(page).toHaveURL(/make/);
	await page.getByRole('link', { name: 'Whole pattern' }).click();
	await expect(size(page, /^Adult/)).toHaveAttribute('aria-pressed', 'true');
	await expect(page.getByRole('button', { name: 'Folded brim' })).toHaveAttribute(
		'aria-pressed',
		'true'
	);
});
