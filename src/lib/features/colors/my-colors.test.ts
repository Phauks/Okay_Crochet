import { describe, expect, it } from 'vitest';
import { newSaved, readSaved } from '#lib/core/library/saved.ts';
import { changed, readPattern } from '../library/read-pattern.ts';
import {
	printedYarns,
	rowColors,
	withRows,
	withYarn,
	withYarnEverywhere,
	yarnsIn
} from './my-colors.ts';

const TEXT = `Yarn:
CA = red yarn
CB = white yarn

Head
Rnd 1: With CA, 6 sc in MR (6)
Rnd 2: inc x 6 (12)
Rnd 3: With CB, sc in each st around (12)
Rnd 4: sc in each st around (12)

Ear (make 2)
Rnd 1: With CB, 6 sc in MR (6)`;
const RED = '#d8432f';
const WHITE = '#ffffff';
const TEAL = '#1f8a8c';
const BLUE = '#3a55b8';
const printed = printedYarns(readPattern({ text: TEXT, terms: 'US' }));

describe('your own yarn colors', () => {
	it('starts from the yarn the pattern names, until it names another', () => {
		expect(rowColors(printed[0], undefined, 0)).toEqual([RED, RED, WHITE, WHITE]);
		expect(yarnsIn(printed).map((y) => y.code)).toEqual(['CA', 'CB']);
	});

	it('swaps one yarn wherever it is used, and back', () => {
		const mine = withYarn(undefined, printed[0][2], TEAL);
		expect(rowColors(printed[0], mine, 0)).toEqual([RED, RED, TEAL, TEAL]);
		expect(rowColors(printed[2], mine, 2)).toEqual([TEAL]);
		expect(withYarn(mine, printed[0][2], WHITE)).toBeUndefined();
	});

	it('colors some rows, over a swapped yarn, and back', () => {
		const swapped = withYarn(undefined, printed[0][0], BLUE);
		const mine = withRows(swapped, printed, 0, [1, 2], TEAL);
		expect(rowColors(printed[0], mine, 0)).toEqual([BLUE, TEAL, TEAL, WHITE]);
		// The pattern's own red can still be asked for in one round.
		expect(rowColors(printed[0], withRows(mine, printed, 0, [1], RED), 0)[1]).toBe(RED);
		expect(withRows(withRows(mine, printed, 0, [1], BLUE), printed, 0, [2], WHITE)).toEqual(
			swapped
		);
	});

	it('swaps a yarn everywhere, over rows of it with their own color', () => {
		const mine = withRows(undefined, printed, 0, [1, 2], TEAL);
		const all = withYarnEverywhere(mine, printed, printed[0][0], BLUE);
		expect(rowColors(printed[0], all, 0)).toEqual([BLUE, BLUE, TEAL, WHITE]);
	});

	it('keeps them when the words change, on the same rounds', () => {
		const colors = withRows(withYarn(undefined, printed[0][0], BLUE), printed, 0, [2], TEAL);
		const saved = newSaved({ text: TEXT, terms: 'US', colors }, 'a', 0);
		const text = TEXT.replace('Head\n', 'Hat\nRnd 1: 6 sc in MR (6)\n\nHead\n').replace(
			'Rnd 4: sc in each st around (12)\n',
			''
		);
		const next = { ...saved, ...changed(saved, { text }) };
		expect(next.colors).toEqual({ yarns: { CA: BLUE }, rows: { 1: { 2: TEAL } } });
		expect(next.original).toBe(TEXT);
	});

	it('is stored and read back, without anything that is not a color', () => {
		const colors = withRows(undefined, printed, 0, [2], TEAL);
		const saved = newSaved({ text: TEXT, terms: 'US', colors }, 'a', 0);
		expect(readSaved(JSON.parse(JSON.stringify(saved)))).toEqual(saved);
		const odd = { yarns: { CA: 'url(x)', CB: 5 }, rows: { 0: { x: TEAL }, y: 3 } };
		expect(readSaved({ ...saved, colors: odd })).not.toHaveProperty('colors');
		expect(readSaved({ ...saved, colors: null })).not.toHaveProperty('colors');
	});
});
