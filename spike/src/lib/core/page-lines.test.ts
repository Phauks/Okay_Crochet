import { describe, expect, it } from 'vitest';
import { mend, pageLines, type Word } from './page-lines.ts';

/** Words of a page as a reader would place them: 20 high, 10 a letter, tilted by `slope`. */
function page(rows: [x: number, y: number, text: string][], slope = 0): Word[] {
	return rows.flatMap(([x, y, text], line) => {
		let at = x;
		return text.split(' ').map((t) => {
			const w = { text: t, x0: at, x1: at + t.length * 10, y0: y + at * slope, y1: y + 20 + at * slope, line, sure: 95 };
			at = w.x1 + 8;
			return w;
		});
	});
}
const left = [1, 2, 3, 4, 5].map((n) => `Rnd ${n}: left words here (${n}6)`);
const right = [6, 7, 8, 9, 10].map((n) => `Rnd ${n}: right words here (${n}6)`);

describe('pageLines', () => {
	it.each([0, 0.05, -0.05])('reads two columns one after the other, tilted %s', (slope) => {
		const rows = left.flatMap((l, i): [number, number, string][] => [[0, i * 40, l], [420, i * 40, right[i]]]);
		expect(pageLines(page(rows, slope))).toEqual([...left, ...right]);
	});
	it('keeps a line that runs across the top', () => {
		const intro = 'Work in continuous rounds without joining and stuff the piece firmly as you go along';
		const rows = left.flatMap((l, i): [number, number, string][] => [[0, 60 + i * 40, l], [420, 60 + i * 40, right[i]]]);
		expect(pageLines(page([[0, 0, intro], ...rows]))).toEqual([intro, ...left, ...right]);
	});
});

describe('mend', () => {
	it.each([
		['Rad 14: (1 5c, dec) x 6 (12)', 'Rnd 14: (1 sc, dec) x 6 (12)'],
		['Rnd 4: {sc 2, inc) 6 times (24)', 'Rnd 4: [sc 2, inc] 6 times (24)'],
		['18)', '(18)'],
		['Row 3: Ch 1, sc in each st across, tum. (31)', 'Row 3: Ch 1, sc in each st across, turn. (31)']
	])('%s', (from, to) => expect(mend(from)).toBe(to));
});
