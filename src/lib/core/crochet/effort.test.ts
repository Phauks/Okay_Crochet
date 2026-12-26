import { describe, expect, it } from 'vitest';
import { difficultyOf, sayTime, timeFor } from './effort.ts';
import { parsePattern } from './parse.ts';
import { workPart } from './work.ts';

const read = (text: string) => {
	const pattern = parsePattern(text, 'US');
	return [pattern, pattern.parts.map(workPart)] as const;
};
const SQUARE = read(
	'Ch 13.\nRow 1: Sc in 2nd ch from hook and in each ch across, turn. (12)\nRows 2-5: Ch 1, sc in each st across, turn. (12)'
);
const TOY = read(`Yarn A: red
Yarn B: cream

Head
Rnd 1: With A, 6 sc in MR (6)
Rnd 2: inc x 6 (12)
Rnd 3: With B, sc in each st around (12)
Rnd 4: dec x 6 (6)

Arms (make 2)
Rnd 1: With A, 6 sc in MR (6)

Assembly
Sew the arms to the head.`);

describe('how hard a pattern is', () => {
	it('gives a plain square nothing', () => {
		expect(difficultyOf(...SQUARE)).toMatchObject({ level: 'Basic', points: 0 });
	});
	it('adds up what it found, and says what that was', () => {
		const { level, points, reasons } = difficultyOf(...TOY);
		expect(Object.fromEntries(reasons.map((r) => [r.what, r.points]))).toEqual({
			'Kinds of stitch': 0,
			Shaping: 2,
			Starting: 1,
			'Stitch pattern': 0,
			'Color changes': 1,
			Joining: 1
		});
		expect([level, points]).toEqual(['Easy', 5]);
		expect(reasons.at(-1)?.found).toBe('3 pieces to put together');
	});
	it('counts a row of mixed stitches as a stitch pattern', () => {
		const peel = read(
			'Ch 13.\nRow 1: Sc in 2nd ch from hook and in each ch across, turn. (12)\nRow 2: Ch 1, *sc in next st, dc in next st; rep from * to end, turn. (12)'
		);
		expect(difficultyOf(...peel).reasons[3]).toMatchObject({
			points: 2,
			found: '1 round or row mixing stitches or gaps'
		});
	});
});

describe('how long it takes', () => {
	it('adds the stitches, the pieces and the putting together', () => {
		const { minutes, working } = timeFor(...TOY, 12);
		expect(working.map((w) => w.minutes)).toEqual([4, 15, 10]);
		expect(minutes).toBe(29);
	});
	it('is never more exact than it can be', () => {
		expect([3, 29, 58, 95, 226, 700].map(sayTime)).toEqual([
			'5 minutes',
			'30 minutes',
			'1 hour',
			'1½ hours',
			'4 hours',
			'12 hours'
		]);
	});
});
