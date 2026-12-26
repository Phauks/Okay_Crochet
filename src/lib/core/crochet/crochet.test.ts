import { describe, expect, it } from 'vitest';
import { sayLine } from './english.ts';
import { layOut } from './shape.ts';
import { parseLine, parsePattern } from './parse.ts';
import { workPart } from './work.ts';
import { COASTER_UK, MISREAD, PEBBLE, TOADSTOOL } from './samples.ts';

const counts = (text: string, terms: 'US' | 'UK' = 'US') =>
	parsePattern(text, terms).parts.map((p) => {
		const w = workPart(p);
		return { counts: w.rows.map((r) => r.made.length), problems: w.problems.map((x) => x.text) };
	});

describe('reading', () => {
	it.each([
		['Rnd 3: (1 sc, inc) x 6 (18)', 12, 18],
		['Rnd 3: *sc in next st, 2 sc in next st; rep from * around (18)', 12, 18],
		['Round 3: [sc 1, inc] 6 times (18 sts)', 12, 18],
		['R3: *1 sc, inc* repeat around - 18 sts', 12, 18],
		['Rnd 3: inc in each st around (24)', 12, 24],
		['Rnd 3: 2 sc in each stitch around [24]', 12, 24],
		['Rnd 3: (sc2tog) x 6 (6)', 12, 6],
		['Rnd 3: *inv dec; rep from * around (6)', 12, 6],
		['Rnd 3: sc in next 4 sts, 2 inc, sc in next 6 sts (14)', 12, 14],
		[
			'Row 3: Ch 1, sc in first 2 sts, *ch 1, sk 1, sc in next st; rep from * to last 2 sts, sc in last 2 sts, turn. (12)',
			12,
			12
		]
	])('%s', (text, below, made) => {
		const word = text.startsWith('Row') ? 'Row' : 'Rnd';
		const start = `${word} 1: ${below} sc in magic ring (${below})\n${word} 2: sc in each st around (${below})\n`;
		const [part] = counts(start + text);
		expect(part.problems).toEqual([]);
		expect(part.counts).toEqual([below, below, made]);
	});
	it('flags what it cannot read instead of guessing', () => {
		expect(parseLine('Rnd 4: bobble in next st, sc 3 (4)').unread).toBe('bobble in next st');
	});
	it('flags a round it cannot make out, rather than taking it for a note', () => {
		expect(counts('Rnd 1: 6 sc in MR (6)\nRnd ix x 6010)')[0].problems).toEqual([
			'I couldn\'t read "Rnd ix x 6010)".'
		]);
	});
	it('notices a missing round', () => {
		expect(counts('Rnd 1: 6 sc in MR (6)\nRnd 3: inc x 6 (12)')[0].problems).toEqual([
			'Round 2 is missing before this.'
		]);
	});
	it('reads UK terms as US stitches', () => {
		const [part] = counts(COASTER_UK, 'UK');
		expect(part.problems).toEqual([]);
		expect(part.counts).toEqual([12, 24, 36, 48]);
	});
});

describe('the count check', () => {
	it('passes a sound pattern', () => {
		for (const part of [...counts(TOADSTOOL), ...counts(PEBBLE)]) expect(part.problems).toEqual([]);
	});
	it('catches one misread digit', () => {
		expect(counts(MISREAD)[0].problems).toEqual([
			'This needs 60 stitches to work into, but the round below has 30.',
			'The pattern says 24 stitches, but this works out to 54.'
		]);
	});
	it('catches most single-digit misreads in the photographed pattern', () => {
		const lines = PEBBLE.split('\n');
		let tried = 0;
		let caught = 0;
		lines.forEach((l, i) => {
			const body = l.indexOf(':');
			if (!/^R(nd|ow)s? \d/.test(l) || /Rep Rows/.test(l)) return;
			for (const m of l.matchAll(/\d/g)) {
				if (
					m.index < body ||
					/tail/.test(l.slice(m.index, m.index + 7)) ||
					/2nd|2tog/.test(l.slice(m.index, m.index + 4))
				)
					continue;
				for (let d = 0; d <= 9; d++) {
					if (String(d) === m[0]) continue;
					tried++;
					const bad = [...lines];
					bad[i] = l.slice(0, m.index) + d + l.slice(m.index + 1);
					if (counts(bad.join('\n')).some((p) => p.problems.length)) caught++;
				}
			}
		});
		console.log(`misread digits caught: ${caught} of ${tried}`);
		expect(caught / tried).toBeGreaterThan(0.9);
	});
});

describe('plain English', () => {
	it('says a repeat', () => {
		const p = parsePattern(TOADSTOOL).parts[0];
		const w = workPart(p);
		const i = p.lines.findIndex((l) => l.from === 4);
		expect(
			sayLine(
				p.lines[i],
				w.rows.filter((r) => r.line === i)
			)
		).toBe(
			"Do this 6 times: 1 single crochet in each of the next 2 stitches, then 2 single crochets in the next stitch. You'll have 24 stitches, 6 more than before."
		);
	});
});

describe('the shape', () => {
	it('closes a ball and keeps stitches about one stitch apart', () => {
		const { rows } = workPart(parsePattern(PEBBLE).parts[0]);
		const s = layOut(rows);
		const wide = Math.max(...s.stitches.map((p) => Math.hypot(p.top[0], p.top[2])));
		const last = s.stitches.at(-1)!;
		expect(s.stitches.every((p) => p.top.every(Number.isFinite))).toBe(true);
		expect(wide).toBeGreaterThan(3.5);
		expect(wide).toBeLessThan(7);
		expect(Math.hypot(last.top[0], last.top[2])).toBeLessThan(wide / 2);
	});
});
