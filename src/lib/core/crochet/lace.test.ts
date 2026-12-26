import { describe, expect, it } from 'vitest';
import { sayLine, sayNote } from './exact.ts';
import { sayBefore, sayStitch } from './english.ts';
import { parseLine, parsePattern } from './parse.ts';
import { inOneRun, setOut } from './set-out.ts';
import { layOut } from './shape.ts';
import { shortLine } from './short.ts';
import { nameOfStep, stepsOf } from './steps.ts';
import { workPart } from './work.ts';

const work = (text: string) => {
	const [part] = parsePattern(text).parts;
	const { rows, problems } = workPart(part);
	return { part, rows, problems: problems.map((p) => p.text) };
};
const problems = (text: string) => work(text).problems;

/** Made up for these tests, in the way lace patterns are written. */
const STAR = `Coaster Star

Pattern
Base: Ch 4, join with slst to first chain (circle made)
R1 ch 3 (counts as dc), dc in circle, *ch 2, 2dc in circle*, repeat *-* a total of 3 times, ch 2, join with slst to top of initial ch-3 (8 dcs, 4 ch-2 spaces)
R2 slst into next dc, ch 3 (counts as dc), 2 dc in 1 st ch of ch-2 sp, ch 3, sk next dc, *dc in next dc, 2 dc in 1st ch of ch-2 sp, ch 3, sk next dc. Repeat *-* 3 times, join with slst in top of initial ch-3. (12 dcs, 4 ch-3 spaces)
R3 ch 2, dc in next dc (counts as dc2tog), dc next dc (point made), ch 5, *dc2tog, dc in next st, ch 5*. Repeat *-* 3 times, join with slst to top of initial dc2tog. (4 dcs, 4 dc2tog, 4 ch-5 spaces)
R4 ch 1 (does not count as a st), *sk next dc2tog, sc in next dc, **ch 3, sc into ch-5 sp**. Repeat **-** 1 times, ch 3*. Repeat *-* 4 times, join with slst in top of initial sc. (8 scs, 8 ch-3 sps)
R5 slst into each of the next 2 chs, *3 sc into next sp, ch 1, sc in next ch-3
© Someone 2020
sp, ch 1*. Repeat *-* 4 times, join. (16 scs, 8 ch-1s)
R6 sl st in next sc, sc in same sc, *ch 2, sk scs, 2 dc in next ch-1 sp, ch 2, sc in next sc*. Repeat *-* 4 times, replacing final sc in last repeat with a slst in top of initial sc. (4 scs, 8 dcs, 8 ch-2 spaces)
© Someone 2020`;

describe('lace', () => {
	const star = work(STAR);
	it('works every round into the stitches and spaces it names', () => {
		expect(star.part.name).toBe('Piece');
		expect(star.part.lines.map((l) => l.unread).filter(Boolean)).toEqual([]);
		expect(star.rows.slice(0, 5).map((r) => r.made.length)).toEqual([4, 16, 25, 28, 32]);
	});
	it('finds nothing wrong until a round that is wrong', () => {
		expect(workPart(star.part).problems.map((p) => p.row)).toEqual([6]);
	});
	it('goes around the whole of a space, or into one chain of it', () => {
		const [, , two, , four] = star.rows;
		// R1 is dc dc, ch ch, four times over. The first stitch moves along to the second dc.
		expect(two.made[0]).toMatchObject({ stitch: 'slst', travel: true, into: [1] });
		expect(two.made[1]).toMatchObject({ stitch: 'dc', chains: 3, into: [1] });
		expect(two.made[2].into).toEqual([2]);
		const around = four.made.find((m) => m.space);
		expect(around).toMatchObject({ stitch: 'sc', space: 5 });
	});
	it('comes back round to the stitches passed at the start', () => {
		const [, , two] = star.rows;
		expect(two.used).toBeGreaterThan(two.below - 1);
	});
	it('keeps a line whole when the foot of a page falls in the middle of it', () => {
		const five = star.part.lines.find((l) => l.from === 5)!;
		expect(five.source).not.toContain('Someone');
		expect(five.tally).toEqual([
			{ count: 16, stitch: 'sc' },
			{ count: 8, space: 1 }
		]);
	});
	it('lies flat, with each round further out', () => {
		const { rows, problems } = work(
			`${START}R3 *3 dc in next sp, ch 5*. Repeat *-* 6 times, join. (18 dcs, 6 ch-5 spaces)
R4 *5 dc in next sp, ch 6*. Repeat *-* 6 times, join. (30 dcs, 6 ch-6 spaces)`
		);
		expect(problems).toEqual([]);
		const { stitches } = layOut(rows);
		expect(stitches.every((s) => s.top.every(Number.isFinite))).toBe(true);
		const heights = stitches.map((s) => s.top[1]);
		expect(Math.max(...heights) - Math.min(...heights)).toBeLessThan(0.01);
		const out = rows.map((_, r) => {
			const all = stitches.filter((s) => s.row === r);
			return all.reduce((sum, s) => sum + Math.hypot(s.top[0], s.top[2]), 0) / all.length;
		});
		expect(out).toEqual(out.toSorted((a, b) => a - b));
	});
	it('means the same in abbreviations', () => {
		star.part.lines.forEach((line, i) => {
			if (line.kind === 'note' || line.kind === 'chain') return;
			const short = shortLine(
				line,
				star.rows.filter((r) => r.line === i)
			);
			expect({ ...parseLine(short), source: '' }, short).toEqual({
				...line,
				source: '',
				at: undefined
			});
		});
	});
	it('says what to do at each kind of stitch', () => {
		const [, one, two, three, four] = star.rows;
		expect(sayStitch(one.made[0], one)).toBe('Chain 3, which counts as a double crochet');
		expect(sayStitch(two.made[0], two)).toBe('Slip stitch into the next one, to move along');
		expect(sayStitch(three.made[0], three)).toBe(
			'Chain 2, then double crochet in the next stitch. Together they count as 1'
		);
		expect(
			sayStitch(
				four.made.find((m) => m.space)!,
				four
			)
		).toBe('Single crochet around the next chain-5 space');
		expect(sayBefore(star.part, star.rows, 1)).toBe(
			'Slip stitch into the first chain to close the ring.'
		);
	});
});

const START =
	'R1 ch 3 (counts as dc), 11 dc in circle, join (12)\nR2 ch 3 (counts as dc), dc in next dc, ch 2, *dc in next 2 dc, ch 2*, repeat *-* 5 times, join (12 dcs, 6 ch-2 spaces)\n';

describe('lace that disagrees with itself', () => {
	it('says when only the printed count is wrong', () =>
		expect(
			problems(`${START}R3 *sc in ch-2 sp, ch 4*. Repeat *-* 6 times, join. (9 scs, 6 ch-4 spaces)`)
		).toEqual([
			'The pattern says 9 single crochets, but this works out to 6 single crochets. The stitches fit the round below, so the printed count may be the mistake.'
		]));
	it('says when "more" is one too many, and carries on with what fits', () => {
		const { rows, problems } = work(
			`${START}R3 ch 3 (counts as dc), dc in next dc, ch 3, *dc in next 2 dc, ch 3*. Repeat *-* 5 more times, join. (12 dcs, 6 ch-3 spaces)\nR4 *sc in next sp, ch 5*. Repeat *-* 6 times, join. (6 scs, 6 ch-5 spaces)`
		);
		expect(problems).toEqual([
			'It says "5 more times", but the stitch count and the round below only fit 5 times in all. That\'s how it\'s worked here.'
		]);
		expect(rows[2].made.filter((m) => m.stitch === 'dc')).toHaveLength(12);
	});
	it('notices a stitch missing between two lengths of chain', () =>
		expect(
			problems(
				`${START}R3 *sc in next sp, ch 4, ch 3*. Repeat *-* 6 times, join. (6 scs, 6 ch-4 spaces, 6 ch-3 spaces)`
			)
		).toEqual(['Chain 4 runs straight into chain 3 here. A stitch may be missing between them.']));
	it("flags a space that isn't there", () =>
		expect(
			problems(
				`${START}R3 *sc in next ch-7 sp, ch 4*. Repeat *-* 6 times, join. (6 scs, 6 ch-4 sps)`
			)
		).toEqual(["This needs a chain space that the round below doesn't have."]));
	it('repeats to the end by what it goes into', () => {
		const { rows, problems } = work(
			`${START}R3 *sc in next dc, sk next dc, 3 dc in next ch-2 sp; rep from * around, join. (6 scs, 18 dcs)`
		);
		expect(problems).toEqual([]);
		expect(rows[2].made.at(-1)!.repeat).toEqual({ at: 6, of: 6 });
	});
	it('passes over chains when the count leaves them out', () =>
		expect(
			problems(
				'Rnd 1: 6 sc in MR (6)\nRnd 2: *dc in next st, ch 1; rep from * around (6)\nRnd 3: 2 sc in each st around (12)'
			)
		).toEqual([]));
});

describe('lace in plain English', () => {
	it.each([
		[
			'R2 slst into next dc, ch 3 (counts as dc), 2dc in same dc, *ch 2, sk 1dc, 3 dc in next dc*, repeat *-* 5 times, ch 2, join with slst to top of initial ch-3 (18 dcs, 6 ch-2 spaces)',
			'Round 2: Slip stitch into the next double crochet, chain 3 (counts as a double crochet), 2 double crochets in the same double crochet, *chain 2, skip 1 double crochet, 3 double crochets in the next double crochet*, repeat from * to * 5 times, chain 2, join with a slip stitch to the top of the initial chain-3. That makes 18 double crochets, 6 chain-2 spaces.'
		],
		[
			'R9 *2 dc in 1 st ch of ch-2 sp, sk scs and slsts, dc next 3 dc, sk next dc2tog. Repeat *-* 6 times (30 dcs, 6 dc2tog)',
			'Round 9: *2 double crochets in the 1st chain of the chain-2 space, skip single crochets and slip stitches, double crochet in each of the next 3 double crochets, skip the next double crochet 2-together stitch. Repeat from * to * 6 times. That makes 30 double crochets, 6 double crochet 2-together stitches.'
		]
	])('%s', (text, plain) => expect(sayLine(parseLine(text))).toBe(plain));
	it("doesn't explain an increase in the middle of advice", () =>
		expect(sayNote('Inc or dec the number of rows as you like. See https://example.com')).toBe(
			'Increase or decrease the number of rows as you like. See https://example.com.'
		));
	it('boxes a repeat inside a repeat', () => {
		const blocks = setOut(
			parseLine(
				'R7 ch 1, *sc in next dc (eye made), **ch 8, sc in next sp**. Repeat **-** 2 times, sk 1 and sc in next st*. Repeat *-* 6 times, join.'
			)
		);
		const box = blocks.find((b) => b.kind === 'repeat')!;
		expect(box).toMatchObject({ times: '6 times' });
		expect(box.list).toMatchObject([
			{ words: 'Single crochet in the next double crochet', aside: 'Eye made' },
			{
				words: '2 times',
				inside: [{ words: 'Chain 8' }, { words: 'Single crochet in the next space' }]
			},
			{ words: 'Skip 1' },
			{ words: 'And single crochet in the next stitch' }
		]);
		expect(inOneRun(box.list)).toContain('(Chain 8, single crochet in the next space) 2 times');
	});
});

/** One long piece in named stretches, some told only as "repeat". Made up for these tests. */
const SNAKE = `Party Snake
Tail
Make a magic ring with 6 sc.
Rows 1-2: sc around (6)
Row 3: inc around (12)
Humps
Row 4: inc around (24)
Row 5: repeat Row 4 (48)
Row 6: dec around (24)
Stuff the hump.
Row 7: dec around (12)
Repeat to make the second hump, ending on Row 11.
Neck
Row 12: sc around (12)
Repeat Humps Pattern 2 more times.
Ending on Row 20 with 4 humps so far.
Head
Row 21: sc around (12)
Fasten off.`;

describe('stretches of one piece', () => {
	const snake = work(SNAKE);
	it('is one piece with every row worked, and its rows go round', () => {
		expect(parsePattern(SNAKE).parts.map((p) => p.name)).toEqual(['Piece']);
		expect(snake.problems).toEqual([]);
		expect(snake.rows.map((r) => r.number)).toEqual(Array.from({ length: 22 }, (_, i) => i));
		expect(snake.rows.every((r) => r.kind === 'round' && !r.turned)).toBe(true);
		expect(snake.rows.slice(8, 12).map((r) => r.made.length)).toEqual([24, 48, 24, 12]);
	});
	it('names its steps as the pattern does, and says the advice again', () => {
		const steps = stepsOf(snake.part, snake.rows);
		expect(nameOfStep(steps[0])).toBe('Magic ring');
		expect(nameOfStep(steps[8])).toBe('Row 8');
		expect(steps[8].sameAs?.number).toBe(4);
		expect(steps[11].notes.map((l) => snake.part.lines[l].source)).toEqual(['Stuff the hump.']);
	});
	it("flags a repeat whose row numbers don't add up", () =>
		expect(problems(SNAKE.replace('Row 11', 'Row 12'))[0]).toMatch(
			/^I couldn't read "Repeat to make/
		));
	it('leaves separate parts alone', () =>
		expect(
			parsePattern('Head\nRnd 1: 6 sc in MR (6)\n\nBody\nRnd 1: 6 sc in MR (6)').parts.map(
				(p) => p.name
			)
		).toEqual(['Head', 'Body']));
});
