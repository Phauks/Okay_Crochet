/** The common ways of writing a round. Every line here was written for these tests. */
import { describe, expect, it } from 'vitest';
import { howTo, sayStitch } from './english.ts';
import { sayLine } from './exact.ts';
import { parseLine, parsePattern } from './parse.ts';
import type { Made } from './pattern.ts';
import { setOut } from './set-out.ts';
import { workPart } from './work.ts';
import { yarnsOf } from './yarn.ts';

const read = (text: string) =>
	parsePattern(text).parts.map((part) => {
		const { rows, problems } = workPart(part);
		return {
			name: part.name,
			counts: rows.map((r) => r.made.length),
			problems: problems.map((p) => p.text),
			rows,
			part
		};
	});
const clean = (text: string) => {
	const [one] = read(text);
	expect(one.problems, text).toEqual([]);
	return one;
};

describe('a round written many ways', () => {
	it.each([
		['(sc in next st, inc in next st) repeat 6 times', 12, 18],
		['(1sc, 1inc)*6', 12, 18],
		['*Sc 1, inc 1* x6', 12, 18],
		['*Sc 1, inc 1* 6x', 12, 18],
		['*sc 1, inc 1* repeat around', 12, 18],
		['1 sc, inc, repeat 6 times', 12, 18],
		['sc, inc, repeat around', 12, 18],
		['6x (sc, inc)', 12, 18],
		['(sc, inc) x6 times', 12, 18],
		['*sc in next st, 2 sc in next* around', 12, 18],
		['6inc', 6, 12],
		['6 x inc', 6, 12],
		['inc in all 6 st', 6, 12],
		['dec 6 times', 12, 6],
		['6dec', 12, 6],
		['6 invdec', 12, 6],
		['sc2tog around', 12, 6],
		['sc in all 12 st', 12, 12],
		['sc evenly around', 12, 12],
		['sc in next 4, dec x 2, sc in next 4', 12, 10],
		['12 sc in both loops', 12, 12],
		['sc around, do not join', 12, 12],
		['12 sc, place marker', 12, 12],
		['skip 1 st, sc in rem sts', 12, 11],
		['sc in remaining 12 sts', 12, 12],
		['sc in each st to end of round', 12, 12],
		['dec, sc to last 2 sts, dec', 12, 10],
		['*sc, inc* across to last 2 sts, 2 sc', 12, 17],
		['(hdc, hdc inc) x 6', 12, 18],
		['3 hdc dec, 6 hdc', 12, 9]
	])('%s', (words, below, made) => {
		const { counts } = clean(`Rnd 1: ${below} sc in MR (${below})\nRnd 2: ${words} (${made})`);
		expect(counts).toEqual([below, made]);
	});

	it('takes a dash after the number for what it is', () => {
		expect(clean('R1 - 6 SC in MR (6)\nR2 - INC x6 (12)\nR3 - R5 - SC around (12)').counts).toEqual(
			[6, 12, 12, 12, 12]
		);
		expect(sayLine(parseLine('R1 - 6 SC in MR (6)'))).toBe(
			'Round 1: 6 single crochets in a magic ring. That makes 6 stitches.'
		);
		expect(clean('Rnd 1: 6 sc in MR (6)\nRnd 2 - 6: sc around (6)').counts).toHaveLength(6);
	});
	it('reads rounds that are only numbered', () => {
		const text = '1. 6 sc into magic circle (6)\n2. inc x 6 (12)\n3-4. sc 12 (12)\n5. dec x 6 (6)';
		const { counts, part } = clean(text);
		expect(counts).toEqual([6, 12, 12, 12, 6]);
		expect(sayLine(part.lines[2])).toBe(
			'Rounds 3 to 4: 12 single crochets. That makes 12 stitches in each one.'
		);
		const flat = clean(
			'1. Ch 11\n2. sc in 2nd ch from hook, sc in each ch across (10)\n3. ch 1, turn, sc across (10)'
		);
		expect(flat.rows.map((r) => r.kind)).toEqual(['chain', 'row', 'row']);
	});
	it("doesn't take a numbered list of anything else for rounds", () => {
		const [body, ...more] = read(
			'Body\nRnd 1: 6 sc in MR (6)\n\nFinishing\n1. Sew on the ears.\n2. Chain 10 for a loop.\n3. Weave in ends.'
		);
		expect([body.counts, more.length]).toEqual([[6], 0]);
	});
	it('keeps rounds with no count apart from what comes next', () => {
		const parts = read(
			'Ears - make 2\nRnd 1: 6 sc in MR\nRnd 2: inc around\nSl st to next st and fasten off.\nTail:\nRnd 1: 5 sc in MR\nRnd 2: sc around\nStuff lightly'
		);
		expect(parts.map((p) => [p.name, p.counts, p.problems])).toEqual([
			['Ears', [6, 12], []],
			['Ears', [6, 12], []],
			['Tail', [5, 5], []]
		]);
	});
	it("doesn't name a part after something to do", () => {
		expect(
			read(
				'Body\nRnd 1: 6 sc in MR (6)\nRnd 2: sc around (6)\nStuff the body\nRnd 3: sc around (6)'
			).map((p) => p.name)
		).toEqual(['Body']);
	});
});

describe('flat pieces', () => {
	it('counts the chains passed over as a stitch when the pattern does', () => {
		for (const first of [
			'Dc in 4th ch from hook (first 3 chs count as dc), dc in each ch across. (18 dc)',
			'Dc in the 4th chain from the hook and in each chain across. (18 dc)'
		]) {
			const { counts, rows } = clean(
				`Ch 20\nRow 1: ${first}\nRow 2: Ch 3 (counts as dc), turn. Skip first st, dc in next 16 sts, dc in top of turning ch. (18 dc)\nRow 3: Ch 3 (counts as dc), turn, dc in next st and in each st across. (18 dc)`
			);
			expect(counts).toEqual([20, 18, 18, 18]);
			expect(sayStitch(rows[1].made[0], rows[1])).toBe(
				'The 3 chains you passed over count as a double crochet'
			);
		}
		// Without a count or a word about it, nothing is added.
		expect(clean('Ch 20\nRow 1: Dc in 4th ch from hook and in each ch across.').counts[1]).toBe(17);
	});
	it('starts from a chain that is numbered as the first row', () => {
		expect(
			clean('Row 1: Ch 21.\nRow 2: Sc in 2nd ch from hook and in each ch across. (20)').counts
		).toEqual([21, 20]);
	});
	it("doesn't count the next row's chain in this one", () => {
		expect(
			clean(
				'Ch 11\nRow 1: Sc in 2nd ch from hook and in each ch across, ch 1, turn (10)\nRow 2: sc across, ch 1, turn\nRow 3: 10 sc'
			).counts
		).toEqual([11, 10, 10, 10]);
	});
	it('stops before the last few stitches, and says so when nothing is done with them', () => {
		const text =
			'Ch 11\nRow 1: Sc in 2nd ch from hook and in each ch across (10)\nRow 2: ch 1, turn, sc to last 2 sts';
		expect(read(text)[0].problems).toEqual([
			'This stops 2 short of the end of the row below, which has 10 stitches.'
		]);
	});
});

describe('one loop only', () => {
	const second = (words: string): Made[] =>
		clean(`Rnd 1: 12 sc in MR (12)\nRnd 2: ${words}`).rows[1].made;
	it.each([
		['BLO 12 sc (12)', 'back'],
		['sc in BLO around (12)', 'back'],
		['(BLO) sc in each st around (12)', 'back'],
		['sc in back loop only of each st around (12)', 'back'],
		['Working in front loops only, sc around (12)', 'front'],
		['in the front loops only, (sc, inc) x 6 (18)', 'front']
	])('%s', (words, loop) => {
		expect(new Set(second(words).map((m) => m.loop))).toEqual(new Set([loop]));
	});
	it('is only for the stitches it names', () => {
		const loops = second('(sc in FLO, sc) x 6 (12)').map((m) => m.loop);
		expect(loops.slice(0, 4)).toEqual(['front', undefined, 'front', undefined]);
	});
	it("flags what it can't be sure of", () => {
		// The first five, or all of them?
		expect(parseLine('Rnd 4: BLO sc 5, inc, sc 6 (13)').unread).toBe('blo sc 5');
		// These are loops of another round.
		expect(parseLine('Rnd 7: 14 sc in the unused front loops of Rnd 5 (14)').unread).toBeDefined();
	});
	it('says which loop that is', () => {
		const [m] = second('sc in BLO around (12)');
		const [row] = clean('Rnd 1: 12 sc in MR (12)').rows;
		expect(sayStitch(m, { ...row, start: 'previous' })).toBe(
			'Single crochet in the next stitch, under the back loop only'
		);
		expect(howTo(m)[0]).toContain('farther from you');
		const line = parseLine('Rnd 2: BLO sc around (12)');
		expect(sayLine(line)).toBe(
			'Round 2: In the back loops only, single crochet around. That makes 12 stitches.'
		);
		const [first] = setOut(line);
		expect(first.kind === 'do' && first.list[0].means).toContain('farther from you');
	});
});

describe('changing yarn by its color', () => {
	it('follows the words, before a round, in it or between two', () => {
		const { part, rows } = clean(
			'Rnd 1: With gray yarn, 6 sc in MR (6)\nRnd 2: sc around, change to white (6)\nRnd 3: sc around (6)\nChange to dark brown.\nRnd 4: sc around (6)'
		);
		expect(yarnsOf(part, rows).map((y) => y.said)).toEqual(['gray', 'gray', 'white', 'dark brown']);
	});
	it("doesn't take any other word for a color", () => {
		expect(parseLine('Rnd 1: With a smaller hook, 6 sc in MR (6)').unread).toBeDefined();
	});
});

describe('repeats set out in a box', () => {
	it.each([
		['Rnd 3: *Sc 1, inc 1* x6 (18)', '6 times'],
		['Rnd 3: 1 sc, inc, repeat 6 times (18)', 'Repeat 6 times'],
		['Rnd 3: (sc, inc) repeat 6 times (18)', 'Repeat 6 times'],
		['Rnd 3: (sc, inc) twice (18)', 'Twice'],
		['Rnd 3: Ch 1, sc, inc, repeat around, join (18)', 'Repeat around']
	])('%s', (text, times) => {
		const box = setOut(parseLine(text)).find((b) => b.kind === 'repeat');
		expect(box && 'times' in box && [box.times, box.list.length]).toEqual([times, 2]);
	});
	it('says what an increase is in the stitch it names', () => {
		expect(sayLine(parseLine('Rnd 3: hdc inc x 6 (12)'))).toBe(
			'Round 3: Half double crochet increase (2 half double crochets in 1 stitch) 6 times. That makes 12 stitches.'
		);
	});
	it("says a reminder not to join, and nothing about joining's how", () => {
		expect(sayLine(parseLine('Rnd 3: sc around, do not join (12)'))).toBe(
			'Round 3: Single crochet around, do not join. That makes 12 stitches.'
		);
	});
});
