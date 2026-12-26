import { describe, expect, it } from 'vitest';
import { LESSONS } from './lessons.ts';
import { parseLine, parsePattern, type Terms } from './parse.ts';
import type { Line } from './pattern.ts';
import { samePlace } from './place.ts';
import { COASTER_UK, PEBBLE, TOADSTOOL } from './samples.ts';
import { shortLine, shortStitch } from './short.ts';
import { workPart } from './work.ts';

const rowsOf = (text: string, terms: Terms = 'US') =>
	workPart(parsePattern(text, terms).parts[0]).rows;

/** What the line means, without how it was written. */
const meaning = (l: Line) => ({
	...l,
	source: '',
	at: undefined,
	notes: [],
	stated: 0,
	faint: undefined,
	yarn: l.yarn?.code
});

const OTHERS = `Rnd 1: With CA, ch 4, join with a sl st to beg ch to form a ring. Ch 1, 5 sc in ring; join - 5 sts.
Rnd 2: Ch 1, sc in next 2 sts, [dec] 2 times, 2 dc in next st, sc3tog, sk 1, sc in same st; join.
Rnd 3: *sc in next st, ch 1, sk 1; rep from * to last 2 sts, sc in last 2 sts.

Oval
Rnd 1: With CB, ch 6, 2 sc in 2nd ch from hook, sc in next 3 ch, 4 sc in last ch; turn and work in remaining loops on opposite side of beg ch, sc in next 3 loops, 2 sc in next; join.

Eyes
Rnd 1: ch 2, 7 sc in 2nd ch from hook; join.

Claws
Row 1: ch 5, sl st in 2nd ch from hook and next 3 ch; ch 4, sl st in 2nd ch from hook and next 2 ch; join.`;

describe('abbreviations', () => {
	it.each([
		['toadstool', TOADSTOOL, 'US'],
		['pebble', PEBBLE, 'US'],
		['coaster', COASTER_UK, 'UK'],
		['kit', OTHERS, 'US'],
		...LESSONS.map((l) => [l.id, l.practice, 'US'] as const)
	] as [string, string, Terms][])('means the same when read back: %s', (_, text, terms) => {
		for (const part of parsePattern(text, terms).parts) {
			const { rows } = workPart(part);
			part.lines.forEach((line, i) => {
				if (line.kind === 'note') return;
				const short = shortLine(
					line,
					rows.filter((r) => r.line === i),
					terms
				);
				expect(meaning(parseLine(short, terms)), short).toEqual(meaning(line));
			});
		}
	});
	it('shortens whole words', () => {
		const text =
			'Round 1: 6 single crochet in magic ring (6)\nRound 2: 2 single crochet in each stitch around (12)';
		const [part] = parsePattern(text).parts;
		const { rows } = workPart(part);
		expect(shortLine(part.lines[1], [rows[1]])).toBe('Rnd 2: inc in each st around (12)');
		expect(shortStitch(rows[1].made[1], rows[1])).toBe('sc in same st');
		expect(shortStitch(rows[1].made[1], rows[1], 'UK')).toBe('dc in same st');
	});
});

describe('your place after an edit', () => {
	const R1 = 'Rnd 1: 6 sc in MR (6)\n';
	const was = rowsOf(`${R1}Rnd 2: inc x 6 (12)\nRnd 3: sc in each st around (12)`);
	it('stays on the same stitch of the same round', () => {
		const now = rowsOf('Rnd 1: 8 sc in MR (8)\nRnd 2: inc x 8 (16)\nRnd 3: sc in each st around');
		expect(samePlace(was, now, 6 + 12 + 5)).toBe(8 + 16 + 5);
	});
	it('stops at the end of a round that got shorter, and goes on from the end', () => {
		expect(samePlace(was, rowsOf(`${R1}Rnd 2: sc x 6 (6)\nRnd 3: 6 sc`), 6 + 11)).toBe(12);
		const longer = rowsOf(
			`${R1}Rnd 2: inc x 6 (12)\nRnd 3: sc in each st around (12)\nRnd 4: dec x 6 (6)`
		);
		expect(samePlace(was, longer, 30)).toBe(30);
		expect(samePlace(was, rowsOf(R1), 30)).toBe(6);
	});
});
