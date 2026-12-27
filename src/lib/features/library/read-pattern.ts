import { parsePattern, type Terms } from '#lib/core/crochet/parse.ts';
import type { Part, Pattern } from '#lib/core/crochet/pattern.ts';
import { samePlace, sameRow } from '#lib/core/crochet/place.ts';
import { findTerms } from '#lib/core/crochet/terms.ts';
import { workPart, type Worked } from '#lib/core/crochet/work.ts';
import { tidyColors } from '#lib/core/library/colors.ts';
import { replaceLine } from '#lib/core/library/replace-line.ts';
import type { Choices, SavedPattern } from '#lib/core/library/saved.ts';

export interface ReadPattern {
	pattern: Pattern;
	worked: Worked[];
}

/** All it takes to read a pattern: its words, how they're meant, and what was chosen in it. */
export type Words = Pick<SavedPattern, 'text' | 'terms' | 'size' | 'options'>;

export function readPattern({ text, terms, size, options }: Words): ReadPattern {
	const pattern = parsePattern(text, terms, { size, options });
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

/** Finishing steps done, and how many there are. The words may have changed since, so it's never more. */
export const sewnOf = (saved: SavedPattern, { pattern }: ReadPattern): number =>
	Math.min(saved.sewn ?? 0, pattern.finishing.length);

/** Whether every stitch is made and every finishing step is done. */
export function isFinished(saved: SavedPattern, read: ReadPattern): boolean {
	const { made, of } = progress(saved, read);
	return of > 0 && made >= of && sewnOf(saved, read) >= read.pattern.finishing.length;
}

/** What to store when you get somewhere, with when it was finished once there's nothing left to do. */
export function reached(
	saved: SavedPattern,
	read: ReadPattern,
	to: Pick<Partial<SavedPattern>, 'places' | 'sewn'>
): Partial<SavedPattern> {
	const over = isFinished({ ...saved, ...to }, read);
	return {
		...to,
		opened: Date.now(),
		finished: over ? (saved.finished ?? Date.now()) : undefined
	};
}

/** What to store to make the same thing again from the start. */
export const afresh = ({ worked }: ReadPattern): Partial<SavedPattern> => ({
	places: [0],
	part: Math.max(
		0,
		worked.findIndex((w) => w.rows.length)
	),
	sewn: undefined,
	finished: undefined,
	opened: Date.now()
});

/** Where a line is: which line of which part, which finishing step, or which printed line. */
export type Spot = { part: number; line: number } | { step: number } | { at: number };

/** The pattern's words with one line changed. It's the printed line, with every size in it. */
export function withLine(text: string, pattern: Pattern, spot: Spot, now: string) {
	const at =
		'at' in spot
			? spot.at
			: 'step' in spot
				? pattern.finishingAt[spot.step]
				: pattern.parts[spot.part].lines[spot.line].at!;
	// Finishing steps are shown without their bullets, so those are left where they are.
	const lines = pattern.printed.map((l, i) =>
		pattern.finishingAt.includes(i) ? l.replace(/^[•*·°-]\s*/, '') : l
	);
	return replaceLine(text, lines, at, now.replace(/\s+/g, ' ').trim());
}

const named = (part: Part) => `${part.name.toLowerCase()} ${part.copy?.at ?? 1}`;

/** The terms once the words change: worked out again, unless they were picked or came with it. */
const termsAfter = (saved: SavedPattern, text: string): Terms =>
	saved.termsChosen || saved.from ? saved.terms : (findTerms(text) ?? saved.terms);

/**
 * What to store after the words, terms, size or options change, with your place and your colors
 * kept in every part.
 */
export function changed(
	saved: SavedPattern,
	to: { text?: string; terms?: Terms } & Choices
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
