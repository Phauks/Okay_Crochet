/**
 * How hard a pattern is and how long it takes, from what's counted in it, with the working shown.
 *
 * The four level names are the Craft Yarn Council's (craftyarncouncil.com/standards/project-levels,
 * read 2026-12-26). It tells them apart by the stitches, stitch patterns, color work and shaping in
 * a project, and gives no numbers. The points here are this app's own way of counting those things.
 *
 * Speeds: people who timed themselves on two forums (crazypatterns.net topic 10430 and
 * meet.ribblr.com topic 216039) mostly report 37 to 46 single crochets a minute, and that was
 * without stopping to read or count. The slower paces, and the minutes for finishing, are guesses.
 */
import { BUNCH_NAMES } from './bunch.ts';
import type { Made, MadeRow, Pattern, Stitch } from './pattern.ts';
import type { Worked } from './work.ts';

export const LEVELS = [
	{ name: 'Basic', from: 0 },
	{ name: 'Easy', from: 3 },
	{ name: 'Intermediate', from: 6 },
	{ name: 'Complex', from: 9 }
] as const;
export type Level = (typeof LEVELS)[number]['name'];

export interface Reason {
	what: string;
	/** What was found in this pattern. */
	found: string;
	points: number;
}
export interface Difficulty {
	level: Level;
	points: number;
	reasons: Reason[];
}

const MAIN: Partial<Record<Stitch, string>> = {
	sc: 'single crochet',
	hdc: 'half double crochet',
	dc: 'double crochet',
	tr: 'treble crochet'
};
const list = new Intl.ListFormat('en-US');
const some = (n: number, one: string, many = `${one}s`) =>
	`${n.toLocaleString('en-US')} ${n === 1 ? one : many}`;

export function difficultyOf({ parts }: Pattern, worked: readonly Worked[]): Difficulty {
	const all = worked.flatMap((w) => w.rows);
	const made = all.flatMap((r) => r.made);
	const kinds = [
		...new Set(
			made.flatMap((m) => (m.bunch ? BUNCH_NAMES[m.bunch.kind][0] : (MAIN[m.stitch] ?? [])))
		)
	];
	const more = made.some((m) => m.kind === 'increase');
	const fewer = made.some((m) => m.kind === 'decrease');
	const mixed = all.filter(isMixed).length;
	const rings = all.some((r) => r.start === 'ring' && !r.ring);
	/** Colors changed partway through a part, which takes more care than a part all in one. */
	const changes = parts.reduce((n, part, p) => {
		if ((part.copy?.at ?? 1) > 1) return n;
		const codes = worked[p].rows.map(
			(r) => part.lines.slice(0, r.line + 1).findLast((l) => l.yarn)?.yarn?.code
		);
		return n + codes.filter((c, i) => i > 0 && c !== codes[i - 1] && codes[i - 1]).length;
	}, 0);
	const pieces = worked.filter((w) => w.rows.length).length;

	const reasons: Reason[] = [
		{
			what: 'Kinds of stitch',
			found: kinds.length ? list.format(kinds) : 'only chains and slip stitches',
			points: Math.max(0, kinds.length - 1)
		},
		{
			what: 'Shaping',
			found:
				more && fewer
					? 'increases and decreases'
					: more
						? 'increases'
						: fewer
							? 'decreases'
							: 'none, every row is the same',
			points: Number(more) + Number(fewer)
		},
		{
			what: 'Starting',
			found: rings ? 'a magic ring' : 'a chain',
			points: rings ? 1 : 0
		},
		{
			what: 'Stitch pattern',
			found: mixed
				? `${some(mixed, 'round or row', 'rounds or rows')} mixing stitches or gaps`
				: 'one kind of stitch at a time',
			points: mixed ? 2 : 0
		},
		{
			what: 'Color changes',
			found: changes ? `${some(changes, 'change')} partway through a part` : 'none within a part',
			points: changes > 4 ? 2 : changes ? 1 : 0
		},
		{
			what: 'Joining',
			found: pieces > 1 ? `${pieces} pieces to put together` : 'nothing to join',
			points: pieces > 6 ? 3 : pieces > 3 ? 2 : pieces > 1 ? 1 : 0
		}
	];
	const points = reasons.reduce((n, r) => n + r.points, 0);
	return { level: LEVELS.findLast((l) => points >= l.from)!.name, points, reasons };
}

/** More than one kind of stitch in a row, or gaps left on purpose. */
function isMixed(row: MadeRow): boolean {
	if (row.kind === 'chain') return false;
	return new Set(row.made.map((m) => m.bunch?.kind ?? m.stitch)).size > 1;
}

/** Work in each stitch, against a single crochet: about how many times the yarn is pulled through. */
const WORK: Record<Stitch, number> = { ch: 0.5, slst: 0.5, sc: 1, hdc: 1.25, dc: 1.5, tr: 2 };
const workIn = ({ stitch, bunch }: Made): number =>
	!bunch
		? WORK[stitch]
		: // Each part of a popcorn is a whole stitch. The others stop one pull short, and end with one for all.
			bunch.kind === 'popcorn'
			? bunch.of * WORK[stitch] + 0.5
			: bunch.of * (WORK[stitch] - 0.5) + 0.5;
export const PACES = [
	{ rate: 8, name: 'Just learning' },
	{ rate: 12, name: 'Taking my time' },
	{ rate: 20, name: 'Comfortable' },
	{ rate: 40, name: 'Fast' }
] as const;
export const USUAL_PACE = 12;
const EACH_PIECE = 5;
const EACH_STEP = 10;

export interface Time {
	minutes: number;
	working: { what: string; minutes: number }[];
}

export function timeFor({ finishing }: Pattern, worked: readonly Worked[], rate: number): Time {
	const made = worked.flatMap((w) => w.rows.flatMap((r) => r.made));
	const pieces = worked.filter((w) => w.rows.length).length;
	const tall = made.some((m) => workIn(m) !== 1);
	const working = [
		{
			what: `${some(made.length, 'stitch', 'stitches')}, at ${rate} single crochets a minute${tall ? ', with taller stitches counted as slower and chains as quicker' : ''}`,
			minutes: made.reduce((n, m) => n + workIn(m), 0) / rate
		},
		{
			what: `${some(pieces, 'piece')} to start and fasten off, at ${EACH_PIECE} minutes each`,
			minutes: pieces * EACH_PIECE
		},
		...(finishing.length
			? [
					{
						what: `${some(finishing.length, 'step')} to put it together, at ${EACH_STEP} minutes each`,
						minutes: finishing.length * EACH_STEP
					}
				]
			: [])
	];
	return { minutes: working.reduce((n, w) => n + w.minutes, 0), working };
}

/** A time no more exact than the estimate is: to 5 minutes, then half hours, then whole hours. */
export function sayTime(minutes: number): string {
	if (minutes < 57.5) return `${Math.max(5, Math.round(minutes / 5) * 5)} minutes`;
	const hours = minutes < 600 ? Math.round(minutes / 30) / 2 : Math.round(minutes / 60);
	const whole = Math.floor(hours);
	return hours === 1
		? '1 hour'
		: `${whole.toLocaleString('en-US')}${hours > whole ? '½' : ''} hours`;
}
