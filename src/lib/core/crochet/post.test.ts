import { describe, expect, it } from 'vitest';
import { howTo, sayStitch } from './english.ts';
import { sayLine } from './exact.ts';
import { parsePattern, type Terms } from './parse.ts';
import { setOut } from './set-out.ts';
import { shortLine } from './short.ts';
import { lessonsFor } from './stitches-in.ts';
import { workPart } from './work.ts';

/** Every line here is made up for these tests. */
const TUBE = `Ch 24, join with sl st to first ch.
Rnd 1: Ch 2 (does not count as a st), dc in each ch around, join. (24)`;
const RIB = `${TUBE}\nRnd 2: (2 fpdc, 2 bpdc) x 6. (24)`;
const FLAT = `Ch 14.\nRow 1: Dc in 3rd ch from hook and in each ch across, turn. (12)`;

/** The last line of a pattern, worked: "f" for each front one, "b" for each back one, "-" for the rest. */
function last(text: string, terms: Terms = 'US') {
	const [part] = parsePattern(text, terms).parts;
	const { rows, problems } = workPart(part);
	const line = part.lines.at(-1)!;
	const { made } = rows.at(-1)!;
	return {
		line,
		rows: rows.filter((r) => r.line === part.lines.length - 1),
		made,
		sides: made.map((m) => m.post?.[0] ?? '-').join(''),
		problems: problems.map((p) => p.text)
	};
}

describe('reading post stitches', () => {
	const ONE = 'fb'.repeat(12);
	const TWO = 'ffbb'.repeat(6);
	it.each([
		['*FPdc around next st, BPdc around next st; rep from * around, join. (24)', ONE],
		['(fpdc, bpdc) x 12', ONE],
		['[2 FPdc, 2 BPdc] around. (24)', TWO],
		[
			'*front post double crochet around the next dc, back post dc around the post of the next dc; repeat from * around (24 sts)',
			ONE
		],
		['FP dc around each st around. (24 fpdc)', 'f'.repeat(24)],
		['bpdc around', 'b'.repeat(24)],
		[
			'*fpdc around each of next 2 dc, bpdc around each of next 2 dc; rep from * around. (12 fpdc, 12 bpdc)',
			TWO
		],
		['(fpdc2tog, bpdc2tog) x 6 (12)', 'fb'.repeat(6)],
		['(2 fpdc around next st, bpdc around next st) x 12 (36)', 'ffb'.repeat(12)],
		['*fphdc, bphdc* 12 times', ONE],
		['(fptr, dc) x 12', 'f-'.repeat(12)],
		['(dc around the front post of next st, dc in next st) x 12', 'f-'.repeat(12)],
		['*fpdc around next st in previous rnd, dc in next st; rep from * around', 'f-'.repeat(12)]
	])('%s', (words, sides) => {
		const { line, rows, problems, ...got } = last(`${TUBE}\nRnd 2: ${words}`);
		expect(problems).toEqual([]);
		expect(got.sides).toBe(sides);
		const short = last(`${TUBE}\n${shortLine(line, rows)}`);
		expect(short.sides).toBe(sides);
		expect(short.made.map((m) => m.into)).toEqual(got.made.map((m) => m.into));
	});
	it.each([
		'(fptr, bptr) x 12',
		'(RtrF, RtrB) x 12',
		'(raised treble front, raised treble back) x 12',
		'*tr/rf around next st, tr/rb around next st; rep from * around'
	])('in UK terms: %s', (words) => {
		const { sides, made, problems } = last(
			`${TUBE.replace(', dc', ', tr')}\nRnd 2: ${words}`,
			'UK'
		);
		expect(problems).toEqual([]);
		expect(sides).toBe(ONE);
		expect(made[0].stitch).toBe('dc');
	});
	it.each([
		'fpdc around each fpdc and bpdc around each bpdc around. (24)',
		'fpdc in each fpdc, bpdc in each bpdc, join',
		'*fpdc around next 2 fpdc, bpdc around next 2 bpdc; rep from * around',
		'rep rnd 2'
	])('goes by what is below: %s', (words) => {
		const { sides, problems } = last(`${RIB}\nRnd 3: ${words}`);
		expect(problems).toEqual([]);
		expect(sides).toBe(TWO);
	});
	it('works ribbing back and forth between plain edges', () => {
		const { sides, problems } = last(
			`${FLAT}\nRows 2-4: Ch 2, dc in first st, *fpdc around next st, bpdc around next st; rep from * to last st, dc in last st, turn. (12)`
		);
		expect(problems).toEqual([]);
		expect(sides).toBe('-fbfbfbfbfb-');
	});
	it('keeps an explanation of the stitch as a note', () => {
		const { problems } = last(
			`Special stitches:\nFPdc (front post double crochet): yo, insert hook from front to back around post of next st, yo and pull up a loop, [yo, pull through 2 loops] twice.\n\n${TUBE}\nRnd 2: (fpdc, bpdc) x 12`
		);
		expect(problems).toEqual([]);
	});
});

describe('what is flagged, never guessed', () => {
	it.each([
		[
			'a post with no side',
			`${TUBE}\nRnd 2: dc around the post of each st around`,
			"couldn't read"
		],
		[
			'two rounds down',
			`${TUBE}\nRnd 2: fpdc around next dc 2 rnds below, dc in next 23 sts`,
			"couldn't read"
		],
		[
			'a chain space',
			`${TUBE}\nRnd 2: (dc, ch 2) x 24\nRnd 3: fpdc around next ch-2 sp`,
			"couldn't read"
		],
		[
			'a chain',
			'Ch 14.\nRow 1: Fpdc in 3rd ch from hook and in each ch across',
			'no post to go around'
		],
		[
			'a kind it says nothing about',
			`${RIB}\nRnd 3: fpdc around each fpdc around`,
			'another kind below'
		],
		[
			'which side is meant after turning',
			`${FLAT}\nRow 2: Ch 2, (fpdc, bpdc) x 6, turn.\nRow 3: Ch 2, fpdc around each fpdc and bpdc around each bpdc across`,
			'Once you turn'
		]
	])('%s', (_, text, why) => {
		expect(last(text).problems.join(' ')).toContain(why);
	});
});

describe('saying them', () => {
	it.each([
		[
			'*FPdc around next st, BPdc around next 2 sts; rep from * around (24)',
			'Round 2: *front post double crochet around the next stitch, back post double crochet around each of the next 2 stitches; repeat from * around. That makes 24 stitches.'
		],
		[
			'2 fpdc, bpdc2tog',
			'Round 2: 2 front post double crochets, back post double crochet 2 stitches together.'
		],
		[
			'fpdc around post of next st',
			'Round 2: Front post double crochet around the post of the next stitch.'
		]
	])('%s', (words, said) => {
		expect(sayLine(last(`${TUBE}\nRnd 2: ${words}`).line)).toBe(said);
	});
	it('says where the hook goes, once for each side', () => {
		const [block] = setOut(last(`${TUBE}\nRnd 2: (2 fpdc, bpdc, fpdc) x 6`).line);
		const list = block.kind === 'say' ? [] : block.list;
		expect(list.map((d) => d.means?.split(' ')[1])).toEqual(['behind', 'in', undefined]);
		expect(list[0].drawing).toMatchObject({
			of: 'stitches',
			stitch: 'dc',
			post: 'front',
			times: 2
		});
	});
	it('tells you how to make one', () => {
		const { made, rows } = last(`${TUBE}\nRnd 2: (fpdc, bpdc) x 12`);
		expect(sayStitch(made[0], rows[0])).toBe(
			'Front post double crochet around the post of the next stitch'
		);
		expect(howTo(made[0]).join(' ')).toContain('sits in front of the hook');
		expect(howTo(made[1]).join(' ')).toContain('sits behind the hook');
		expect(lessonsFor(`${TUBE}\nRnd 2: (fpdc, bpdc) x 12`, 'US')).toEqual(
			expect.arrayContaining(['front-post', 'back-post'])
		);
	});
	it('reads the count and what follows it with no full stop between', () => {
		const { line, problems } = last(`${TUBE}\nRnd 2: dc in each st around, join. (24) Fasten off.`);
		expect(problems).toEqual([]);
		expect(line.stated).toBe(24);
		expect(line.notes).toEqual(['Fasten off.']);
	});
});
