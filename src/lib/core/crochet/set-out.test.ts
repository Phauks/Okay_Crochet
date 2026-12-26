import { describe, expect, it } from 'vitest';
import { CATALOGUE } from './catalogue/catalogue.ts';
import { DEC, INC, sayLine } from './exact.ts';
import { parseLine, parsePattern, type Terms } from './parse.ts';
import { COASTER_UK, PEBBLE, TOADSTOOL } from './samples.ts';
import { inOneRun, setOut, type Block } from './set-out.ts';

const out = (text: string, terms: Terms = 'US') => setOut(parseLine(text, terms), terms);
/** The bare words, without pictures. */
const words = (blocks: Block[]) =>
	blocks.map((b) =>
		b.kind === 'say'
			? b.words
			: [...(b.kind === 'repeat' ? [`[${b.times}]`] : []), ...b.list.map((d) => d.words)]
	);

describe('a line set out as a list', () => {
	it('boxes a repeat and says what a decrease is', () =>
		expect(out('Rnd 11: (4 sc, dec) x 6 (30)')).toEqual([
			{
				kind: 'repeat',
				times: '6 times',
				list: [
					{
						words: '4 single crochets',
						drawing: { of: 'stitches', stitch: 'sc', make: 1, over: 1, times: 4 }
					},
					{
						words: 'Decrease',
						means: '2 stitches worked together into 1',
						drawing: { of: 'stitches', stitch: 'sc', make: 1, over: 2, times: 1 }
					}
				]
			},
			{ kind: 'say', words: 'That makes 30 stitches', is: 'total' }
		]));

	it.each<[string, unknown[]]>([
		['Rnd 2: inc x 6 (12)', [['[6 times]', 'Increase'], 'That makes 12 stitches']],
		[
			'Row 3: Ch 1, hdc in first 3 sts, *ch 1, sk 1, hdc in next st; rep from * to end, turn.',
			[
				['Chain 1', 'Half double crochet in each of the first 3 stitches'],
				['[Repeat to end]', 'Chain 1', 'Skip 1', 'Half double crochet in the next stitch'],
				['Turn your work']
			]
		],
		[
			'Rnds 7-10: sc in each st around (36)',
			[
				'Rounds 7 to 10',
				['Single crochet in each stitch around'],
				'That makes 36 stitches in each one'
			]
		],
		[
			'Rnd 14: (1 sc, dec) x 6 (12). Stuff, then fasten off.',
			[
				['[6 times]', '1 single crochet', 'Decrease'],
				'That makes 12 stitches',
				'Stuff, then fasten off.'
			]
		],
		['Fasten off, leaving a long tail.', ['Fasten off, leaving a long tail.']],
		['Rnd 9: wibble the frob x 3', ['Round 9: Wibble the frob 3 times.']]
	])('%s', (text, expected) => expect(words(out(text))).toEqual(expected));

	it('says a run of things in one line', () => {
		const run = (text: string) =>
			out(text).flatMap((b) => (b.kind === 'say' ? [] : [inOneRun(b.list)]));
		expect(run('Rnd 11: (4 sc, dec) x 6 (30)')).toEqual(['4 single crochets, decrease']);
		expect(run('Row 2: Ch 3 (counts as first dc), dc in next 18 sts, turn. (19 dc)')).toEqual([
			'Chain 3 (counts as first double crochet), double crochet in each of the next 18 stitches, turn your work'
		]);
	});

	it('draws only what the parser can read', () => {
		const drawn = (text: string) =>
			out(text).flatMap((b) => (b.kind === 'say' ? [] : b.list.map((d) => d.drawing)));
		expect(drawn('Rnd 1: 6 sc in MR (6)')).toEqual([{ of: 'ring', stitch: 'sc', count: 6 }]);
		expect(drawn('Rnd 6: [sc in next 2 sts, sc2tog (dec made)] 6 times (18)')[1]).toEqual({
			of: 'stitches',
			stitch: 'sc',
			make: 1,
			over: 2,
			times: 1
		});
		expect(drawn('Rnd 2: Ch 3 (counts as first dc), dc in same st, join with sl st')).toEqual([
			{ of: 'chain', count: 3 },
			undefined,
			{ of: 'join' }
		]);
	});

	it('keeps every word of every pattern, in order', () => {
		const list = (s: string) => s.toLowerCase().match(/[a-z\d'"]+/g) ?? [];
		const texts: [string, Terms][] = [
			[TOADSTOOL, 'US'],
			[PEBBLE, 'US'],
			[COASTER_UK, 'UK'],
			...CATALOGUE.map((e): [string, Terms] => [e.text, e.terms])
		];
		for (const [text, terms] of texts)
			for (const part of parsePattern(text, terms).parts)
				for (const line of part.lines) {
					const said = sayLine(line, terms)
						.replace(INC, '')
						.replace(DEC, '')
						.replace(/repeat from \*/i, 'repeat');
					const shown = setOut(line, terms)
						.flatMap((b) =>
							b.kind === 'say'
								? [b.words]
								: [
										...b.list.map((d) => [d.words, d.aside].join(' ')),
										b.kind === 'repeat' ? b.times : ''
									]
						)
						.join(' ');
					const rest = list(said);
					const got = list(shown);
					expect([rest, rest.slice(2)], line.source).toContainEqual(got);
				}
	});
});
