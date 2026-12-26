import { describe, expect, it } from 'vitest';
import { hookIn, reachOf, sayAmount, SPARE, yarnNeeded } from './amount.ts';
import { OWN_ENTRIES } from './catalogue/own.ts';
import { LESSONS } from './lessons.ts';
import { parsePattern } from './parse.ts';
import { layOut } from './shape.ts';
import { strandOf } from './strand.ts';
import { workPart } from './work.ts';

const read = (text: string) => {
	const pattern = parsePattern(text);
	return { pattern, worked: pattern.parts.map(workPart) };
};

describe('how much yarn', () => {
	it.each(LESSONS.filter((l) => l.id !== 'chain').map((l) => [l.name, l.practice] as const))(
		'agrees with the strand that is drawn: %s',
		(_, text) => {
			const { rows } = read(text).worked[0];
			const drawn = strandOf(layOut(rows)).along.at(-1)!;
			const worked = rows.reduce((n, row, r) => n + reachOf(row, r === 0), 0);
			expect(worked / drawn).toBeGreaterThan(0.88);
			expect(worked / drawn).toBeLessThan(1.12);
		}
	);
	it('comes close to a real unravelled swatch', () => {
		// 12 single crochets by 13 rows with a 5.5 mm hook took 479 inches: craftywithashy.com,
		// "What Crochet Stitch Uses the Least Yarn".
		const { pattern, worked } = read(
			'Ch 13.\nRow 1: sc in 2nd ch from hook and in each ch across, turn.\nRows 2-13: Ch 1, sc in each st across, turn.'
		);
		const metres = yarnNeeded(pattern, worked, 5.5).get('')! / (1 + SPARE);
		expect(metres / (479 * 0.0254)).toBeGreaterThan(0.85);
		expect(metres / (479 * 0.0254)).toBeLessThan(1.1);
	});
	it('splits by yarn', () => {
		const { pattern, worked } = read(OWN_ENTRIES.find((e) => e.id === 'baby-hat')!.text);
		const need = yarnNeeded(pattern, worked, 4);
		expect([...need.keys()]).toEqual(['A', 'B']);
		expect(need.get('A')!).toBeGreaterThan(need.get('B')! * 2);
	});
	it.each([
		['3.5 mm hook', 3.5],
		['Size H/8 (5.0mm) crochet hook', 5],
		['H-8 hook', 5],
		['4,5 mm hook', 4.5],
		['Yarn needle', undefined],
		['6 mm safety eyes', undefined]
	])('finds the hook in "%s"', (words, mm) => expect(hookIn([words])).toBe(mm));
	it('rounds up', () => {
		expect(sayAmount(41.2)).toBe('50 yards (45 m)');
		expect(sayAmount(2.2)).toBe('3 yards (3 m)');
	});
	// The makers' amounts are for the whole piece, with some left over.
	it.each(
		OWN_ENTRIES.flatMap((e) => {
			const said = /about (\d+) yards$/.exec(e.needs?.[0] ?? '')?.[1];
			return said ? [[e.name, e, +said] as const] : [];
		})
	)('is near the amount written for %s', (_, e, said) => {
		const { pattern, worked } = read(e.text);
		const need = yarnNeeded(pattern, worked, hookIn(e.needs ?? [])!);
		const yards = [...need.values()].reduce((a, b) => a + b, 0) / 0.9144;
		expect(yards / said).toBeGreaterThan(0.6);
		expect(yards / said).toBeLessThan(1.3);
	});
});
