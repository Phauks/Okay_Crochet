import { describe, expect, it } from 'vitest';
import { onThePage, pageLines, type Word } from './page-lines.ts';

/** Words of a page as a reader would place them: 20 high, 10 a letter, tilted by `slope`. */
function page(rows: [x: number, y: number, text: string][], slope = 0): Word[] {
	return rows.flatMap(([x, y, text], line) => {
		let at = x;
		return text.split(' ').map((t) => {
			const w = {
				text: t,
				x0: at,
				x1: at + t.length * 10,
				y0: y + at * slope,
				y1: y + 20 + at * slope,
				line,
				sure: 95
			};
			at = w.x1 + 8;
			return w;
		});
	});
}
const left = [1, 2, 3, 4, 5].map((n) => `Rnd ${n}: left words here (${n}6)`);
const right = [6, 7, 8, 9, 10].map((n) => `Rnd ${n}: right words here (${n}6)`);

describe('pageLines', () => {
	it.each([0, 0.05, -0.05])('reads two columns one after the other, tilted %s', (slope) => {
		const rows = left.flatMap((l, i): [number, number, string][] => [
			[0, i * 40, l],
			[420, i * 40, right[i]]
		]);
		expect(pageLines(page(rows, slope), String)).toEqual([...left, ...right]);
	});
	it('keeps a line that runs across the top', () => {
		const intro =
			'Work in continuous rounds without joining and stuff the piece firmly as you go along';
		const rows = left.flatMap((l, i): [number, number, string][] => [
			[0, 60 + i * 40, l],
			[420, 60 + i * 40, right[i]]
		]);
		expect(pageLines(page([[0, 0, intro], ...rows]), String)).toEqual([intro, ...left, ...right]);
	});
});

describe('onThePage', () => {
	it('drops what was read in the cloth around the page', () => {
		const print = page(left.map((l, i): [number, number, string] => [400, 200 + i * 40, l]));
		const cloth = page([
			[0, 210, 'a'],
			[90, 250, 'Tae'],
			[1200, 300, 'wily'],
			[500, 900, 'oo']
		]).map((w, i) => ({ ...w, line: 50 + i, sure: 40 }));
		expect(onThePage([...print, ...cloth])).toEqual(print);
	});
});
