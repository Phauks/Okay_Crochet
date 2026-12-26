import { describe, expect, it } from 'vitest';
import { LESSONS } from './lessons.ts';
import { oneStitch } from './one-stitch.ts';

const stitches = LESSONS.filter((l) => l.kind === 'stitch');

describe('one stitch being made', () => {
	it.each(stitches.map((l) => [l.name, l] as const))('%s', (_, lesson) => {
		const one = oneStitch(lesson.id)!;
		expect(one).toBeDefined();
		const count = one.moments[0].yarn.length;
		for (const m of one.moments) {
			expect(m.yarn).toHaveLength(count);
			expect([...m.tip, ...m.yarn.flat()].every(Number.isFinite)).toBe(true);
			// One unbroken length, so no two points along it are far apart.
			m.yarn.slice(1).forEach((p, i) => {
				expect(Math.hypot(...p.map((n, k) => n - m.yarn[i][k]))).toBeLessThan(2.5);
			});
		}
		// Every written step is shown, in order.
		const steps = one.moments.map((m) => m.step);
		expect(steps).toEqual(steps.toSorted((a, b) => a - b));
		expect([...new Set(steps)]).toEqual(lesson.steps.map((_, i) => i));
	});
	it('is only for stitches, not whole fabrics', () => {
		expect(LESSONS.filter((l) => l.kind !== 'stitch' && oneStitch(l.id))).toEqual([]);
	});
});
