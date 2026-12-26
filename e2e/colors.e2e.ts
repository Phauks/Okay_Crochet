import { expect, test, type Page } from '@playwright/test';

const HAT = `Two Color Ball

Yarn:
CA = red yarn
CB = white yarn

Ball
Rnd 1: With CA, 6 sc in MR (6)
Rnd 2: inc x 6 (12)
Rnd 3: sc in each st around (12)
Rnd 4: sc in each st around (12)

Pom
Rnd 1: With CB, 6 sc in MR (6)
Rnd 2: sc in each st around (6)`;

async function paste(page: Page) {
	await page.goto('/add');
	await page.getByLabel('Pattern text').fill(HAT);
	await page.getByRole('button', { name: 'Read it' }).click();
	await expect(page).toHaveURL(/\/pattern\//);
}
const pick = async (page: Page, color: string, where?: string) => {
	if (where) await page.getByRole('radio', { name: where }).check();
	await page.getByRole('button', { name: color, exact: true }).click();
	await page.getByRole('button', { name: 'Use this color' }).click();
	await expect(page.getByRole('dialog')).toHaveCount(0);
};

test('swaps a yarn for the whole pattern, and back, without touching the words', async ({
	page
}) => {
	await paste(page);
	await page.getByRole('tab', { name: 'Materials' }).click();
	const back = page.getByRole('button', { name: "Back to the pattern's colors" });
	await expect(back).toBeDisabled();
	await page.getByRole('button', { name: 'Red (CA)' }).click();
	await pick(page, 'Teal');
	await expect(page.getByRole('button', { name: 'Teal instead of red (CA)' })).toBeVisible();
	await page.reload();
	await expect(page.getByRole('button', { name: 'Teal instead of red (CA)' })).toBeVisible();
	await page.getByRole('tab', { name: 'Instructions' }).click();
	await expect(page.getByLabel('Pattern line').first()).toHaveValue(
		'Rnd 1: With CA, 6 sc in MR (6)'
	);
	await expect(page.getByText('With red yarn (CA)')).toBeVisible();
	await page.getByRole('tab', { name: 'Materials' }).click();
	await back.click();
	await expect(page.getByRole('button', { name: 'Red (CA)' })).toBeVisible();
	await expect(back).toBeDisabled();
});

test('changes color from any round while making, and keeps your place', async ({ page }) => {
	await paste(page);
	await page.getByRole('button', { name: 'Create' }).click();
	await page.getByRole('button', { name: 'Round 1 done' }).click();
	const color = page.getByRole('button', { name: 'Yarn color' });
	await color.click();
	await expect(page.getByRole('dialog')).toContainText('The pattern says red.');
	await pick(page, 'Navy');
	const mine = page.getByText('Your yarn: navy, where the pattern says red');
	const how = page.getByText('To change color, stop before the last pull through');
	await expect(mine).toBeVisible();
	await expect(how).toBeVisible();
	await page.getByRole('button', { name: 'Round 2 done' }).click();
	await expect(mine).toBeVisible();
	await expect(how).toHaveCount(0);

	await color.click();
	await pick(page, 'Yellow', 'Only round 3');
	await expect(page.getByText('Your yarn: yellow')).toBeVisible();
	await expect(how).toBeVisible();
	await page.getByRole('button', { name: 'The one after' }).click();
	await expect(mine).toBeVisible();

	// It's all still there after leaving, and Cancel changes nothing.
	await page.reload();
	await expect(page.getByText('Your yarn: yellow')).toBeVisible();
	await color.click();
	await page.getByRole('button', { name: 'Pink', exact: true }).click();
	await page.getByRole('button', { name: 'Cancel' }).click();
	await expect(page.getByText('Your yarn: yellow')).toBeVisible();
	await color.click();
	await page.getByRole('radio', { name: 'All of Ball' }).check();
	await page.getByRole('button', { name: "The pattern's color" }).click();
	await page.getByRole('button', { name: 'Use this color' }).click();
	await expect(page.getByText('Your yarn:')).toHaveCount(0);
});

test("draws a library pattern in someone's own colors", async ({ page }) => {
	await page.goto('/library/toadstool-pair');
	await page.getByRole('button', { name: 'Create' }).click();
	await expect(page).toHaveURL(/make/);
	await page.getByRole('link', { name: /^Back to / }).click();
	await page.getByRole('tab', { name: 'Materials' }).click();
	await page.getByRole('button', { name: /^Red/ }).click();
	await pick(page, 'Purple');
	await page.getByRole('link', { name: 'Back to Patterns' }).click();
	await expect(page.locator('img[src^="blob:"]').first()).toBeVisible();
});
