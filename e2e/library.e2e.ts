import { expect, test, type Page } from '@playwright/test';

const card = (page: Page, name: string | RegExp) =>
	page.getByRole('listitem').filter({ hasText: name });

test('finds a pattern and shows the finished piece', async ({ page }) => {
	await page.goto('/');
	await page.getByLabel('Search patterns').fill('teddy');
	await expect(page.getByRole('status').first()).toHaveText('1 pattern');
	const picture = page.getByAltText('Sitting bear, finished');
	await expect(picture).toBeVisible();
	await expect
		.poll(() => picture.evaluate((i: HTMLImageElement) => i.naturalWidth))
		.toBeGreaterThan(100);
	await page.getByLabel('Search patterns').fill('half double');
	await expect(card(page, 'Simple beanie')).toBeVisible();
	await page.getByLabel('Search patterns').fill('spaceship');
	await expect(page.getByRole('heading', { name: 'Nothing here matches that' })).toBeVisible();
	await page.getByRole('button', { name: 'Show every pattern' }).click();
	await expect(card(page, 'Simple beanie')).toBeVisible();
});

test('every pattern on offer has a picture that loads', async ({ page, request }) => {
	await page.goto('/');
	const ready = page.getByRole('region', { name: 'Ready to make' });
	// Counting doesn't wait, so wait for the list first.
	await expect(ready.getByRole('listitem').first()).toBeVisible();
	const made = await ready
		.getByRole('img')
		.evaluateAll((all) => all.map((i) => (i as HTMLImageElement).src));
	expect(made).toHaveLength(await ready.getByRole('listitem').count());
	for (const src of made)
		expect((await request.get(src)).headers()['content-type']).toBe('image/webp');
});

test('a heart saves it without moving it, and it lasts', async ({ page }) => {
	await page.goto('/');
	const heart = page.getByRole('button', { name: 'Favorite Ladybug' });
	await heart.scrollIntoViewIfNeeded();
	const before = await heart.boundingBox();
	await heart.click();
	await expect(heart).toHaveAttribute('aria-pressed', 'true');
	expect(await heart.boundingBox()).toEqual(before);
	await page.getByRole('button', { name: 'Favorites', exact: true }).click();
	await expect(page.getByRole('listitem')).toHaveCount(1);
	await page.reload();
	await expect(
		page.getByRole('region', { name: 'Saved on this device' }).getByText('Ladybug', { exact: true })
	).toBeVisible();
	await expect(page.getByRole('button', { name: 'Favorite Ladybug' })).toHaveCount(1);
});

test('files a pattern under a category of your own', async ({ page }) => {
	await page.goto('/library/basket');
	await page.getByRole('button', { name: 'Categories' }).click();
	const dialog = page.getByRole('dialog');
	await expect(dialog.getByLabel('Home')).toBeChecked();
	await dialog.getByLabel('New category').fill('For Sam');
	await dialog.getByRole('button', { name: 'Add it' }).click();
	await expect(dialog.getByLabel('For Sam')).toBeChecked();
	await dialog.getByRole('button', { name: 'Done' }).click();
	await page.getByRole('link', { name: 'All patterns' }).click();
	await page.getByLabel('Category').selectOption('For Sam');
	await expect(
		page.getByRole('region', { name: 'Saved on this device' }).getByRole('listitem')
	).toHaveCount(1);
	await expect(page.getByRole('region', { name: 'Ready to make' })).toHaveCount(0);
	await card(page, 'Round basket').getByRole('link').click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Every stitch count adds up');
	await page.getByRole('button', { name: 'Categories' }).click();
	await expect(page.getByRole('dialog').getByLabel('For Sam')).toBeChecked();
});

test('makes a pattern from the library', async ({ page }) => {
	await page.goto('/library/headband');
	await page.getByRole('button', { name: 'Make this' }).click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Every stitch count adds up');
	await page.getByRole('button', { name: 'Start making' }).click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Starting chain');
	await expect(page.getByText('70 stitches', { exact: true })).toBeVisible();
});

test('keeps a link saved before links came off the list', async ({ page }) => {
	await page.goto('/');
	await page.getByLabel('Open a copy').setInputFiles({
		name: 'copy.json',
		mimeType: 'application/json',
		buffer: Buffer.from(
			JSON.stringify({
				app: 'okay-crochet',
				format: 1,
				patterns: [
					{
						format: 1,
						id: 'old',
						craft: 'crochet',
						name: 'XO blanket',
						text: '',
						terms: 'US',
						link: 'https://tlycblog.com/xo-blanket/',
						favorite: true,
						groups: ['Baby'],
						from: 'link-xo-blanket'
					}
				],
				pictures: {}
			})
		)
	});
	await page.getByRole('button', { name: 'Favorites', exact: true }).click();
	await page.getByRole('link', { name: /XO blanket/ }).click();
	await expect(page.getByRole('link', { name: 'Open their page' })).toHaveAttribute(
		'href',
		'https://tlycblog.com/xo-blanket/'
	);
	await page.getByRole('link', { name: 'Read it in this app' }).click();
	await expect(page.getByLabel('Web address of the pattern')).toHaveValue(/tlycblog\.com/);
	await page.goBack();
	await page.getByRole('button', { name: 'Delete it' }).click();
	await expect(page.getByRole('heading', { name: 'Patterns', level: 1 })).toBeVisible();
	await expect(page.getByText('XO blanket')).toHaveCount(0);
});

test('draws the finished piece of a pattern you add', async ({ page }) => {
	await page.goto('/add');
	await page
		.getByLabel('Pattern text')
		.fill(
			'Blue pebble\nRnd 1: 6 sc in MR (6)\nRnd 2: inc x 6 (12)\nRnd 3: sc in each st around (12)'
		);
	await page.getByRole('button', { name: 'Read it' }).click();
	await expect(page).toHaveURL(/pattern/);
	await page.goto('/');
	await expect(page.getByAltText('Blue pebble, finished')).toBeVisible({ timeout: 20_000 });
});

test('shows real photos when asked, with their credit, and never before', async ({ page }) => {
	const asked: string[] = [];
	await page.route('https://commons.wikimedia.org/**', (route) => {
		asked.push(new URL(route.request().url()).searchParams.get('gsrsearch') ?? '');
		return route.fulfill({
			headers: { 'Access-Control-Allow-Origin': '*' },
			json: {
				query: {
					pages: [
						{
							index: 1,
							title: 'File:Blue hat.jpg',
							imageinfo: [
								{
									thumburl: 'https://upload.wikimedia.org/blue.jpg',
									descriptionurl: 'https://commons.wikimedia.org/wiki/File:Blue_hat.jpg',
									extmetadata: {
										Artist: { value: 'Ann' },
										LicenseShortName: { value: 'CC BY 4.0' },
										LicenseUrl: { value: 'https://creativecommons.org/licenses/by/4.0' }
									}
								}
							]
						}
					]
				}
			}
		});
	});
	await page.route('https://upload.wikimedia.org/**', (route) =>
		route.fulfill({ path: 'static/icon-192.png' })
	);
	await page.goto('/');
	await page.getByLabel('Search patterns').fill('hat');
	const photos = page.getByRole('region', { name: 'Real photos' });
	await expect(photos.getByRole('button')).toHaveText('Show photos for "hat"');
	expect(asked).toEqual([]);
	await photos.getByRole('button').click();
	await expect(photos.getByAltText('Blue hat')).toBeVisible();
	await expect(photos.getByText('By Ann')).toBeVisible();
	expect(asked).toEqual(['crochet hat filetype:bitmap']);
	await expect(page.getByRole('link', { name: /^Ravelry/ })).toHaveAttribute('href', /query=hat$/);
});

test('says so when the photos cannot be reached', async ({ page }) => {
	await page.route('https://commons.wikimedia.org/**', (route) => route.abort());
	await page.goto('/');
	await page.getByRole('button', { name: 'Show crochet photos' }).click();
	await expect(page.getByText("I couldn't get the photos.")).toBeVisible();
	await expect(page.getByRole('button', { name: 'Show crochet photos' })).toBeEnabled();
});

const piece = (page: Page) => page.getByRole('application', { name: /in 3D/ });
/** What's on the canvas, once it has settled. */
const look = async (page: Page) => (await piece(page).screenshot()).toString('base64');

test('turns the finished piece in 3D, and puts it back', async ({ page }) => {
	const wrong: string[] = [];
	page.on('console', (m) => m.type() === 'error' && wrong.push(m.text()));
	page.on('pageerror', (e) => wrong.push(e.message));
	await page.goto('/library/bear');
	const reset = page.getByRole('button', { name: 'Reset the view' });
	await expect(piece(page)).toBeVisible({ timeout: 20_000 });
	await expect(reset).toBeDisabled();
	const title = await page.getByRole('heading', { level: 1 }).boundingBox();
	const first = await look(page);

	const box = (await piece(page).boundingBox())!;
	await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
	await page.mouse.down();
	await page.mouse.move(box.x + box.width * 0.8, box.y + box.height * 0.6, { steps: 4 });
	await page.mouse.up();
	await expect(reset).toBeEnabled();
	expect(await look(page)).not.toBe(first);
	expect(await page.getByRole('heading', { level: 1 }).boundingBox()).toEqual(title);
	await reset.click();
	await expect(reset).toBeDisabled();
	expect(await look(page)).toBe(first);

	await piece(page).focus();
	await page.keyboard.press('ArrowLeft');
	await expect(reset).toBeEnabled();
	await page.keyboard.press('ArrowRight');
	await expect(reset).toBeDisabled();
	expect(wrong).toEqual([]);
});

test('keeps the still picture where the device cannot draw in 3D', async ({ page }) => {
	await page.addInitScript(() => {
		HTMLCanvasElement.prototype.getContext = () => null;
	});
	await page.goto('/library/bear');
	await expect(page.getByAltText('Sitting bear, finished')).toBeVisible();
	await page.waitForLoadState('networkidle');
	await expect(page.getByAltText('Sitting bear, finished')).toBeVisible();
	await expect(piece(page)).toHaveCount(0);
});

test('turns a pattern you have saved, and draws it again when its words change', async ({
	page
}) => {
	await page.goto('/library/ladybug');
	await page.getByRole('button', { name: 'Make this' }).click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Every stitch count adds up');
	await expect(piece(page)).toBeVisible({ timeout: 20_000 });
	const first = await look(page);
	const line = page.getByLabel('Pattern line').first();
	await line.fill('Rnd 1: 9 sc in MR (9)');
	await line.blur();
	await expect.poll(() => look(page), { timeout: 20_000 }).not.toBe(first);
});

test('shows everything about a pattern before you make it', async ({ page }) => {
	await page.goto('/library/bear');
	const about = page.getByRole('tabpanel');
	const tab = (name: string) => page.getByRole('tab', { name });
	await expect(about.getByText('1,464')).toBeVisible();
	await tab("You'll need").click();
	await expect(about.getByText('3.5 mm hook', { exact: true })).toBeVisible();
	await expect(about.getByText('Cream (B)')).toBeVisible();

	await tab('Instructions').click();
	await expect(piece(page)).toHaveAccessibleName(/^Head of Sitting bear/);
	await expect(about.getByText('17 rounds, 432 stitches')).toBeVisible();
	await about.getByRole('button', { name: 'Next: Body' }).click();
	await expect(piece(page)).toHaveAccessibleName(/^Body of Sitting bear/);
	await expect(about.getByRole('heading', { name: 'Body' })).toBeInViewport();
	await about.getByRole('button', { name: /All parts/ }).click();
	await page.getByRole('dialog').getByRole('button', { name: /^Arms/ }).click();
	await expect(about.getByText('Make 2, 9 rounds, 102 stitches each')).toBeVisible();
	// The address holds the tab and part, so coming back returns to them.
	await page.reload();
	await expect(about.getByRole('heading', { name: 'Arms' })).toBeVisible();

	await tab('Instructions').press('ArrowRight');
	await expect(tab('Stitches')).toBeFocused();
	await about.getByRole('button', { name: 'Magic ring' }).click();
	await expect(page.getByRole('dialog', { name: 'Magic ring' })).toBeVisible();
	await page.getByRole('button', { name: 'Close' }).click();
	await expect(page).toHaveURL(/library\/bear/);

	await tab('Overview').click();
	await about.getByRole('button', { name: /^Putting it together/ }).click();
	await expect(about.getByRole('heading', { name: 'Putting it together' })).toBeVisible();
	await expect(piece(page)).toHaveAccessibleName(/^Sitting bear, finished/);
	await page.getByRole('link', { name: 'All patterns' }).click();
	await expect(page.getByRole('heading', { name: 'Patterns', level: 1 })).toBeVisible();
});
