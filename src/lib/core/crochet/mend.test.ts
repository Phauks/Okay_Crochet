import { describe, expect, it } from 'vitest';
import { mend } from './mend.ts';

describe('mend', () => {
	it.each([
		['Rad 14: (1 5c, dec) x 6 (12)', 'Rnd 14: (1 sc, dec) x 6 (12)'],
		['Rnd 4: {sc 2, inc) 6 times (24)', 'Rnd 4: [sc 2, inc] 6 times (24)'],
		['18)', '(18)'],
		[
			'Row 3: Ch 1, sc in each st across, tum. (31)',
			'Row 3: Ch 1, sc in each st across, turn. (31)'
		]
	])('%s', (from, to) => expect(mend(from)).toBe(to));
});
