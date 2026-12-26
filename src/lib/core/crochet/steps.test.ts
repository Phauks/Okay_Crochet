import { describe, expect, it } from 'vitest';
import { parsePattern } from './parse.ts';
import { PEBBLE, TOADSTOOL } from './samples.ts';
import { howFar, stepAt, stepOfLine, stepsOf } from './steps.ts';
import { workPart } from './work.ts';

const read = (text: string, p = 0) => {
	const part = parsePattern(text).parts[p];
	return { part, steps: stepsOf(part, workPart(part).rows) };
};

describe('steps', () => {
	it('makes one step of each round, and counts those that share a line', () => {
		const { steps } = read(TOADSTOOL);
		expect(steps.map((s) => s.number)).toEqual(Array.from({ length: 14 }, (_, i) => i + 1));
		expect(steps[7]).toMatchObject({ number: 8, nth: 2, of: 4, count: 36, start: 162 });
	});
	it('keeps a starting chain as a step of its own', () => {
		const { steps } = read(PEBBLE, 1);
		expect(steps[0]).toMatchObject({ kind: 'chain', count: 20 });
		expect(steps[1]).toMatchObject({ kind: 'row', number: 1, start: 20 });
	});
	it('takes a row of several lengths as one step', () => {
		const { part, steps } = read(
			'Claws\nRow 1: ch 4, sc in 2nd ch from hook, sc in next 2 ch, ch 4, sc in 2nd ch from hook, sc in next 2 ch'
		);
		const { rows } = workPart(part);
		expect(rows.length).toBeGreaterThan(1);
		expect(steps).toHaveLength(1);
		expect(steps[0]).toMatchObject({
			kind: 'row',
			count: rows.reduce((n, r) => n + r.made.length, 0)
		});
	});
	it('gives every line of advice to a step', () => {
		const { part, steps } = read(
			'Head\nUse the pink yarn.\nRnd 1: 6 sc in MR (6)\nAdd the eyes.\nRnd 2: inc x 6 (12)\nStuff firmly.'
		);
		const held = steps.flatMap((s) => [...s.notes, s.line, ...s.after]);
		expect(held).toEqual(part.lines.map((_, i) => i));
	});
	it('says how far along a part is', () => {
		const { steps } = read(TOADSTOOL);
		const total = steps.at(-1)!.start + steps.at(-1)!.count;
		expect(howFar(steps, 0)).toEqual({ status: 'Not started', full: 0 });
		expect(howFar(steps, 6).status).toBe('Round 2 of 14');
		expect(howFar(steps, 6).full).toBeCloseTo(6 / total);
		expect(howFar(steps, total)).toEqual({ status: 'Done', full: 1 });
		expect(howFar([], 0).status).toBe('Nothing to make');
	});
	it('finds the step for a stitch and for a line', () => {
		const { steps } = read(TOADSTOOL);
		expect(stepAt(steps, 0)).toBe(0);
		expect(stepAt(steps, 5)).toBe(0);
		expect(stepAt(steps, 6)).toBe(1);
		expect(stepAt(steps, 9999)).toBe(13);
		expect(stepOfLine(steps, 6)).toBe(6);
		expect(stepOfLine(steps, 99)).toBe(13);
	});
});
