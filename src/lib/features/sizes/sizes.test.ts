import { describe, expect, it } from 'vitest';
import { changed, readPattern, withLine } from '../library/read-pattern.ts';
import { newSaved } from '#lib/core/library/saved.ts';
import { parsePattern } from '#lib/core/crochet/parse.ts';
import { settleLine } from '#lib/core/crochet/sizes.ts';
import { workPart } from '#lib/core/crochet/work.ts';

const line = (text: string, of: number, on: number) => settleLine(text, of, on).text;

describe('a number for each size', () => {
	it.each([
		['Ch 64 (68, 72).', 3, 1, 'Ch 68.'],
		['Ch 64 (68, 72, 80) (84, 88, 88) and turn', 7, 4, 'Ch 84 and turn'],
		['Ch 64 [68, 72] {80, 84}', 5, 3, 'Ch 80'],
		['Ch 64[68, 72]', 3, 2, 'Ch 72'],
		['Ch 60/66/72', 3, 1, 'Ch 66'],
		['Ch 60-66-72-78', 4, 3, 'Ch 78'],
		['Ch 60 - 66 - 72', 3, 0, 'Ch 60'],
		[
			'Rnds 7-10 (11, 12): sc in each st around (30 (36, 42))',
			3,
			1,
			'Rnds 7-11: sc in each st around (36)'
		],
		['Rnds 7-10 (8-12, 9-14): sc in each st around', 3, 2, 'Rnds 9-14: sc in each st around'],
		['Rnd 2: (3 (4, 5) sc, inc) x 6 [30 (36, 42) sts]', 3, 2, 'Rnd 2: (5 sc, inc) x 6 [42 sts]'],
		['Rnd 2: inc x 6 (12, 14, 16)', 3, 1, 'Rnd 2: inc x 6 (14)'],
		['Rnd 2: inc x 6 (7, 8) (12, 14, 16 sts)', 3, 0, 'Rnd 2: inc x 6 (12 sts)'],
		['Rnd 2: inc x 6 (7) (12 (14))', 2, 1, 'Rnd 2: inc x 7 (14)'],
		['Rnd 2: inc x 6 (12)', 2, 1, 'Rnd 2: inc x 6 (12)'],
		['Rnd 2: inc x 6 (12 sts), join', 2, 1, 'Rnd 2: inc x 6 (12 sts), join'],
		['Ch 30 (36)', 2, 1, 'Ch 36'],
		['Row 2: sc in next - (2, 4) sts, inc', 3, 0, 'Row 2: sc in next 0 sts, inc'],
		['Work until it measures 8 1/2 (9, 9 1/2)" long', 3, 0, 'Work until it measures 8 1/2" long'],
		['Work until it measures 8½" (9", 9½")', 3, 2, 'Work until it measures 9½"'],
		['Yarn: 7 (8, 9) skeins of blue', 3, 2, 'Yarn: 9 skeins of blue']
	])('%s, %i sizes, size %i', (text, of, on, says) => {
		expect(line(text, of, on)).toBe(says);
	});
	it('flags a list with too few numbers rather than guessing', () => {
		expect(settleLine('Ch 60 (66, 72)', 4, 0).unclear).toContain('3 numbers');
	});
});

const HAT = `Sample hat

Sizes: S (M, L)
To fit head: 18 (20, 22) inches
Gauge: 14 sts x 10 rnds = 4 inches in hdc
Yarn: 90 (110, 130) yards of medium yarn
Hook: 5 mm

Hat
Rnd 1: 8 hdc in MR (8)
Rnd 2: 2 hdc in each st around (16)
Rnd 3: (1 hdc, 2 hdc in next st) x 8 (24)
Size L only: Rnd 4: (2 hdc, 2 hdc in next st) x 8 (32)
Rnds 5-6 (7, 8): hdc in each st around (24 (24, 32))

Choose one of these edges.
Option 1: Plain edge
Rnd 9: sl st in each st around (24 (24, 32)). Fasten off.
Option 2: Tall edge
Rnd 9: hdc in each st around (24 (24, 32))
Rnd 10: sl st in each st around (24 (24, 32)). Fasten off.

Strap
Ch 10 (12,
14).
Row 1: Sc in 2nd ch from hook and in each ch across (9 (11, 13))

Finishing:
• Sew 2 (3, 4) buttons on.`;
const read = (size?: string, options?: Record<string, string>) =>
	readPattern({ text: HAT, terms: 'US', size, options });
const EDGE = 'Plain edge / Tall edge';

describe('a pattern in several sizes', () => {
	it('names the sizes, what they fit and which is showing', () => {
		expect(read().pattern.sizes).toEqual({
			key: 'size',
			names: ['S', 'M', 'L'],
			on: 0,
			chosen: false,
			at: 1,
			fits: ['18 inches', '20 inches', '22 inches']
		});
		expect(read('M').pattern.sizes).toMatchObject({ on: 1, chosen: true });
	});
	it.each([
		['S', 6, 24],
		['M', 7, 24],
		['L', 8, 32]
	])('works size %s, with its own rounds and counts', (size, last, count) => {
		const { pattern, worked } = read(size);
		expect(worked.flatMap((w) => w.problems)).toEqual(
			// Nothing says rounds 7 and 8 are skipped for the smaller sizes, so that stays flagged.
			last === 8 ? [] : [expect.objectContaining({ what: 'missing' })]
		);
		expect(pattern.parts.map((p) => p.name)).toEqual(['Hat', 'Strap']);
		expect(worked[0].rows.find((r) => r.number === last)?.made).toHaveLength(count);
		expect(worked[0].rows.some((r) => r.number === 4)).toBe(size === 'L');
	});
	it('settles the yarn, the gauge, the finishing and a list that wrapped', () => {
		const { pattern, worked } = read('L');
		expect(pattern.about.map((a) => [a.kind, a.text])).toEqual([
			['measures', 'To fit head: 22 inches'],
			['gauge', 'Gauge: 14 sts x 10 rnds = 4 inches in hdc'],
			['needs', 'Yarn: 130 yards of medium yarn'],
			['needs', 'Hook: 5 mm']
		]);
		expect(pattern.finishing).toEqual(['Sew 4 buttons on.']);
		expect(worked[1].rows[0].made).toHaveLength(14);
	});
	it('settles measurements and yarn amounts listed under a heading or beside the colors', () => {
		const text = `Sizes: S (M, L)\nFinished size around: 16 (18, 21) inches\nYarn:\nA = yellow yarn\nFor the striped one:\n85 (110, 160) yards of medium yarn\n\nHat:\n${ROUNDS}`;
		const { about } = parsePattern(text, 'US', { size: 'M' });
		expect(about.map((a) => a.text)).toEqual([
			'Finished size around: 18 inches',
			'For the striped one:',
			'110 yards of medium yarn'
		]);
	});
	it('gives the option chosen, and only that one', () => {
		expect(read('L').pattern.options).toEqual([
			{ key: EDGE, names: ['Plain edge', 'Tall edge'], on: 0, chosen: false }
		]);
		const rows = (o?: string) => read('L', o ? { [EDGE]: o } : undefined).worked[0].rows.length;
		expect([rows(), rows('Plain edge'), rows('Tall edge')]).toEqual([9, 9, 10]);
	});
	it('changes the printed line, keeping every size', () => {
		const { pattern } = read('M');
		const spot = pattern.parts[0].lines.findIndex((l) => l.from === 5);
		expect(pattern.parts[0].lines[spot].printed).toContain('5-6 (7, 8)');
		const now = withLine(HAT, pattern, { part: 0, line: spot }, 'Rnds 5-7 (8, 8): hdc around');
		expect(now).toBe(HAT.replace(/Rnds 5-6.*/, 'Rnds 5-7 (8, 8): hdc around'));
		const step = withLine(HAT, pattern, { step: 0 }, 'Sew 1 button on.');
		expect(step).toContain('• Sew 1 button on.');
	});
	it('changes the chosen option and not the same line in the other', () => {
		const text = HAT.replace('Rnd 9: sl st in', 'Rnd 9: hdc in').replace(
			' (24 (24, 32)). Fasten off.\nOption 2',
			' (24 (24, 32))\nOption 2'
		);
		const { pattern } = readPattern({
			text,
			terms: 'US',
			size: 'L',
			options: { [EDGE]: 'Tall edge' }
		});
		const spot = pattern.parts[0].lines.findIndex((l) => l.from === 9);
		const now = withLine(text, pattern, { part: 0, line: spot }, 'Rnd 9: changed');
		expect(now.indexOf('changed')).toBeGreaterThan(now.indexOf('Option 2'));
	});
	it('keeps your round when the size changes', () => {
		const saved = { ...newSaved({ text: HAT, terms: 'US' }, 'a', 0), size: 'M', places: [48] };
		expect(changed(saved, { size: 'L' }).places?.[0]).toBe(48 + 32);
	});
});

const problems = (text: string, size?: string, options?: Record<string, string>) =>
	parsePattern(text, 'US', { size, options }).parts.flatMap((p) => workPart(p).problems);
const ROUNDS = 'Rnd 1: 6 (7, 8) sc in MR (6 (7, 8))\nRnd 2: inc x 6 (7, 8) (12 (14, 16))';

describe('finding the sizes', () => {
	const names = (first: string, rest = ROUNDS) => parsePattern(`${first}\n${rest}`).sizes?.names;
	it.each([
		['Sizes: Small (Medium, Large)', ['Small', 'Medium', 'Large']],
		['Size: XS, S and M', ['XS', 'S', 'M']],
		['SIZES\nS - M - L', ['S', 'M', 'L']],
		['Sizes: S/M (L/XL, 2X/3X)', ['S/M', 'L/XL', '2X/3X']],
		['Sizes: 0-3 (3-6, 6-12) months', ['0-3 months', '3-6 months', '6-12 months']],
		['Sizes: A (B, C)', ['A', 'B', 'C']],
		[
			'Directions are for size Small. Changes for Medium and Large are in parentheses.',
			['Small', 'Medium', 'Large']
		],
		['A toy ball', ['1st size', '2nd size', '3rd size']]
	])('%s', (first, all) => expect(names(first)).toEqual(all));
	it.each([
		'Size: 5 inches (12 cm)',
		'Size: one size (adult)',
		'Size: 4 mm (G) hook',
		'Size: Small (Medium)'
	])('sees no sizes in "%s" when the rounds have none', (first) =>
		expect(names(first, 'Rnd 1: 6 sc in MR (6)\nRnd 2: inc x 6 (12)')).toBeUndefined()
	);
});

describe('lines for some sizes or options', () => {
	const sized = `Sizes: S (M, L)\n${ROUNDS}\n`;
	it('skips a round for other sizes without calling it missing', () => {
		const text = `${sized}Rnd 3 (size L only): sc in each st around (16)\nSizes S and M only: Rnd 4: sc in each st around (12 (14, 16))\nRnd 5: sc in each st around`;
		expect(['S', 'M', 'L'].map((s) => problems(text, s))).toEqual([[], [], []]);
	});
	it('holds a heading for one size until all sizes', () => {
		const text = `${sized}Sizes M-L only:\nRnd 3: sc in each st around\nAll sizes:\nRnd 4: sc in each st around`;
		expect(problems(text, 'S')).toEqual([]);
		expect(
			parsePattern(text, 'US', { size: 'L' }).parts[0].lines.filter((l) => l.kind === 'round')
		).toHaveLength(4);
	});
	it('flags what it cannot place', () => {
		const what = (more: string) => problems(sized + more, 'M').map((p) => p.what);
		expect(what('Size Tall only: Rnd 3: sc in each st around')).toEqual(['unclear']);
		expect(what('Size S only:\nRnd 3: sc in each st around\nRnd 4: sc in each st around')).toEqual([
			'unclear'
		]);
		expect(what('Rnd 3: sc in next 6 (7, 8) sts, sc in next 6 (7, 8, 9, 10) sts')).toContain(
			'unclear'
		);
	});
	const choice =
		'Piece\nRnd 1: 6 sc in MR (6)\nOption A: Short\nRnd 2: inc x 6 (12)\nOption B: Long\nRnd 2: inc x 6 (12)\n';
	it('flags rounds after the last option, which could be for both', () => {
		const text = `${choice}Rnd 3: sc in each st around (12)`;
		const what = (o: string) => problems(text, undefined, { 'Short / Long': o }).map((p) => p.what);
		expect(what('Short')).toEqual(['unclear']);
		expect(what('Long')).toEqual([]);
	});
	it('ends it where the pattern says so', () => {
		const { parts } = parsePattern(
			`${choice}Rnd 3: sc in each st around (12)\nBoth options:\nRnd 4: sc in each st around`
		);
		expect(parts[0].lines.map((l) => l.from)).toEqual([1, 2, 4]);
	});
});
