import { parsePattern, type Terms } from '#lib/core/crochet/parse.ts';
import type { Part, Pattern } from '#lib/core/crochet/pattern.ts';
import { samePlace, sameRow } from '#lib/core/crochet/place.ts';
import { findTerms } from '#lib/core/crochet/terms.ts';
import { workPart, type Worked } from '#lib/core/crochet/work.ts';
import { tidyColors } from '#lib/core/library/colors.ts';
import { replaceLine } from '#lib/core/library/replace-line.ts';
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

/** Where a line is: which line of which part, or which finishing step. */
export type Spot = { part: number; line: number } | { step: number };

/** The pattern's words with one line changed. */
export function withLine(text: string, { parts, finishing }: Pattern, at: Spot, now: string) {
	const lines: string[] = [];
	let index = -1;
	// Parts made several times are printed once.
	const first = 'part' in at ? at.part - ((parts[at.part].copy?.at ?? 1) - 1) : -1;
	parts.forEach((part, p) => {
		if ((part.copy?.at ?? 1) > 1) return;
		part.lines.forEach((line, l) => {
			if ('part' in at && p === first && l === at.line) index = lines.length;
			lines.push(line.source);
		});
	});
	if ('step' in at) index = lines.length + at.step;
	return replaceLine(text, [...lines, ...finishing], index, now.replace(/\s+/g, ' ').trim());
}

const named = (part: Part) => `${part.name.toLowerCase()} ${part.copy?.at ?? 1}`;

/** The terms once the words change: worked out again, unless they were picked or came with it. */
const termsAfter = (saved: SavedPattern, text: string): Terms =>
	saved.termsChosen || saved.from ? saved.terms : (findTerms(text) ?? saved.terms);

/** What to store after the words or terms change, with your place and your colors kept in every part. */
export function changed(
	saved: SavedPattern,
	to: { text?: string; terms?: Terms }
): Partial<SavedPattern> {
	const now: Partial<SavedPattern> = to.terms
		? { ...to, termsChosen: true }
		: { ...to, terms: termsAfter(saved, to.text ?? saved.text) };
	const was = readPattern(saved);
	const next = readPattern({ ...saved, ...now });
	const { parts } = was.pattern;
	/** Which part each new one used to be. */
	const from = next.pattern.parts.map((part, i) =>
		next.pattern.parts.length === parts.length
			? i
			: parts.findIndex((old) => named(old) === named(part))
	);
	/** Rows given a color of their own keep it, unless the row has gone. */
	const rows = next.worked.map((w, i) =>
		Object.fromEntries(
			Object.entries(saved.colors?.rows[from[i]] ?? {}).flatMap(([r, hex]) => {
				const old = was.worked[from[i]].rows;
				const to = +r < old.length ? sameRow(old, w.rows, +r) : -1;
				return to < 0 ? [] : [[to, hex]];
			})
		)
	);
	return {
		...now,
		...(saved.colors && { colors: tidyColors({ yarns: saved.colors.yarns, rows }) }),
		places: next.worked.map((w, i) =>
			from[i] < 0 ? 0 : samePlace(was.worked[from[i]].rows, w.rows, saved.places[from[i]] ?? 0)
		),
		part: Math.max(0, from.indexOf(saved.part))
	};
}

/** Your places in every part, with a new one for this part. */
export const placed = (saved: SavedPattern, part: number, at: number): number[] =>
	Array.from({ length: Math.max(saved.places.length, part + 1) }, (_, i) =>
		i === part ? at : (saved.places[i] ?? 0)
	);
