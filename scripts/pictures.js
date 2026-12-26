// Draws the picture of each pattern that comes with the app into static/finished.
// Run `npm run pictures` after changing one of those patterns, or how stitches are drawn.
// Add ids to draw only those: `npm run pictures -- bear cat`.
import { mkdir, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';

const only = process.argv.slice(2);
const server = await createServer({ server: { port: 5199 } });
await server.listen();
const sandbox = '/opt/pw-browsers/chromium';
const browser = await chromium.launch({
	executablePath: existsSync(sandbox) ? sandbox : undefined
});
try {
	const page = await browser.newPage();
	await page.goto('http://localhost:5199/learn');
	await page.waitForLoadState('networkidle');
	const pictures = await page.evaluate(async (ids) => {
		const at = (path) => import(/* @vite-ignore */ path);
		const { OWN_ENTRIES, FINISHED } = await at('/src/lib/core/crochet/catalogue/own.ts');
		const { drawFinished } = await at('/src/lib/features/finished/draw.ts');
		const out = {};
		for (const entry of OWN_ENTRIES) {
			if (ids.length && !ids.includes(entry.id)) continue;
			const blob = await drawFinished(entry, FINISHED[entry.id]);
			out[entry.id] = [...new Uint8Array(await blob.arrayBuffer())];
		}
		return out;
	}, only);
	await mkdir('static/finished', { recursive: true });
	for (const [id, bytes] of Object.entries(pictures)) {
		await writeFile(`static/finished/${id}.webp`, Uint8Array.from(bytes));
		console.log(id, `${Math.round(bytes.length / 1024)} KB`);
	}
} finally {
	await browser.close();
	await server.close();
}
