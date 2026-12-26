import { describe, expect, it } from 'vitest';
import { cornerSpaces } from './corners.ts';
import { grannySquare } from './granny.ts';
import { parsePattern, type Terms } from './parse.ts';
import type { MadeRow } from './pattern.ts';
import { setOut } from './set-out.ts';
import { layOut } from './shape.ts';
import { shortLine } from './short.ts';
import { workPart } from './work.ts';

const work = (text: string, terms: Terms = 'US') => {
	const [part] = parsePattern(text, terms).parts;
	return { part, ...workPart(part) };
};
/** Stitches that aren't chains or on the way, and how many spaces and corners. */
const sum = ({ made }: MadeRow) => [
	made.filter((m) => m.kind !== 'chain' && !m.travel).length,
	made.filter((m) => m.chain?.at === 1).length,
	cornerSpaces(made).length
];

// The same square, written for these tests in the different ways patterns word it.
const WAYS: [name: string, text: string, sums: number[][], terms?: Terms][] = [
	[
		'a ring of chains and new yarn in a corner',
		`Ch 4. Join with a sl st to make a ring.
Rnd 1: Ch 3 (counts as 1 dc), 2 dc in ring, ch 2, [3 dc in ring, ch 2] 3 times. Join with a sl st in top of the beg ch-3. Fasten off.
Rnd 2: Join B with a sl st in any corner ch-2 sp, ch 3 (counts as 1 dc), (2 dc, ch 2, 3 dc) in same ch-2 sp, ch 1, [(3 dc, ch 2, 3 dc) in next ch-2 sp, ch 1] 3 times, join.`,
		[
			[0, 0, 0],
			[12, 4, 4],
			[24, 8, 4]
		]
	],
	[
		'the first corner finished last, and "to corner"',
		`Rnd 1: Ch 3 (counts as dc), 2 dc in MR, [ch 2, 3 dc in MR] 3 times, ch 2, join. (12 sts + 4 ch-2 sp)
Rnd 2: Sl st in next 2 dc and in next ch-2 sp, ch 3 (counts as dc), 2 dc in same ch-2 sp, *ch 1, (3 dc, ch 2, 3 dc) in next ch-2 sp; rep from * twice more, ch 1, 3 dc in same sp as beg ch-3, ch 2, join. (24 sts + 4 ch-1 sp + 4 ch-2 sp)
Rnd 3: Sl st to corner sp, ch 3 (counts as dc), (2 dc, ch 2, 3 dc) in same sp, *(ch 1, 3 dc) in ea ch-1 sp across to corner ch-2 sp, ch 1, (3 dc, ch 2, 3 dc) in corner sp; rep from * 2 more times, (ch 1, 3 dc) in each ch-1 sp to corner, ch 1, join. (36 sts, 8 ch-1 sps and 4 ch-2 sps)`,
		[
			[12, 4, 4],
			[24, 8, 4],
			[36, 12, 4]
		]
	],
	[
		'whole sentences, turned after every round',
		`Rnd 1: Make a magic ring. Ch 3, 2 dc, ch 3, (3 dc, ch 3) three times. Sl st into top of ch-3 to join round.
Rnd 2: Turn. Ch 3, 2 dc in first ch-3-sp, ch 1, *(3 dc, ch 3, 3 dc) in next ch-3-sp, ch 1; repeat from * twice more. 3 dc in same sp as beg ch-3, ch 3, sl st into top of ch-3 to join round.`,
		[
			[12, 4, 4],
			[24, 8, 4]
		]
	],
	[
		'no chains along the sides',
		`Rnd 1: Ch 3 (counts as dc), 2 dc in MR, *ch 2, 3 dc in MR; rep from * 2 more times, ch 2, join. (12 dc, 4 ch-2 sps)
Rnd 2: Sl st to corner, ch 3 (counts as dc), (2 dc, ch 2, 3 dc) in same sp, *(3 dc, ch 2, 3 dc) in next corner; rep from * 2 more times, join. (24 dc, 4 ch-2 sps)
Rnd 3: Sl st to corner, ch 3 (counts as dc), (2 dc, ch 2, 3 dc) in same sp, *3 dc in sp between next 2 groups, (3 dc, ch 2, 3 dc) in next corner; rep from * 2 more times, 3 dc in sp between groups, join. (36 dc, 4 ch-2 sps)
Rnd 4: Sl st to corner, ch 3 (counts as dc), (2 dc, ch 2, 3 dc) in same sp, *3 dc in each sp between 3-dc groups to next corner, (3 dc, ch 2, 3 dc) in next corner; rep from * 2 more times, 3 dc in each sp between groups to corner, join. (48 dc, 4 ch-2 sps)`,
		[
			[12, 4, 4],
			[24, 4, 4],
			[36, 4, 4],
			[48, 4, 4]
		]
	],
	[
		'a solid square with a plain edge',
		`Rnd 1: Ch 3 (counts as dc), 2 dc in MR, *ch 2, 3 dc in MR; rep from * 2 more times, ch 2, join. (12 dc, 4 ch-2 sps)
Rnd 2: Ch 3 (counts as dc), dc in next 2 dc, *(2 dc, ch 2, 2 dc) in next ch-2 sp, dc in next 3 dc; rep from * 2 more times, (2 dc, ch 2, 2 dc) in next ch-2 sp, join. (28 dc, 4 ch-2 sps)
Rnd 3: Ch 1, *sc in each st across to corner, 3 sc in corner sp; rep from * 3 more times, sc in each st to end, join. (40)`,
		[
			[12, 4, 4],
			[28, 4, 4],
			[40, 0, 0]
		]
	],
	[
		'UK terms',
		`Rnd 1: Ch 3 (counts as tr), 2 tr in MR, *ch 2, 3 tr in MR; rep from * 2 more times, ch 2, join. (12 tr, 4 ch-2 sps)
Rnd 2: Ss to corner, ch 3 (counts as tr), 2 tr in same sp, ch 1, *(3 tr, ch 2, 3 tr) in next ch-2 sp, ch 1; rep from * 2 more times, (3 tr, ch 2) in same sp as beg ch-3, join. (24 tr, 4 ch-1 sps, 4 ch-2 sps)`,
		[
			[12, 4, 4],
			[24, 8, 4]
		],
		'UK'
	]
];

describe('granny squares', () => {
	it.each(WAYS)('reads one with %s', (_, text, sums, terms) => {
		const { part, rows, problems } = work(text, terms);
		expect(problems).toEqual([]);
		expect(rows.map(sum)).toEqual(sums);
		// Written short and read back, it makes the same stitches.
		const again = part.lines.map((l, i) =>
			shortLine(
				l,
				rows.filter((r) => r.line === i),
				terms
			)
		);
		const back = work(again.join('\n'), terms);
		expect(back.problems, again.join('\n')).toEqual([]);
		expect(back.rows.map(sum)).toEqual(sums);
	});
	it('works a repeat the number of times the count needs', () => {
		const { rows, problems } = work(
			'Rnd 1: Ch 3 (counts as dc), 2 dc in MR, *ch 2, 3 dc in MR; rep from * 3 times, ch 2, join. (12 dc, 4 ch-2 sps)'
		);
		expect(sum(rows[0])).toEqual([12, 4, 4]);
		expect(problems).toEqual([]);
	});
	it('writes one of any size that adds up', () => {
		for (const n of [1, 2, 7]) {
			const { rows, problems } = work(grannySquare(n, ['A', 'B']));
			expect(problems).toEqual([]);
			expect(sum(rows.at(-1)!)[0]).toBe(12 * n);
		}
	});
	it('lies flat and square, with holes to see through', () => {
		const { rows } = work(grannySquare(4));
		const { stitches, open } = layOut(rows);
		expect(open).toBe(true);
		const last = stitches.filter((s) => s.row === rows.length - 1 && !s.made.travel);
		const [x, y, z] = [0, 1, 2].map((k) => {
			const all = last.map((s) => s.top[k]);
			return Math.max(...all) - Math.min(...all);
		});
		expect(y).toBeLessThan(0.5);
		expect(x / z).toBeCloseTo(1, 1);
		// A circle would reach as far across the corners as along the sides.
		const across = Math.max(...last.map((s) => Math.hypot(s.top[0], s.top[2]))) * 2;
		expect(across / x).toBeGreaterThan(1.2);
	});
	it('sets a corner out as one place, with what goes in it', () => {
		const { part } = work(grannySquare(2));
		const [repeat] = setOut(part.lines[1], 'US').filter((b) => b.kind === 'repeat');
		const [corner] = repeat.list;
		expect(corner.words).toBe('In the next chain-2 space');
		expect(corner.inside!.map((d) => d.words)).toEqual([
			'3 double crochets',
			'Chain 2',
			'3 double crochets'
		]);
		expect(corner.inside![0].drawing).toEqual({ of: 'space', stitch: 'dc', count: 3 });
	});
});
