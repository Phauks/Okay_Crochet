import { describe, expect, it } from 'vitest';
import { factsOf } from './facts.ts';
import { parsePattern } from './parse.ts';
import { workPart } from './work.ts';

const facts = (text: string) => {
	const pattern = parsePattern(text, 'US');
	return factsOf(pattern, pattern.parts.map(workPart));
};

describe('what there is to know before starting', () => {
	const toy = facts(`Yarn A: red
Yarn B: cream

Head
Rnd 1: With A, 6 sc in MR (6)
Rnd 2: inc x 6 (12)
Rnd 3: With B, sc in each st around (12)
Rnd 4: dec x 6 (6)

Arms (make 2)
Rnd 1: With A, 6 sc in MR (6)`);

	it('counts each part once and every copy in the total', () => {
		expect(toy.parts).toEqual([
			{ at: 0, name: 'Head', copies: 1, rounds: 4, rows: 0, stitches: 36, yarns: ['A', 'B'] },
			{ at: 1, name: 'Arms', copies: 2, rounds: 1, rows: 0, stitches: 6, yarns: ['A'] }
		]);
		expect(toy.pieces).toBe(3);
		expect(toy.stitches).toBe(48);
	});
	it('says which yarn makes what', () => {
		expect(toy.yarns).toMatchObject([
			{ code: 'A', stitches: 30, parts: ['Head', 'Arms'] },
			{ code: 'B', stitches: 18, parts: ['Head'] }
		]);
	});
	it('counts how often each stitch comes up', () => {
		expect(toy.uses).toEqual({
			'magic-ring': 3,
			'single-crochet': 48,
			increase: 6,
			decrease: 6
		});
	});
	it('leaves the starting chain out of the rows', () => {
		expect(
			facts('Ch 5.\nRow 1: Sc in 2nd ch from hook and in each ch across. (4)').parts[0]
		).toEqual({
			at: 0,
			name: expect.any(String),
			copies: 1,
			rounds: 0,
			rows: 1,
			stitches: 9,
			yarns: []
		});
	});
});
