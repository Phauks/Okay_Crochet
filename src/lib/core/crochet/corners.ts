/**
 * The corners of a square, or any flat shape with sides, worked in the round. A corner is a chain
 * space with stitches from one place on both sides of it, as in "(3 dc, ch 2, 3 dc) in next sp".
 */
import type { Made } from './pattern.ts';

export interface Space {
	start: number;
	of: number;
}

/** The corner spaces of a round. In the first round, where everything goes in the ring, the longest ones. */
export function cornerSpaces(made: readonly Made[]): Space[] {
	const n = made.length;
	const spaces = made.flatMap((m, i): Space[] =>
		m.kind === 'chain' && m.chain?.at === 1 ? [{ start: i, of: m.chain.of }] : []
	);
	const beside = (from: number, step: 1 | -1): Made | undefined => {
		for (let k = 1; k < n; k++) {
			const m = made[(from + step * k + n * 2) % n];
			if (m.travel) continue;
			return m.kind === 'chain' ? undefined : m;
		}
		return undefined;
	};
	const paired = spaces.filter(({ start, of }) => {
		const before = beside(start, -1);
		const after = beside(start + of - 1, 1);
		return before?.into.length && before.into[0] === after?.into[0];
	});
	const inRing = made.every((m) => !m.into.length);
	const from = paired.length ? paired : inRing ? spaces : [];
	const longest = Math.max(0, ...from.map((s) => s.of));
	return from.filter((s) => s.of === longest);
}
