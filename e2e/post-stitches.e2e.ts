import { expect, test } from '@playwright/test';

const CUFF = `Tiny Cuff

Cuff
Rnd 1: Ch 12, sl st to join, ch 2, 12 dc in ring, join (12)
Rnd 2: Ch 2, *FPdc around next st, BPdc around next st; repeat from * around, join (12)`;

test('reads a ribbed round and says how to make it', async ({ page }) => {
	await page.goto('/add');
	await page.getByLabel('Pattern text').fill(CUFF);
	await page.getByRole('button', { name: 'Read it' }).click();
	await page.getByRole('button', { name: 'Create' }).click();
	await expect(page).toHaveURL(/make$/);
	await page.getByRole('button', { name: 'Round 1 done' }).click();
	await expect(page.getByText(/front post/i).first()).toBeVisible();
	await expect(page.getByText(/back post/i).first()).toBeVisible();
});

test('has a lesson for each post stitch and for ribbing', async ({ page }) => {
	for (const [id, name] of [
		['front-post', 'Front post stitch'],
		['back-post', 'Back post stitch'],
		['ribbing', 'Ribbing']
	]) {
		await page.goto(`/learn/${id}`);
		await expect(page.getByRole('heading', { name, level: 1 })).toBeVisible();
		await expect(page.locator('canvas')).toBeVisible();
	}
});
