import { expect, test } from '@playwright/test';

test('teaches a stitch and practises it', async ({ page }) => {
	await page.goto('/');
	await page.getByRole('link', { name: 'Learn', exact: true }).click();
	await page.getByRole('link', { name: /^Lemon peel/ }).click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Lemon peel');
	await page.getByRole('link', { name: /Practise it/ }).click();
	await page.getByRole('button', { name: 'Forward one stitch' }).click();
	await expect(page.getByText('Stitch 2 of 13')).toBeVisible();
	await page.getByRole('link', { name: 'Back to Lemon peel' }).click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Lemon peel');
});

for (const path of [
	'/',
	'/add',
	'/learn',
	'/learn/ball',
	'/learn/ball/practise',
	'/pattern/none',
	'/library/bear',
	'/library/none',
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
	await page
		.getByLabel('Pattern text')
		.fill('Cap\nRnd 1: 6 sc in MR (6)\nRnd 2: inc x 6 (12)\nRnd 3: (1 sc, inc) x 6 (18)');
	await page.getByRole('button', { name: 'Read it' }).click();
	await page.getByRole('button', { name: 'Create' }).click();
	await page.getByRole('button', { name: 'Round 1 done' }).click();
	const nav = page.getByRole('navigation', { name: 'Main' });
	await nav.getByRole('link', { name: 'Learn' }).click();
	await expect(page).toHaveURL(/learn$/);
	await nav.getByRole('link', { name: 'Making' }).click();
	await expect(page.getByRole('button', { name: 'Round 2 done' })).toBeVisible();
	await expect(nav.getByRole('link', { name: 'Making' })).toHaveAttribute('aria-current', 'page');
	await nav.getByRole('link', { name: 'Patterns' }).click();
	await expect(page.getByRole('region', { name: 'My projects' }).getByRole('link')).toHaveCount(1);
});

test('Learn is one page: a list, with the chosen how-to beside it', async ({ page }, {
	project
}) => {
	await page.goto('/learn');
	const list = page.getByLabel('Stitches to learn');
	const title = page.getByRole('heading', { level: 1 });
	const laptop = project.name === 'laptop';
	await expect(title).toHaveText(laptop ? 'Chain' : 'Learn stitches');
	await list.getByRole('link', { name: /^Lemon peel/ }).click();
	await expect(title).toHaveText('Lemon peel');
	if (laptop) {
		const row = list.getByRole('link', { name: /^Ball/ });
		await row.click();
		await expect(title).toHaveText('Ball');
		await expect(row).toBeInViewport();
		await expect(row).toHaveAttribute('aria-current', 'page');
		await page.goBack();
	} else {
		await expect(list).toHaveCount(0);
		await page.getByRole('link', { name: /^Next: Open mesh/ }).click();
		await expect(title).toHaveText('Open mesh');
		await page.getByRole('link', { name: /^Back: Lemon peel/ }).click();
	}
	await expect(title).toHaveText('Lemon peel');
	await expect(page.locator('canvas')).toBeInViewport({ ratio: 1 });
});

test('Add only brings patterns in', async ({ page }) => {
	await page.goto('/add');
	await expect(page.getByRole('main').getByRole('heading')).toHaveText([
		'Add a pattern',
		'Or point to a web page',
		'Or paste the text'
	]);
});

test('offers to install, and takes a link shared to the app', async ({ page }) => {
	await page.goto('/');
	await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
	await page.evaluate(() => {
		const asked = Object.assign(new Event('beforeinstallprompt', { cancelable: true }), {
			prompt: async () => void (document.title = 'asked'),
			userChoice: Promise.resolve({ outcome: 'accepted' })
		});
		dispatchEvent(asked);
	});
	const button = page.getByRole('button', { name: 'Install the app' });
	await button.click();
	await expect(page).toHaveTitle('asked');
	await expect(button).toHaveCount(0);
	await page.goto('/add?title=Bear&text=Look%20https%3A%2F%2Fyarn.example%2Fbear');
	await expect(page.getByLabel('Web address of the pattern')).toHaveValue(
		'https://yarn.example/bear'
	);
});

test('puts the view back after turning a piece', async ({ page }) => {
	await page.goto('/learn/lemon-peel');
	const reset = page.getByRole('button', { name: 'Reset the view' });
	await expect(reset).toBeDisabled();
	await page.locator('canvas').hover();
	await page.mouse.wheel(0, -600);
	await expect(reset).toBeEnabled();
	await reset.click();
	await expect(reset).toBeDisabled();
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
		await page
			.getByLabel('Pattern text')
			.fill('Cap\nRnd 1: 6 sc in MR (6)\nRnd 2: inc x 6 (12)\nRnd 3: (1 sc, inc) x 6 (18)');
		await page.getByRole('button', { name: 'Read it' }).click();
		await page.getByRole('button', { name: 'Create' }).click();
		await expect(page.getByRole('button', { name: 'Round 1 done' })).toBeVisible();
	});
});

test("follows the yarn's path, and says what the colors mean", async ({ page }) => {
	await page.goto('/learn/ball/practise');
	const path = page.getByRole('button', { name: 'Yarn path' });
	await expect(page.getByText('First yarn')).toBeHidden();
	await path.click();
	await expect(path).toHaveAttribute('aria-pressed', 'true');
	await expect(page.getByText('First yarn')).toBeInViewport({ ratio: 1 });
	await path.click();
	await expect(page.getByText('First yarn')).toBeHidden();
});

test('says how much yarn to get, for the hook chosen', async ({ page }) => {
	await page.goto('/library/bear');
	await page.getByRole('tab', { name: 'Materials' }).click();
	const total = page.getByText(/altogether/);
	const before = await total.textContent();
	const hook = page.getByLabel('With a hook of');
	await expect(hook).toHaveValue('3.5');
	await hook.selectOption('6');
	await expect(total).not.toHaveText(before!);
});

test('the sidebar folds down to icons, stays usable, and stays folded', async ({ page }, {
	project
}) => {
	await page.goto('/learn');
	const nav = page.getByRole('navigation', { name: 'Main' });
	const fold = nav.getByRole('button', { name: 'Sidebar labels' });
	if (project.name !== 'laptop') return expect(fold).toBeHidden();
	const wide = (await nav.boundingBox())!.width;
	await fold.click();
	await expect(fold).toHaveAttribute('aria-expanded', 'false');
	expect((await nav.boundingBox())!.width).toBeLessThan(wide / 2);
	await page.reload();
	await expect(fold).toHaveAttribute('aria-expanded', 'false');
	await nav.getByRole('link', { name: 'Add', exact: true }).click();
	await expect(page).toHaveURL(/add$/);
	const main = (await page.getByRole('heading', { level: 1 }).boundingBox())!.x;
	expect(main).toBeGreaterThanOrEqual((await nav.boundingBox())!.width);
	await fold.click();
	expect((await nav.boundingBox())!.width).toBe(wide);
});

test('a how-to shows one stitch being made first, a step at a time', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.goto('/learn/single-crochet');
	const one = page.getByRole('button', { name: 'One stitch' });
	await expect(one).toHaveAttribute('aria-pressed', 'true');
	await expect(page.getByText('Step 1 of 3')).toBeVisible();
	await page.getByRole('button', { name: 'Next step' }).click();
	await page.getByRole('button', { name: 'Next step' }).click();
	await expect(page.getByText('Step 3 of 3')).toBeVisible();
	await expect(page.getByRole('button', { name: 'Next step' })).toBeDisabled();
	await page.getByRole('button', { name: 'Step back' }).click();
	await expect(page.getByText('Step 2 of 3')).toBeVisible();
	await page.getByRole('button', { name: 'Whole piece' }).click();
	await expect(page.getByText('Step 2 of 3')).toBeHidden();
	await page.goto('/learn/lemon-peel');
	await expect(page.getByRole('button', { name: 'Watch it again' })).toBeVisible();
	await expect(one).toBeHidden();
});

test("a how-to colors the one stitch along the yarn's path", async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.goto('/learn/double-crochet');
	const path = page.getByRole('button', { name: 'Yarn path' });
	await path.click();
	await expect(path).toHaveAttribute('aria-pressed', 'true');
	await expect(page.getByText('First yarn')).toBeInViewport({ ratio: 1 });
	// Beside the steps, not on a row of its own, which would leave less room for the stitch.
	const next = await page.getByRole('button', { name: 'Next step' }).boundingBox();
	expect((await path.boundingBox())!.y).toBeCloseTo(next!.y, 0);
	await path.click();
	await expect(page.getByText('First yarn')).toBeHidden();
});

test('one stitch plays through by itself, once', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'no-preference' });
	await page.goto('/learn/slip-stitch');
	await expect(page.getByText('Step 3 of 3')).toBeVisible({ timeout: 20_000 });
	const again = page.getByRole('button', { name: 'Watch it again' });
	await expect(again).toBeEnabled({ timeout: 10_000 });
	await again.click();
	await expect(page.getByText('Step 1 of 3')).toBeVisible();
});

test('a trail leads up from every page, back to where you were', async ({ page }, { project }) => {
	await page.goto('/');
	const card = page.getByRole('link', { name: /Strawberry/ }).first();
	await card.scrollIntoViewIfNeeded();
	await page.evaluate(() => scrollBy(0, 150));
	const was = await page.evaluate(() => scrollY);
	expect(was).toBeGreaterThan(0);
	await card.click();
	const trail = page.getByRole('navigation', { name: 'Where you are' });
	await expect(trail.getByText('Strawberry')).toHaveAttribute('aria-current', 'page');
	await trail.getByRole('link', { name: 'Patterns', exact: true }).click();
	await expect(trail).toHaveCount(0);
	await expect.poll(() => page.evaluate(() => scrollY)).toBeCloseTo(was, -1);

	// Opened straight from an address, it still leads up.
	await page.goto('/learn/chain/practise');
	await trail.getByRole('link', { name: 'Back to Chain' }).click();
	await expect(page).toHaveURL(/learn\/chain$/);
	if (project.name === 'laptop') return expect(trail).toHaveCount(0);
	await trail.getByRole('link', { name: 'Learn', exact: true }).click();
	await expect(page).toHaveURL(/learn$/);
});
