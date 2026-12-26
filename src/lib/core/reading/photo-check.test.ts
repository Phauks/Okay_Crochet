import { expect, it } from 'vitest';
import type { Picture } from './even-light.ts';
import { advise, look } from './photo-check.ts';

/** A page of dashes for words on a grey table, filling `size` of the picture each way. */
function photo({ size = 0.9, paper = 190, soft = 1, shine = 0 } = {}): Picture {
	const width = 800;
	const height = 600;
	const data = new Uint8ClampedArray(width * height * 4).fill(255);
	const edge = (1 - size) / 2;
	for (let y = 0; y < height; y++)
		for (let x = 0; x < width; x++) {
			const on =
				x > width * edge && x < width * (1 - edge) && y > height * edge && y < height * (1 - edge);
			// Each word's side fades over `soft` pixels.
			const ink = y % 20 < 5 ? Math.max(0, Math.min(1, (6 - Math.abs((x % 24) - 12)) / soft)) : 0;
			let v = on ? paper * (1 - 0.8 * ink) : paper * 0.4;
			if (Math.hypot(x - 400, y - 300) < shine) v = 255;
			data.fill(v, (y * width + x) * 4, (y * width + x) * 4 + 3);
		}
	return { data, width, height };
}
const said = (p: Picture, longest?: number) => advise(look(p), 'photo', longest).text;

it('passes a clear page and names what is wrong with a bad one', () => {
	expect(advise(look(photo()), 'photo').good).toBe(true);
	expect(said(photo({ size: 0.4 }))).toMatch(/closer/);
	expect(said(photo({ paper: 60 }))).toMatch(/dark/);
	expect(said(photo({ shine: 90 }))).toMatch(/shiny/);
	expect(said(photo({ soft: 6 }))).toMatch(/blurry/);
	expect(said(photo(), 640)).toMatch(/small/);
	const table = photo();
	table.data.fill(120);
	expect(said(table)).toMatch(/Point the camera/);
});
