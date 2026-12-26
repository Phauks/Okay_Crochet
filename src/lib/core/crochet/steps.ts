import type { MadeRow, Part } from './pattern.ts';

/** What you'd do between two looks at the pattern: one round or row, whole. */
export interface OneStep {
	line: number;
	number: number;
	kind: MadeRow['kind'];
	/** Its rows. A row of several lengths, or one that starts with its own chain, has more than one. */
	rows: number[];
	/** Its first stitch, counted through the part. */
	start: number;
	count: number;
	word?: 'Row';
	/** The row it's worked the same as, when a whole stretch is made again. */
	sameAs?: { line: number; number: number };
	/** Which one of a line that covers several, such as 2 of 4. */
	nth: number;
	of: number;
	/** Lines of advice printed just before it, and after the last step. */
	notes: number[];
	after: number[];
}

/** The lines of advice printed before a row, which are said again when its stretch is made again. */
export function notesBefore(part: Part, rows: readonly MadeRow[], r: number): number[] {
	const row = rows[r];
	const last = rows[r - 1];
	const from = row.copyOf ?? row.line;
	const before = row.copyOf === undefined ? last?.line : last?.copyOf;
	const notes: number[] = [];
	if (before !== undefined || row.copyOf === undefined)
		for (let l = (before ?? -1) + 1; l < from; l++)
			if (part.lines[l].kind === 'note') notes.push(l);
	return notes;
}

export function stepsOf(part: Part, rows: readonly MadeRow[]): OneStep[] {
	const steps: OneStep[] = [];
	let start = 0;
	rows.forEach((row, r) => {
		const last = steps.at(-1);
		if (last && last.line === row.line && last.number === row.number) {
			last.rows.push(r);
			last.count += row.made.length;
			if (row.kind !== 'chain') last.kind = row.kind;
		} else
			steps.push({
				line: row.line,
				number: row.number,
				kind: row.kind,
				rows: [r],
				start,
				count: row.made.length,
				...(row.word && { word: row.word }),
				...(row.copyOf !== undefined && {
					sameAs: { line: row.copyOf, number: row.sameAs! }
				}),
				nth: 1,
				of: 1,
				notes: [],
				after: []
			});
		start += row.made.length;
	});
	steps.forEach((step, i) => {
		const same = steps.filter((s) => s.line === step.line);
		step.nth = same.indexOf(step) + 1;
		step.of = same.length;
		if (step.sameAs) step.notes = notesBefore(part, rows, step.rows[0]);
		else {
			const before = steps[i - 1]?.line ?? -1;
			for (let l = before + 1; l < step.line; l++) step.notes.push(l);
		}
	});
	const end = steps.at(-1);
	if (end) for (let l = end.line + 1; l < part.lines.length; l++) end.after.push(l);
	return steps;
}

/** The step a stitch is in. Past the end, it's the last one. */
export const stepAt = (steps: readonly OneStep[], stitch: number): number =>
	Math.max(
		0,
		steps.findLastIndex((s) => s.start <= stitch)
	);

export const nameOfStep = (s: OneStep): string =>
	s.kind === 'chain'
		? 'Starting chain'
		: s.number === 0
			? 'Magic ring'
			: `${s.word ?? (s.kind === 'round' ? 'Round' : 'Row')} ${s.number}`;

/** How far along a part is with this many stitches made, in a few words and from 0 to 1. */
export function howFar(steps: readonly OneStep[], made: number): { status: string; full: number } {
	const last = steps.at(-1);
	if (!last) return { status: 'Nothing to make', full: 0 };
	const total = last.start + last.count;
	if (made <= 0) return { status: 'Not started', full: 0 };
	if (made >= total) return { status: 'Done', full: 1 };
	const step = steps[stepAt(steps, made)];
	const name = nameOfStep(step);
	return {
		status: step.kind === 'chain' || step.number === 0 ? name : `${name} of ${last.number}`,
		full: made / total
	};
}

/** The step a line is made in. A note such as "Stuff" goes with the step after it, or the last. */
export const stepOfLine = (steps: readonly OneStep[], line: number): number => {
	const found = steps.findIndex((s) => s.line >= line);
	return found < 0 ? steps.length - 1 : found;
};
