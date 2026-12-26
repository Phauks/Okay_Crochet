import { describe, expect, it } from 'vitest';
import { CATALOGUE } from './catalogue/catalogue.ts';
import { LESSONS } from './lessons.ts';
import { COASTER_UK, PEBBLE, TOADSTOOL } from './samples.ts';
import { findTerms, termsMatter } from './terms.ts';

describe('US or UK', () => {
	it.each([
		['Rnd 1: 6 sc in MR (6)', 'US'],
		['Row 2: Ch 3, turn, dc in each st across. (12)', 'US'],
		['Ch 15. Row 1: dc in 4th ch from hook and in each ch across.', 'US'],
		['Row 1: htr in 3rd ch from hook, tr in next st', 'UK'],
		['Rnd 1: 6 dc in magic ring (6)\nRnd 2: inc x 6 (12)', 'UK'],
		[
			'Row 1: dc in 2nd ch from hook and in each ch across.\nRow 2: Ch 1, turn, dc in each st.',
			'UK'
		],
		['Row 2: Ch 3, turn, miss first st, tr in each st across.', 'UK'],
		['Written in US terms.\nRow 1: 6 tr in next st', 'US'],
		['UK terminology used throughout.\nRow 1: tr in next st', 'UK'],
		[
			'sc = single crochet (UK: dc, double crochet)\nhdc = half double (UK htr)\nRow 1: sc, hdc',
			'US'
		],
		['Row 1: 2 tr in next st, dc in next 4 sts', undefined]
	])('%s', (text, terms) => expect(findTerms(text)).toBe(terms));

	it('knows the coaster is UK, and the rest of our own words are not', () => {
		expect(findTerms(COASTER_UK)).toBe('UK');
		const texts = [TOADSTOOL, PEBBLE, ...LESSONS.map((l) => l.practice)];
		for (const text of texts) expect([text, findTerms(text) ?? 'US']).toEqual([text, 'US']);
		for (const { text, terms, id } of CATALOGUE)
			if (text) expect([id, findTerms(text) ?? terms]).toEqual([id, terms]);
	});

	it("stays quiet when the terms can't change a stitch", () => {
		expect(termsMatter(TOADSTOOL)).toBe(false);
		expect(termsMatter('Ch 12.\nRnd 2: inc x 6 (12)')).toBe(false);
		expect(termsMatter('Row 1: sc in next st, dc in next st')).toBe(false);
		expect(termsMatter('Row 1: dc in each st')).toBe(true);
	});
});
