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

	await page.getByRole('button', { name: 'Create' }).click();
	await page.getByRole('button', { name: 'Stitch by stitch' }).click();
	for (let i = 0; i < 3; i++)
		await page.getByRole('button', { name: 'Forward one stitch' }).click();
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
		'Round 1: 6 single crochets in a magic ring. That makes 6 stitches.'
	);
});

test('renames and deletes a pattern', async ({ page }) => {
	await paste(page, BEAR);
	await page.getByLabel('Pattern name').fill('Bear for Sam');
	await page.getByLabel('Pattern name').blur();
	await page.getByRole('link', { name: 'Back to Patterns' }).click();
	await page.getByRole('link', { name: /Bear for Sam/ }).click();
	await page.getByRole('button', { name: 'Delete this pattern' }).click();
	await page.getByRole('button', { name: 'Delete it' }).click();
	await expect(page.getByRole('region', { name: 'Ready to make' })).toBeVisible();
	await expect(page.getByRole('link', { name: /Bear for Sam/ })).toHaveCount(0);
});

for (const file of ['page.jpg', 'page.pdf'])
	test(`reads ${file} on the device`, async ({ page, baseURL }) => {
		test.setTimeout(90_000);
		const outside: string[] = [];
		page.on('request', (r) => {
			if (/^https?:/.test(r.url()) && !r.url().startsWith(baseURL!)) outside.push(r.url());
		});
		await page.goto('/add');
		await page
			.getByLabel(file.endsWith('pdf') ? 'Choose files' : 'Choose photos')
			.setInputFiles(`e2e/${file}`);
		await expect(page).toHaveURL(/\/pattern\//, { timeout: 60_000 });
		await expect(page.getByRole('heading', { level: 1 })).toHaveText('Every stitch count adds up');
		await page.getByRole('button', { name: 'Show the photo' }).click();
		await expect(page.getByAltText(/pattern page/)).toBeVisible();
		await page.reload();
		await page.getByRole('button', { name: 'Show the photo' }).click();
		await expect(page.getByAltText(/pattern page/)).toBeVisible();
		expect(outside).toEqual([]);
	});

test('asks for nothing but pictures when choosing photos, so phones show their gallery', async ({
	page
}) => {
	await page.goto('/add');
	await expect(page.getByLabel('Choose photos')).toHaveAttribute('accept', 'image/*');
});

test('reads two pages chosen together as one pattern', async ({ page }) => {
	test.setTimeout(90_000);
	await page.goto('/add');
	await page.locator('#file').setInputFiles(['e2e/page.pdf', 'e2e/page.jpg']);
	await expect(page).toHaveURL(/\/pattern\//, { timeout: 80_000 });
	await page.getByRole('button', { name: /All parts/ }).click();
	// Each page holds two parts.
	expect(await page.getByRole('dialog').getByRole('listitem').count()).toBeGreaterThan(3);
	await page.getByRole('button', { name: 'Close' }).click();
	await page.getByRole('button', { name: 'Show the photo' }).click();
	const tall = await page
		.getByAltText(/pattern page/)
		.evaluate((i: HTMLImageElement) => i.naturalHeight / i.naturalWidth);
	expect(tall).toBeGreaterThan(1.5);
});

test('changes a line while making, and the piece and your place follow', async ({ page }) => {
	await paste(page, `${BEAR}\n\nBody\nRnd 1: 6 sc in MR (6)\nRnd 2: inc x 6 (12)`);
	await page.getByRole('button', { name: 'Create' }).click();
	await openPart(page, 'Body');
	await page.getByRole('button', { name: 'Round 1 done' }).click();
	await page.getByRole('button', { name: 'Stitch by stitch' }).click();
	await page.getByRole('button', { name: 'Forward one stitch' }).click();
	await expect(page.getByText('Stitch 2 of 12')).toBeVisible();

	await page.getByRole('button', { name: 'Change this line' }).click();
	const line = page.getByLabel('This line of the pattern');
	await line.fill('Rnd 2: inc x 5 (12)');
	await expect(page.getByText('This stops 1 short')).toBeVisible();
	await line.fill('Rnd 2: 3 sc in each st around (18)');
	await expect(page.getByRole('dialog').getByText('That makes 18 stitches.')).toBeVisible();
	await page.getByRole('button', { name: 'Save the change' }).click();
	await expect(page.getByText('Stitch 2 of 18')).toBeVisible();
	await expect(page.getByRole('button', { name: 'Body done' })).toBeVisible();

	// The head starts with the same words, and is left alone.
	await openPart(page, 'Head');
	await expect(page.getByRole('button', { name: 'Round 1 done' })).toBeVisible();
});

test('adds a round to the words, and puts the original back', async ({ page }) => {
	await paste(page, BEAR);
	await page.getByRole('button', { name: 'Edit all the words' }).click();
	const words = page.getByLabel('All the words of the pattern');
	await words.fill(`${BEAR}\nRnd 4: (2 sc, inc) x 6 (24)`);
	await page.getByRole('button', { name: 'Save the changes' }).click();
	await expect(page.getByLabel('Pattern line')).toHaveCount(4);
	await page.getByRole('button', { name: 'Edit all the words' }).click();
	await page.getByRole('button', { name: 'Put back the original' }).click();
	await page.getByRole('button', { name: 'Save the changes' }).click();
	await expect(page.getByLabel('Pattern line')).toHaveCount(3);
});

test('switches between plain English and abbreviations, and remembers', async ({ page }) => {
	await paste(
		page,
		'Round 1: 6 single crochet in magic ring (6)\nRound 2: 2 single crochet in each stitch around (12)'
	);
	await expect(
		page.getByRole('button', { name: /2 single crochets in each stitch around/ })
	).toBeVisible();
	await page.getByRole('button', { name: 'Abbreviations' }).click();
	await expect(page.getByText('Rnd 2: inc in each st around (12)')).toBeVisible();
	await page.getByRole('button', { name: 'Create' }).click();
	const said = page.getByRole('article');
	await expect(said).toContainText('6 sc in MR (6)');
	await page.reload();
	await expect(said).toContainText('6 sc in MR (6)');
	await page.getByRole('button', { name: 'Plain English' }).click();
	await expect(said.getByRole('listitem')).toHaveText('6 single crochets in a magic ring');
	await expect(said).toContainText('That makes 6 stitches');
});

const PAGE = `<html><head><title>Acorn Pattern - Yarn Blog</title></head><body><nav>Row 1 of links</nav>
<article><h1>Acorn Pattern</h1><p>I love autumn.</p><h3>Cap</h3>
<p><strong>Rnd 1:</strong> 6 sc in MR (6)<br>Rnd 2: inc x 6 (12)<br>Rnd 3: (1 sc, inc) x 6 (18)</p><p>Share this!</p></article>
<div class="comments"><p>Rnd 9: help me</p></div><script>document.title='ran'</script></body></html>`;

test('reads a pattern from a web page', async ({ page }) => {
	await page.route('**/link?*', (r) => {
		expect(new URL(r.request().url()).searchParams.get('url')).toBe('https://yarn.example/acorn');
		return r.fulfill({ body: PAGE, headers: { 'X-Kind': 'text/html; charset=utf-8' } });
	});
	await page.goto('/add');
	await page.getByLabel('Web address of the pattern').fill('yarn.example/acorn');
	await page.getByRole('button', { name: 'Open it' }).click();
	await expect(page.getByLabel('Pattern name')).toHaveValue('Acorn Pattern');
	await expect(page.getByLabel('Pattern line')).toHaveCount(3);
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Every stitch count adds up');
	await expect(page.getByRole('link', { name: 'yarn.example' })).toBeVisible();
});

test('says what is wrong with a link', async ({ page }) => {
	// This one goes all the way to the Worker, which turns it away without fetching anything.
	await page.goto('/add');
	await page.getByLabel('Web address of the pattern').fill('http://localhost/pattern');
	await page.getByRole('button', { name: 'Open it' }).click();
	await expect(page.getByText("That doesn't look like a web address.")).toBeVisible();
	await page.route('**/link?*', (r) => r.fulfill({ status: 502, json: { why: 'refused' } }));
	await page.getByRole('button', { name: 'Open it' }).click();
	await expect(page.getByText("That site won't let the app read its page.")).toBeVisible();
});

test('one press is one round, and looking around never loses your place', async ({ page }) => {
	await paste(page, `${BEAR}\nRnds 4-6: sc in each st around (18)\nFasten off.`);
	await page.getByRole('button', { name: 'Create' }).click();
	const title = page.getByRole('heading', { level: 1 });
	const home = page.getByRole('button', { name: 'Back to round 2' });
	await page.getByRole('button', { name: 'Round 1 done' }).click();
	await expect(title).toHaveText('Round 2');

	// The list, the skip buttons, the slider and playing only look.
	const five = page.getByRole('button', { name: /^Round 5:/ });
	await expect(five).toHaveCount(0);
	await page.getByRole('button', { name: 'Rounds 3 to 6' }).click();
	await five.click();
	await expect(title).toHaveText('Round 5');
	await expect(five).toHaveCount(0);
	await expect(page.getByRole('button', { name: 'Rounds 1 to 4' })).toContainText('My place');
	await expect(title).toBeInViewport();
	await expect(page.getByText('2 of 3 the same')).toBeVisible();
	await page.getByRole('button', { name: 'The one after' }).click();
	await expect(title).toHaveText('Round 6');
	await expect(page.getByRole('article')).toContainText('Fasten off.');
	await page.getByLabel('Step', { exact: true }).fill('2');
	await expect(title).toHaveText('Round 3');
	await page.getByRole('button', { name: 'Watch round 3' }).click();
	await expect(page.getByText('All 18 stitches made')).toBeVisible({ timeout: 15_000 });
	await home.click();
	await expect(title).toHaveText('Round 2');
	await page.getByRole('button', { name: 'The one after' }).click();
	await page.reload();
	await expect(title).toHaveText('Round 2');

	// Choosing a step from the whole pattern looks too, until you say you're there.
	await page.getByRole('link', { name: /^Back to / }).click();
	await page.getByRole('button', { name: /^Rounds 4 to 6:/ }).click();
	await expect(title).toHaveText('Round 4');
	await expect(home).toBeVisible();
	await page.getByRole('button', { name: "I'm here" }).click();
	await expect(page.getByRole('button', { name: 'Round 4 done' })).toBeVisible();
	await page.reload();
	await expect(page.getByRole('button', { name: 'Round 4 done' })).toBeVisible();
});

test('leads from one part to the next, and then to putting it together', async ({ page }) => {
	await paste(
		page,
		'Duo\n\nHead\nRnd 1: 6 sc in MR (6)\n\nBody\nRnd 1: 6 sc in MR (6)\n\nAssembly\nSew the head to the body.'
	);
	await page.getByRole('button', { name: 'Create' }).click();
	await page.getByRole('button', { name: 'Head done, start Body' }).click();
	await page.getByRole('button', { name: 'Body done, put it together' }).click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Put it together');
	// With every part made, a part leads back to putting it together and not to one that's done.
	await openPart(page, 'Head');
	await expect(page.getByRole('button', { name: 'Put it together', exact: true })).toBeVisible();
});

test('keeps the screen on while making', async ({ page }) => {
	await page.addInitScript(() => {
		const held: string[] = ((window as unknown as { held: string[] }).held = []);
		Object.defineProperty(navigator, 'wakeLock', {
			value: {
				request: async (kind: string) => (
					held.push(kind),
					{ release: async () => void held.push('released') }
				)
			}
		});
	});
	const held = () => page.evaluate(() => (window as unknown as { held: string[] }).held);
	await paste(page, BEAR);
	expect(await held()).toEqual([]);
	await page.getByRole('button', { name: 'Create' }).click();
	await expect.poll(held).toEqual(['screen']);
	await page.getByRole('link', { name: /^Back to / }).click();
	await expect.poll(held).toEqual(['screen', 'released']);
});

test('keeps the piece on screen while the steps scroll', async ({ page }) => {
	await paste(page, BEAR);
	await page.getByRole('button', { name: 'Create' }).click();
	// The whole pattern has a Round 3 to press as well, so wait until it has gone.
	const player = page.getByRole('group', { name: 'Player' });
	await expect(player).toBeVisible();
	await page.getByRole('button', { name: 'Rounds 2 to 3' }).click();
	const last = page.getByRole('button', { name: /^Round 3:/ });
	for (const path of ['', '/learn/flat-circle']) {
		if (path) await page.goto(path);
		const end = path ? page.locator('pre') : last;
		await end.scrollIntoViewIfNeeded();
		await expect(end).toBeInViewport();
		await expect(page.locator('canvas')).toBeInViewport({ ratio: 1 });
		if (!path) await expect(player).toBeInViewport({ ratio: 1 });
		expect(await page.evaluate(() => document.documentElement.scrollHeight <= innerHeight)).toBe(
			true
		);
	}
});

/** The parts are listed down the side of a wide screen, and behind a button on a phone. */
async function openPart(page: Page, name: string) {
	await expect(page).toHaveURL(/make$/);
	await expect(page.getByRole('link', { name: /^Back to / })).toBeVisible();
	const button = page.getByRole('button', { name: /All parts$/ });
	if (await button.isVisible()) await button.click();
	await page.locator('.part').filter({ hasText: name }).first().click();
}

test('goes straight to any part, and keeps your place in each', async ({ page }) => {
	await page.goto('/library/bear');
	await page.getByRole('button', { name: 'Create' }).click();
	await page.getByRole('button', { name: 'Round 1 done' }).click();
	await openPart(page, 'Legs 2 of 2');
	await expect(page.getByText('Round 1 of 9')).toBeVisible();
	await page.getByRole('button', { name: 'Round 1 done' }).click();
	await openPart(page, 'Put it together');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Put it together');
	await openPart(page, 'Head Round 2 of 17');
	await expect(page.getByRole('button', { name: 'Round 2 done' })).toBeVisible();
});

test('shows the parts coming together, a finishing step at a time', async ({ page }) => {
	await page.goto('/library/bear');
	await page.getByRole('button', { name: 'Create' }).click();
	await openPart(page, 'Put it together');
	const step = page.locator('.join [aria-current]');
	await expect(step).toContainText('Sew the nose to the front of the head');
	await expect(page.getByRole('img', { name: /^Step 1 of putting it together/ })).toBeVisible();
	await page.getByRole('button', { name: 'Step 1 done' }).click();
	await page.getByRole('button', { name: 'The one after' }).click();
	await expect(step).toContainText('Sew the open end of the body under the head');
	await expect(step).toBeInViewport();
	await expect(page.getByText('Body, before you sew: Stuff it firmly.')).toBeVisible();
	await page.getByRole('button', { name: /Sew the legs to the front/ }).click();
	await expect(page.getByText('Step 5 of 5')).toBeVisible();
	await expect(page.getByRole('button', { name: 'The one after' })).toBeDisabled();
	await openPart(page, 'Head');
	await expect(page.getByRole('button', { name: 'Round 1 done' })).toBeVisible();
});

test('says when to put the stuffing in, before the opening gets small', async ({ page }) => {
	await page.goto('/library/chick');
	await page.getByRole('button', { name: 'Create' }).click();
	const now = page.getByRole('heading', { name: 'Stuff it after this' });
	await page.getByRole('slider', { name: 'Step' }).fill('11');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Round 12');
	await expect(now).toHaveCount(0);
	await page.getByRole('button', { name: 'The one after' }).click();
	await expect(now).toBeVisible();
	await expect(page.getByText(/^First: Put the eyes in between Rounds 6 and 7/)).toBeVisible();
	await page.getByRole('button', { name: "I'm here" }).click();
	await page.getByRole('button', { name: 'Show the stuffing' }).click();
	await page.getByRole('button', { name: 'Back to the round' }).click();
	await page.getByRole('button', { name: 'Round 13 done, now stuff it' }).click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Round 14');
	await expect(now).toHaveCount(0);
});

test('shows how to make a stitch without leaving the round', async ({ page }) => {
	await paste(page, BEAR);
	await page.getByRole('button', { name: 'Create' }).click();
	await page.getByRole('button', { name: 'Magic ring', exact: true }).click();
	await expect(page).toHaveURL(/make$/);
	const help = page.getByRole('dialog', { name: 'Magic ring' });
	await expect(help).toContainText('Pull the tail to close the hole.');
	await page.keyboard.press('ArrowRight');
	await help.getByRole('button', { name: 'Close' }).click();
	await expect(help).toBeHidden();
	await expect(page).toHaveURL(/make$/);
	await expect(page.getByRole('button', { name: 'Round 1 done' })).toBeVisible();
});

test('works out US or UK terms, and asks only when it has to', async ({ page }) => {
	const ask = page.getByText('Is this a US or a UK pattern?');
	const quiet = page.getByText(/^Read as a/);
	await paste(page, BEAR);
	await expect(ask).toHaveCount(0);
	await expect(quiet).toHaveCount(0);

	await paste(page, 'Scarf\nCh 9.\nRow 1: Dc in 2nd ch from hook and in each ch across. (8)');
	await expect(quiet).toContainText('Read as a UK pattern.');
	await expect(page.getByRole('button', { name: /^Row 1: Single crochet/ })).toBeVisible();
	await page.getByRole('button', { name: "It's US" }).click();
	await expect(page.getByRole('button', { name: /^Row 1: Double crochet/ })).toBeVisible();
	await page.reload();
	await expect(quiet).toContainText('Read as a US pattern.');

	await paste(page, 'Mat\nRnd 1: 12 dc in MR (12)');
	await expect(ask).toBeVisible();
	await page.getByRole('group', { name: 'Is this a US or a UK pattern?' }).getByText('UK').click();
	await expect(ask).toHaveCount(0);
	await expect(quiet).toContainText('Read as a UK pattern.');
});
