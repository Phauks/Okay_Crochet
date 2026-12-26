/**
 * When a part gets its stuffing. The pattern's own words say whether it does. When it only says so
 * once the hole has closed up, the round to do it after is counted from the stitches.
 */
import type { MadeRow, Part } from './pattern.ts';
import type { OneStep } from './steps.ts';

export interface Filling {
	/** The designer's own sentence. */
	said: string;
	/** Said to be left empty. */
	empty: boolean;
	/** It goes in once this step is made. */
	step: number;
	/** Stitches around the opening then. */
	open: number;
	/** The rounds after it close the opening up. */
	closes: boolean;
}

const STUFF =
	/\b(?:un)?stuff(?:ing|ed|s)?\b|\bfib(?:er|re) ?fill\b|\bpoly-?fill?\b|\bfill (?:it|them|the|with)\b/i;
const EMPTY =
	/\bunstuffed\b|\b(?:no|without|not|never|n[o']t need)\b[^.;,]*\bstuff|\b(?:don['’]?t|do not)\b[^.;,]*\bstuff/i;
/**
 * Stitches around the last opening that's easy to stuff through. Guides only say to do it well
 * before the hole is closed, so the number is our own choice.
 */
const ROOMY = 18;
/** An end that's left with this many is wide enough to stuff through once it's made. */
const OPEN = 12;

export const isStuffing = (words: string) => STUFF.test(words) && !EMPTY.test(words);
export const sentencesOf = (text: string): string[] =>
	text
		.split(/(?<=[.!?])\s+/)
		.map((s) => s.trim())
		.filter(Boolean);

/** The last step that still leaves room to get stuffing in. */
function lastRoomy(steps: readonly OneStep[]): number {
	const rounds = steps.flatMap((s, i) => (s.kind === 'round' ? [i] : []));
	const widest = Math.max(0, ...rounds.map((i) => steps[i].count));
	// One that's never closed can be stuffed through its open end.
	if ((rounds.length ? steps[rounds.at(-1)!].count : 0) >= Math.min(OPEN, widest))
		return steps.length - 1;
	const room = Math.min(ROOMY, widest);
	return rounds.findLast((i) => steps[i].count >= room) ?? steps.length - 1;
}

/** Undefined when the pattern doesn't say anything about stuffing it. */
export function fillingOf(
	part: Part,
	rows: readonly MadeRow[],
	steps: readonly OneStep[],
	/** What's said about the whole pattern, such as "Stuff as you go". */
	advice: readonly string[] = []
): Filling | undefined {
	if (!steps.length) return undefined;
	const last = steps.length - 1;
	const roomy = lastRoomy(steps);
	const at = (step: number, said: string): Filling => ({
		said,
		empty: EMPTY.test(said),
		step,
		open: rows[steps[step].rows.at(-1)!].made.length,
		closes: roomy < last && step <= roomy
	});
	for (const [l, line] of part.lines.entries()) {
		const words = line.kind === 'note' ? [line.source] : line.notes;
		const said = words.flatMap(sentencesOf).find((s) => STUFF.test(s));
		if (!said) continue;
		// Advice on a line of its own comes after the step before it.
		const step = steps.findLastIndex((s) => (s.sameAs?.line ?? s.line) <= l);
		return at(step < 0 || step > roomy ? roomy : step, said);
	}
	const said = advice.flatMap(sentencesOf).find((s) => STUFF.test(s));
	// General advice is only for parts that close up.
	return said && !EMPTY.test(said) && roomy < last ? at(roomy, said) : undefined;
}
