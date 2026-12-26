import { describe, expect, it } from 'vitest';
import { LESSONS } from './lessons.ts';
import { parsePattern } from './parse.ts';
import { layOut } from './shape.ts';
import { workPart } from './work.ts';

describe('lessons', () => {
	it('have their own addresses', () => {
		expect(new Set(LESSONS.map((l) => l.id)).size).toBe(LESSONS.length);
	});
	it.each(LESSONS.map((l) => [l.name, l] as const))('%s has a sound practice piece', (_, l) => {
		const { parts } = parsePattern(l.practice);
		expect(parts).toHaveLength(1);
		const { rows, problems } = workPart(parts[0]);
		expect(problems).toEqual([]);
		const { stitches } = layOut(rows);
		expect(stitches.length).toBeGreaterThan(5);
		expect(stitches.every((s) => [...s.top, ...s.out].every(Number.isFinite))).toBe(true);
	});
});
