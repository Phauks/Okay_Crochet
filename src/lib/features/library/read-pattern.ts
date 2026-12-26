import { parsePattern } from '#lib/core/crochet/parse.ts';
import type { Pattern } from '#lib/core/crochet/pattern.ts';
import { workPart, type Worked } from '#lib/core/crochet/work.ts';
import type { SavedPattern } from '#lib/core/library/saved.ts';

export interface ReadPattern {
	pattern: Pattern;
	worked: Worked[];
}

export function readPattern({ text, terms }: Pick<SavedPattern, 'text' | 'terms'>): ReadPattern {
	const pattern = parsePattern(text, terms);
	return { pattern, worked: pattern.parts.map(workPart) };
}

/** Stitches made and in all, over every part. */
export function progress(
	saved: SavedPattern,
	{ worked }: ReadPattern
): { made: number; of: number } {
	const totals = worked.map((w) => w.rows.reduce((sum, r) => sum + r.made.length, 0));
	return {
		made: totals.reduce((sum, t, i) => sum + Math.min(t, saved.places[i] ?? 0), 0),
		of: totals.reduce((a, b) => a + b, 0)
	};
}
