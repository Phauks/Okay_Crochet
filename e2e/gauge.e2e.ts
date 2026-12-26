import { expect, test, type Page } from '@playwright/test';

async function materials(page: Page, text: string) {
	await page.goto('/add');
	await page.getByLabel('Pattern text').fill(text);
	await page.getByRole('button', { name: 'Read it' }).click();
	await expect(page).toHaveURL(/\/pattern\//);
	await page.getByRole('tab', { name: 'Materials' }).click();
}
const swatch = (page: Page) => page.getByRole('group', { name: 'Check your gauge' });

const HAT = `Sample hat
Gauge: 14 sts x 10 rnds = 4 inches in hdc

Hat
Rnd 1: 8 hdc in MR (8)
Rnd 2: 2 hdc in each st around (16)
Rnds 3-4: hdc in each st around (16)`;

test('says if a swatch comes out too big or too small, and keeps it', async ({ page }) => {
	await materials(page, HAT);
	const box = swatch(page);
	const under = page.getByRole('heading', { name: 'How much yarn' });
	await box.getByLabel('Stitches').fill('12');
	await expect(box.getByRole('heading', { name: "It'll come out too big" })).toBeVisible();
	await expect(box).toContainText('Try a hook one size smaller');
	await expect(page.getByText('5.5 in around')).toBeVisible();
	const y = (await box.boundingBox())!.height;

	await box.getByLabel('Rows or rounds').fill('10');
	await box.getByLabel('Stitches').fill('16');
	await expect(box.getByRole('heading', { name: "It'll come out too small" })).toBeVisible();
	await box.getByLabel('Stitches').fill('14');
	await expect(box.getByRole('heading', { name: 'Your gauge matches' })).toBeVisible();
	expect((await box.boundingBox())!.height).toBe(y);
	await expect(under).toBeAttached();

	await page.reload();
	await page.getByRole('tab', { name: 'Materials' }).click();
	await expect(box.getByLabel('Stitches')).toHaveValue('14');
	await box.getByRole('button', { name: 'Centimeters' }).click();
	await expect(box.getByLabel('Counted over')).toHaveValue('10');
	await box.getByRole('button', { name: 'Clear' }).click();
	await expect(box).toContainText('the answer shows here');
});

test('gives a size when the pattern has no gauge', async ({ page }) => {
	await materials(page, HAT.replace(/Gauge.*\n/, ''));
	await expect(page.getByText("doesn't give a gauge")).toBeVisible();
	await swatch(page).getByLabel('Stitches').fill('16');
	await expect(swatch(page).getByRole('heading', { name: 'In your own stitches' })).toBeVisible();
	await expect(page.getByText('4 in around')).toBeVisible();
});

test('a swatch for a library pattern goes with it when it is saved', async ({ page }) => {
	await page.goto('/library/beanie');
	await page.getByRole('tab', { name: 'Materials' }).click();
	await expect(page.getByText('3.4 stitches to the inch').first()).toBeVisible();
	await swatch(page).getByLabel('Stitches').fill('15');
	await expect(swatch(page)).toContainText("It'll come out too small");
	await page.getByRole('button', { name: 'Save', exact: true }).click();
	await expect(page.getByRole('button', { name: 'Saved' })).toBeVisible();
	await expect(swatch(page).getByLabel('Stitches')).toHaveValue('15');
});
