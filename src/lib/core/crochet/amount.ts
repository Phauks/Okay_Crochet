/**
 * How much yarn a pattern takes, from how far the yarn travels in each stitch. The lengths come
 * from the strand itself (`amount.test.ts` keeps the two together), and the strand is checked
 * against swatches someone unravelled and measured.
 */
import type { Made, MadeRow, Pattern, Stitch } from './pattern.ts';
import type { Worked } from './work.ts';
import { yarnsOf } from './yarn.ts';

/** Yarn in one stitch, in stitch widths. */
export const REACH: Record<Stitch, number> = {
	ch: 4.4,
	slst: 7.5,
	sc: 9.4,
	hdc: 13,
	dc: 16,
	tr: 22
};
/** A decrease pulls up a loop, or a whole post, in each stitch it joins. */
export const JOINED = 0.55;
/** More of it, to go around a post and back. */
export const AROUND = 3.4;
/** Yarn in one stitch of any kind. Each part of a bobble or a puff stops short of its last pull. */
const reachIn = ({ stitch, bunch, post }: Made): number =>
	!bunch
		? REACH[stitch] + (post ? AROUND : 0)
		: bunch.kind === 'popcorn'
			? bunch.of * (REACH[stitch] - 3) + 3
			: stitch === 'hdc'
				? bunch.of * 7 + 3
				: bunch.of * (REACH[stitch] - 7.5) + 2;
/** Chains to get up to the height of a new row. */
const UP: Record<Stitch, number> = { ch: 0, slst: 0, sc: 1, hdc: 2, dc: 3, tr: 4 };
/** A stitch is about this much wider than the hook: the middle of the ranges the Craft Yarn Council gives. */
const WIDER = 1.4;
/** Left hanging where a yarn starts and where it ends, in millimetres. */
const TAIL = 150;
/** Some to spare, because everyone's tension is different. */
export const SPARE = 0.15;

/** Hook sizes to choose from, in millimetres. */
export const HOOKS = [2, 2.5, 3, 3.5, 4, 4.5, 5, 5.5, 6, 6.5, 8, 9, 10, 12, 15] as const;
export const USUAL_HOOK = 5;

const LETTERS: Record<string, number> = {
	B: 2,
	C: 2.5,
	D: 3,
	E: 3.5,
	F: 4,
	G: 4,
	H: 5,
	I: 5.5,
	J: 6,
	K: 6.5,
	L: 8,
	M: 9,
	N: 10
};

/** The hook a pattern asks for, in millimetres, when its words say. */
export function hookIn(words: readonly string[]): number | undefined {
	for (const said of words) {
		if (!/hook/i.test(said)) continue;
		const mm = /(\d{1,2}(?:[.,]\d{1,2})?)\s*mm/i.exec(said);
		if (mm) {
			const size = +mm[1].replace(',', '.');
			if (size >= 0.5 && size <= 30) return size;
		}
		const letter = /\b(?:size\s+)?([B-N])(?:[-/ ]?\d{1,2}(?:[./]\d)?)?\s+(?:crochet\s+)?hook/.exec(
			said
		);
		if (letter) return LETTERS[letter[1]];
	}
	return undefined;
}

/** Yarn in one row, in stitch widths. */
export function reachOf(row: MadeRow, first: boolean): number {
	// Chains that count as the first stitch are counted below, in place of that stitch.
	const [start] = row.made;
	const up = first || !start || start.chains ? 0 : UP[start.stitch] * REACH.ch;
	return row.made.reduce(
		(n, m) =>
			n +
			(m.passed
				? 0
				: m.chains
					? m.chains * REACH.ch
					: reachIn(m) * (1 + JOINED * Math.max(0, m.into.length - 1))),
		row.kind === 'row' || row.turned ? up : 0
	);
}

/** Metres of each yarn for the whole pattern, by its code, with some to spare. '' is yarn the pattern doesn't name. */
export function yarnNeeded(
	{ parts }: Pattern,
	worked: readonly Worked[],
	hook: number
): Map<string, number> {
	const need = new Map<string, number>();
	const add = (code: string, mm: number) =>
		need.set(code, (need.get(code) ?? 0) + (mm / 1000) * (1 + SPARE));
	parts.forEach((part, p) => {
		let last: string | undefined;
		const yarns = yarnsOf(part, worked[p].rows);
		worked[p].rows.forEach((row, r) => {
			const { code } = yarns[r];
			if (code !== last) add(code, TAIL * 2);
			last = code;
			add(code, reachOf(row, r === 0) * hook * WIDER);
		});
	});
	return need;
}

/** Rounded up to a number someone would say, in both metres and yards. */
export function sayAmount(metres: number): string {
	const tidy = (n: number) => {
		const step = n < 20 ? 1 : n < 100 ? 5 : n < 500 ? 10 : 50;
		return Math.max(1, Math.ceil(n / step) * step);
	};
	const yards = tidy(metres / 0.9144);
	return `${yards} ${yards === 1 ? 'yard' : 'yards'} (${tidy(metres)} m)`;
}
