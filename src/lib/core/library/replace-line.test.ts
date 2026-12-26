import { expect, it } from 'vitest';
import { replaceLine } from './replace-line.ts';

const TEXT = `Head
Rnd 1: 6 sc in MR (6)
Rnd 2: inc in each
st around (12)

Body
Rnd 1: 6 sc in MR (6)
Rnd 2: 6 sc (6)
• Sew them up.`;
const LINES = [
	'Rnd 1: 6 sc in MR (6)',
	'Rnd 2: inc in each st around (12)',
	'Rnd 1: 6 sc in MR (6)',
	'Rnd 2: 6 sc (6)',
	'Sew them up.'
];

it('changes the right one of two lines the same', () => {
	expect(replaceLine(TEXT, LINES, 2, 'NEW')).toBe(
		TEXT.replace('Body\nRnd 1: 6 sc in MR (6)', 'Body\nNEW')
	);
	expect(replaceLine(TEXT, LINES, 0, 'NEW')).toBe(
		TEXT.replace('Head\nRnd 1: 6 sc in MR (6)', 'Head\nNEW')
	);
});
it('changes a line that wrapped, and one with a bullet', () => {
	expect(replaceLine(TEXT, LINES, 1, '$& new')).toBe(
		TEXT.replace('Rnd 2: inc in each\nst around (12)', () => '$& new')
	);
	expect(replaceLine(TEXT, LINES, 4, 'Sew.')).toBe(TEXT.replace('Sew them up.', 'Sew.'));
});
it('leaves the text alone when the line is not in it', () => {
	expect(replaceLine(TEXT, ['Not here'], 0, 'NEW')).toBe(TEXT);
});

it('finds a line that runs over the foot of a page', () =>
	expect(
		replaceLine(
			'R1 sc, (6 scs,\n© Someone 2020\n2 ch-1s)\nR2 sc',
			['R1 sc, (6 scs, 2 ch-1s)'],
			0,
			'R1 dc'
		)
	).toBe('R1 dc\nR2 sc'));
