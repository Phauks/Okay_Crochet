import { describe, expect, it } from 'vitest';
import { readSaved, newSaved } from '../library/saved.ts';
import {
	compareGauge,
	densityOf,
	gaugeOf,
	mainStitch,
	partSizes,
	readGauge,
	sayPartSize,
	sayResult
} from './gauge.ts';
import { parsePattern } from './parse.ts';
import { workPart } from './work.ts';

describe('reading a gauge', () => {
	it.each([
		['Gauge: 14 stitches and 10 rounds = 4 inches in half double crochet', 3.5, 2.5, 'hdc'],
		['Gauge: 14 sts x 10 rnds = 4 inches in hdc', 3.5, 2.5, 'hdc'],
		['GAUGE: 14 sc and 17 rows = 4 in x 4 in', 3.5, 4.25, 'sc'],
		['13 hdc and 10 rows = 4 x 4 inches', 3.25, 2.5, 'hdc'],
		['the gauge is 15 dc = 4” [10 cm] and 12 rows = 4” [10 cm]', 3.75, 3, 'dc'],
		['Gauge: 5 sts = 1 inch, 6 rows = 1 inch', 5, 6, undefined],
		['Gauge: 4" = 14 sts and 10 rows in dc', 3.5, 2.5, 'dc'],
		['Gauge: 16 sts and 18 rows to 4" (10cm) in sc using 5.5 mm hook', 4, 4.5, 'sc'],
		['Gauge: with size H-8 (5 mm) hook, 16 sts = 4 inches', 4, undefined, undefined],
		['Gauge: 7 sts = 3 1/2 inches', 2, undefined, undefined],
		['Gauge: 7 sts = 3½"', 2, undefined, undefined],
		['3.4 stitches to the inch', 3.4, undefined, undefined],
		['Gauge: 4-inch square = 16 sts and 20 rows', 4, 5, undefined]
	])('%s', (said, stitches, rows, stitch) => {
		const got = readGauge(said);
		expect(got?.stitches).toBeCloseTo(stitches);
		if (rows) expect(got?.rows).toBeCloseTo(rows);
		else expect(got?.rows).toBeUndefined();
		expect(got?.stitch).toBe(stitch);
	});
	it('reads centimetres, and UK names', () => {
		const got = readGauge('Tension: 16 dc and 18 rows = 10 x 10 cm', 'UK');
		expect(got).toMatchObject({ stitch: 'sc', over: 10, unit: 'cm' });
		expect(got?.stitches).toBeCloseTo(16 / (10 / 2.54));
	});
	it.each([
		'Gauge: 5 dc-clusters and 9 rows = 4 in by 4 in (10cm by 10cm)',
		'Gauge: 2 pattern repeats (24 sts total) = 5 in (12.5 cm)',
		'Gauge: 1 granny square = 6 in (15 cm) square',
		'Gauge: first 4 rnds = 3 inches',
		'Gauge: Rnds 1-4 = 3 inches',
		'Gauge: 14-16 sts = 4 inches',
		'Gauge: 16 sts = 4 inches in sc. 14 sts = 4 inches in dc',
		'Gauge: 16 sts and 20 rows = 4 x 5 inches',
		'Gauge: 16 sts',
		'Gauge: 10 rows = 4 inches',
		"Gauge isn't important for this one"
	])("doesn't guess at: %s", (said) => expect(readGauge(said)).toBeUndefined());

	const of = (text: string, size?: string) => gaugeOf(parsePattern(text), 'US', size);
	it('finds it in a pattern, over several lines, without the yarn after it', () => {
		expect(
			of('Hat\nGauge:\n14 sts = 4 inches\n10 rows = 4 inches\n200 yards\nRnd 1: 6 sc in MR (6)')
				?.gauge
		).toMatchObject({ stitches: 3.5, rows: 2.5 });
		expect(of('Gauge: first 4 rnds = 3 inches\nRnd 1: 6 sc in MR (6)')).toEqual({
			said: 'Gauge: first 4 rnds = 3 inches'
		});
		expect(of('Rnd 1: 6 sc in MR (6)')).toBeUndefined();
		expect(of('Rnd 1: 6 sc in MR (6)', 'About 21 inches at 3.4 stitches to the inch')?.said).toBe(
			'3.4 stitches to the inch'
		);
	});
});

describe('comparing a swatch', () => {
	const pattern = { stitches: 3.5, rows: 2.5 };
	const say = (stitches: number, rows?: number) =>
		sayResult(compareGauge(pattern, densityOf({ stitches, rows, over: 4, unit: 'in' })));

	it('matches within half a stitch', () => {
		expect(say(14, 10).head).toBe('Your gauge matches');
		expect(say(14.5, 9.5).head).toBe('Your gauge matches');
		expect(say(14).todo).toContain('only checks the width');
	});
	it('says fewer stitches come out too big, and need a smaller hook', () => {
		const said = say(12, 9);
		expect(said.head).toBe("It'll come out too big");
		expect(said.far).toBe('About 17% wider than the pattern means, and about 11% taller.');
		expect(said.todo).toContain('smaller');
	});
	it('says more stitches come out too small, and need a bigger hook', () => {
		const said = say(16, 10);
		expect(said.head).toBe("It'll come out too small");
		expect(said.far).toBe('About 13% narrower than the pattern means, and the right height.');
		expect(said.todo).toContain('bigger');
	});
	it('tells the two ways apart', () => {
		expect(say(14, 8).head).toBe("It'll come out too tall");
		expect(say(14, 12).head).toBe("It'll come out too short");
		expect(say(12, 12).head).toBe("It'll come out too wide and too short");
		expect(say(16, 8).head).toBe("It'll come out too narrow and too tall");
	});
	it('is the same in centimetres', () => {
		const cm = densityOf({ stitches: 14, rows: 10, over: 10.16, unit: 'cm' });
		expect(cm.stitches).toBeCloseTo(3.5);
		expect(cm.rows).toBeCloseTo(2.5);
	});
});

describe('the size it comes to', () => {
	const sizes = (text: string) => {
		const pattern = parsePattern(text);
		const worked = pattern.parts.map(workPart);
		return partSizes(pattern, worked, mainStitch(worked));
	};
	it('measures round pieces at their widest, once for every copy', () => {
		const got = sizes(`Arms (make 2)
Rnd 1: 6 sc in MR (6)
Rnd 2: inc x 6 (12)
Rnd 3: dec x 6 (6)`);
		expect(got).toEqual([{ at: 0, name: 'Arms', round: true, stitches: 12 }]);
		expect(sayPartSize(got[0], { stitches: 4 }, 'in')).toBe('3 in around, 1 in across');
	});
	it('measures flat pieces both ways', () => {
		const got = sizes(`Ch 13.
Row 1: sc in 2nd ch from hook and in each ch across, turn. (12)
Rows 2-10: Ch 1, sc in each st across, turn. (12)`);
		expect(got).toMatchObject([{ round: false, stitches: 12, rows: 10 }]);
		expect(sayPartSize(got[0], { stitches: 4, rows: 5 }, 'in')).toBe('3 in wide, 2 in long');
		expect(sayPartSize(got[0], { stitches: 4 }, 'cm')).toBe('7.5 cm wide');
	});
	it('leaves out open work', () => {
		expect(sizes('Rnd 1: 6 sc in MR (6)\nRnd 2: (sc in next st, ch 2) x 6')).toEqual([]);
	});
});

describe('a kept swatch', () => {
	const one = newSaved({ text: 'Rnd 1: 6 sc in MR (6)', terms: 'US' }, 'a', 5);
	it('reads back as it was, and drops a damaged one', () => {
		const kept = { ...one, swatch: { stitches: 14.5, rows: 10, over: 4, unit: 'in' } };
		expect(readSaved(JSON.parse(JSON.stringify(kept)))).toEqual(kept);
		expect(readSaved({ ...one, swatch: { stitches: 0, over: 4, unit: 'in' } })).toEqual(one);
	});
});
