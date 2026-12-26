import { describe, expect, it } from 'vitest';
import { sayAfter } from './english.ts';
import { sayLine, sayNote } from './exact.ts';
import { parseLine, parsePattern } from './parse.ts';
import { startOf } from './place.ts';
import { PEBBLE, TOADSTOOL } from './samples.ts';
import { workPart } from './work.ts';

const say = (text: string, terms: 'US' | 'UK' = 'US') => sayLine(parseLine(text, terms), terms);

describe('the exact words, spelled out', () => {
	it.each([
		[
			'Rnd 1 (RS): Ch 4, join with a sl st to beg ch to form a ring. Ch 1, 7 sc in ring; join – 7 sts.',
			'Round 1 (right side): Chain 4, join with a slip stitch to the beginning chain to form a ring. Chain 1, 7 single crochets in the ring; join with a slip stitch to the first stitch. That makes 7 stitches.'
		],
		[
			'Rnd 5: Ch 1, [sc in next 3 sts, inc, sc in next st, inc] 3 times; join – 24 sts.',
			'Round 5: Chain 1, [single crochet in each of the next 3 stitches, increase (2 single crochets in 1 stitch), single crochet in the next stitch, increase] 3 times; join with a slip stitch to the first stitch. That makes 24 stitches.'
		],
		[
			'Rnd 6: [sc in next 2 sts, sc2tog (dec made)] 6 times (18)',
			'Round 6: [single crochet in each of the next 2 stitches, single crochet 2 stitches together (decrease made)] 6 times. That makes 18 stitches.'
		],
		[
			'Rnd 1: Ch 6, 2 sc in 2nd ch from hook, sc in next 3 ch, 4 sc in last ch; turn and work in remaining loops on opposite side of beg ch, sc in next 3 loops, 2 sc in next (beg sc); join – 14 sts.',
			'Round 1: Chain 6, 2 single crochets in the 2nd chain from the hook, single crochet in each of the next 3 chains, 4 single crochets in the last chain; turn and work in the remaining loops on the opposite side of the beginning chain, single crochet in each of the next 3 loops, 2 single crochets in the next (beginning single crochet); join with a slip stitch to the first stitch. That makes 14 stitches.'
		],
		[
			'Rnds 8-11: sc in each st around (30)',
			'Rounds 8 to 11: Single crochet in each stitch around. That makes 30 stitches in each one.'
		],
		[
			'Row 1: Ch 9, sc in 2nd ch from hook and in each ch across; turn – 8 sts.',
			'Row 1: Chain 9, single crochet in the 2nd chain from the hook and in each chain across; turn your work. That makes 8 stitches.'
		],
		[
			'Rnd 3: (1 sc, inc) x 6 [18]. Fasten off.',
			'Round 3: (1 single crochet, increase (2 single crochets in 1 stitch)) 6 times. That makes 18 stitches. Fasten off.'
		]
	])('%s', (text, plain) => expect(say(text)).toBe(plain));

	it('calls UK stitches by the names used in the how-tos', () =>
		expect(say('Row 2: 2 tr in next st, dc in next 4 sts, dtr', 'UK')).toBe(
			'Row 2: 2 double crochets in the next stitch, single crochet in each of the next 4 stitches, treble crochet.'
		));

	it('leaves everyday words alone', () => {
		expect(sayNote('Sew the tail between Rnds 3-5. Stuff firmly.')).toBe(
			'Sew the tail between Rounds 3 to 5. Stuff firmly.'
		);
		expect(sayNote('Piece should measure 3 in (7.6 cm) across.')).toBe(
			'Piece should measure 3 in (7.6 cm) across.'
		);
	});

	it('leaves no abbreviation and drops no number', () => {
		for (const text of [TOADSTOOL, PEBBLE])
			for (const part of parsePattern(text).parts)
				for (const line of part.lines) {
					const said = sayLine(line);
					expect(said).not.toMatch(/\b(?:sc|hdc|dc|ch|sts?|inc|dec|rnds?|MR|beg)\b/);
					for (const n of line.source.match(/\d+/g) ?? [])
						expect(said).toMatch(new RegExp(`\\b${n}`));
				}
	});
});

describe('the rest of the page', () => {
	const TOY = `YARN COLORS: CA = grey yarn CB = red yarn Small amount of white yarn.
Note: Ch 1 at the start of each rnd.
TAIL (MAKE 2):
Row 1 (RS): With CB, ch 4, sl st in 2nd ch from hook and next 2 ch; ch 4, sl st in 2nd ch from hook and next 2 ch; join.
Fasten off.
BALL:
Rnd 1: 6 sc in MR (6)
Stuff.
Rnd 2: sc in each st around (6)`;

	it('keeps the yarns and the advice printed before the first part', () =>
		expect(parsePattern(TOY).notes.map((n) => sayNote(n))).toEqual([
			'YARN COLORS: CA = grey yarn. CB = red yarn. Small amount of white yarn.',
			'Note: Chain 1 at the start of each round.'
		]));

	it('joins the lengths of a branching piece when the pattern says to', () => {
		const [tail] = parsePattern(TOY).parts;
		expect(tail.lines[0].join).toBe(true);
		expect(sayLine(tail.lines[0])).toMatch(/^Row 1 \(right side\): With red yarn \(CB\), chain 4/);
		expect(sayAfter(tail, workPart(tail).rows)).toBe('Join with a slip stitch. Fasten off.');
	});

	it('finds where each step begins, notes included', () => {
		const ball = parsePattern(TOY).parts[2];
		const { rows } = workPart(ball);
		expect(ball.lines.map((_, i) => startOf(rows, i))).toEqual([0, 6, 6]);
		expect(startOf(rows, ball.lines.length)).toBe(12);
	});
});
