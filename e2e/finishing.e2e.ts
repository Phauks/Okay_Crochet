import { expect, test, type Page } from '@playwright/test';

async function start(page: Page, text: string) {
	await page.goto('/add');
	await page.getByLabel('Pattern text').fill(text);
	await page.getByRole('button', { name: 'Read it' }).click();
	await page.getByRole('button', { name: 'Create' }).click();
	await expect(page).toHaveURL(/make$/);
}
const press = (page: Page, name: string | RegExp) => page.getByRole('button', { name }).click();

const TOY = `Tiny Toy

Head
Rnd 1: 6 sc in MR (6)

Body
Rnd 1: 6 sc in MR (6)

Assembly
Sew the head to the body.
Weave in the ends.`;

test('remembers the finishing step, and says when it is all done', async ({ page }) => {
	await start(page, TOY);
	await press(page, 'Head done, start Body');
	await press(page, 'Body done, put it together');
	await press(page, 'Step 1 done');
	await page.reload();
	// It opens where the work is, on the step you'd got to.
	await expect(page.getByText('Step 2 of 2')).toBeVisible();
	await page.goto('/');
	const card = page.getByRole('listitem').getByRole('link', { name: /Tiny Toy/ });
	await expect(card).toContainText('Being put together');
	await card.click();

	// Looking at another step doesn't move your place.
	await press(page, 'The one before');
	await expect(page.getByRole('button', { name: 'Back to step 2' })).toBeVisible();
	await press(page, 'Back to step 2');
	await press(page, 'Step 2 done, all finished');
	await expect(page.getByRole('heading', { name: 'You made it!' })).toBeVisible();
	await page.getByRole('link', { name: 'All patterns' }).click();
	await expect(card).toContainText('Finished');

	await card.click();
	await press(page, 'Make another');
	await expect(page.getByRole('button', { name: 'Head done, start Body' })).toBeVisible();
});

test('goes back to a part that was passed over', async ({ page }) => {
	await start(page, TOY);
	const parts = page.getByRole('button', { name: /All parts$/ });
	if (await parts.isVisible()) await parts.click();
	await page.locator('.part').filter({ hasText: 'Body' }).first().click();
	await press(page, 'Body done, start Head');
	await press(page, 'Head done, put it together');
	await expect(page.getByText('Step 1 of 2')).toBeVisible();
});

test('a piece with nothing to sew ends too', async ({ page }) => {
	await start(page, 'Ball\n\nRnd 1: 6 sc in MR (6)\nRnd 2: BLO sc around (6)');
	await press(page, 'Round 1 done');
	await expect(page.getByText('farther from you')).toBeVisible();
	await press(page, /done$/);
	await expect(page.getByRole('heading', { name: 'You made it!' })).toBeVisible();
	// Going back to a round means it isn't finished any more.
	await press(page, 'The one before');
	await press(page, "I'm here");
	await expect(page.getByRole('heading', { name: 'You made it!' })).toHaveCount(0);
	await page.goto('/');
	await expect(page.getByRole('link', { name: /Ball/ }).first()).not.toContainText('Finished');
});
