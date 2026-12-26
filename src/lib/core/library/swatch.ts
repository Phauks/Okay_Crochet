/** A small test piece someone measured: how many stitches and rows they counted over a length. */
export type Unit = 'in' | 'cm';

export interface Swatch {
	stitches: number;
	/** Rows or rounds over the same length, when they were counted. */
	rows?: number;
	over: number;
	unit: Unit;
}

const between = (n: unknown, most: number): n is number =>
	typeof n === 'number' && Number.isFinite(n) && n > 0 && n <= most;

/** Undefined unless it's enough to work from. */
export function tidySwatch(from: unknown): Swatch | undefined {
	if (typeof from !== 'object' || from === null) return undefined;
	const { stitches, rows, over, unit } = from as Record<string, unknown>;
	if (unit !== 'in' && unit !== 'cm') return undefined;
	if (!between(stitches, 200) || !between(over, 100)) return undefined;
	return { stitches, ...(between(rows, 200) && { rows }), over, unit };
}
