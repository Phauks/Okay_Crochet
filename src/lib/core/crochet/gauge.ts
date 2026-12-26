/**
 * Compares a swatch with the gauge a pattern was written for. Gauge is how many stitches and rows
 * fit in a length, so fewer of them in the same length means each is bigger, and so is the piece.
 *
 * What to do about it follows yarnspirations.com (How to Measure Crochet Gauge), sarahmaker.com
 * (Crochet Gauge) and tlycblog.com (Crochet Gauge for Beginners), read on 2026-12-26: more stitches
 * than the pattern asks for needs a larger hook, fewer needs a smaller one, and rows are changed by
 * how high the loop is pulled up. How close counts as a match is this app's own choice.
 */
import type { Swatch, Unit } from '../library/swatch.ts';
import { sayPart } from './english.ts';
import { STITCH_WORDS, type Terms } from './parse.ts';
import type { MadeRow, Pattern, Stitch } from './pattern.ts';
import type { Worked } from './work.ts';

const CM = 2.54;
/** The length gauge is usually counted over, in inches. */
const USUAL = 4;
/** Half a stitch or row over that length is as finely as anyone can count. */
const NEAR = 0.5;

/** Stitches and rows in one inch. */
export interface Density {
	stitches: number;
	rows?: number;
}
export interface Gauge extends Density {
	/** What it's counted in, when it says. */
	stitch?: Stitch;
	/** The length it's counted over, as printed. */
	over: number;
	unit: Unit;
}

export const densityOf = ({ stitches, rows, over, unit }: Swatch): Density => {
	const inches = unit === 'cm' ? over / CM : over;
	return { stitches: stitches / inches, ...(rows && { rows: rows / inches }) };
};

const NUM = String.raw`\d+(?:\.\d+)?`;
const UNIT = String.raw`(?:inch(?:es)?|ins?\b\.?|["”″]|''|cms?\b\.?|centimet(?:er|re)s?)`;
const HALVES: Record<string, number> = { '½': 0.5, '¼': 0.25, '¾': 0.75 };
/** Measured by something other than single stitches and rows, or only roughly. */
const OTHER =
	/\b(?:clusters?|shells?|motifs?|squares? =|granny|bobbles?|puffs?|first|repeats?|reps?|spaces?|sps?|groups?|v-?st|\d*tog)\b/i;

type Token =
	{ is: 'length'; n: number; unit: Unit } | { is: 'stitches' | 'rows'; n: number; stitch?: Stitch };

/** Every count and length in it, in order, or undefined when some number is neither. */
function tokensIn(said: string, terms: Terms): { tokens: Token[]; named: Set<Stitch> } | undefined {
	const names = STITCH_WORDS[terms];
	const name = Object.keys(names)
		.sort((a, b) => b.length - a.length)
		.join('|');
	const tidy = said
		.toLowerCase()
		.replace(/(\d+)[ -]?([½¼¾])|([½¼¾])/g, (_, n = '0', a?: string, b?: string) =>
			String(+n + HALVES[a ?? b!])
		)
		.replace(/(?:(\d+)[ -])?\b(\d)\/(\d)\b/g, (_, n = '0', a: string, b: string) =>
			String(+n + +a / +b)
		)
		.replace(/(\d),(\d)(?!\d\d)/g, '$1.$2')
		.replace(/\b(?:to the|per|to an|an|one) inch\b/g, ' = 1 inch')
		// The hook is given with it in many patterns.
		.replace(/\b(?:size )?[a-z][-/ ]?\d+(?:\.\d+)?(?=[^a-z\d]*(?:\d+(?:\.\d+)? ?mm|hook))/g, ' ')
		.replace(new RegExp(`${NUM} ?mm\\b`, 'g'), ' ')
		// "4 x 4 inches" and "4 in by 4 in" are one length, each way.
		.replace(
			new RegExp(`(${NUM})[ -]*${UNIT}?\\s*(?:x|×|by)\\s*(${NUM})(?=[ -]*${UNIT})`, 'g'),
			(all, a: string, b: string) => (+a === +b ? b : all)
		);
	if (OTHER.test(tidy)) return undefined;
	const tokens: Token[] = [];
	const named = new Set<Stitch>();
	const rest = tidy
		.replace(
			new RegExp(
				`(${NUM})(?:[ -]*(${UNIT})|\\s*(?:(rows?|rnds?|rounds?|r)|(${name})s?|(st(?:itche)?s?|stitch))\\b)`,
				'g'
			),
			(_, n: string, unit?: string, row?: string, st?: string) => {
				if (unit) tokens.push({ is: 'length', n: +n, unit: unit.startsWith('c') ? 'cm' : 'in' });
				else if (row) tokens.push({ is: 'rows', n: +n });
				else {
					if (st) named.add(names[st]);
					tokens.push({ is: 'stitches', n: +n });
				}
				return ' ';
			}
		)
		.replace(new RegExp(`\\b(${name})s?\\b`, 'g'), (_, st: string) => {
			named.add(names[st]);
			return ' ';
		});
	return /\d/.test(rest) ? undefined : { tokens, named };
}

const inches = (t: { n: number; unit: Unit }) => (t.unit === 'cm' ? t.n / CM : t.n);

/** The gauge in some words, or undefined when it isn't plain stitches over a length. */
export function readGauge(said: string, terms: Terms = 'US'): Gauge | undefined {
	const read = tokensIn(said, terms);
	if (!read) return undefined;
	type Length = Extract<Token, { is: 'length' }>;
	/** Counts, and the length each lot is over. A length given twice, in inches and centimetres, is one. */
	const lots: { counts: Token[]; over?: Length }[] = [];
	const lengthFirst = read.tokens[0]?.is === 'length';
	let last: Token | undefined;
	for (const t of read.tokens) {
		if (t.is === 'length') {
			if (last?.is === 'length') {
				if (Math.abs(inches(t) / inches(last) - 1) > 0.07) return undefined;
				continue;
			}
			if (lengthFirst) lots.push({ counts: [], over: t });
			else if (lots.length) lots.at(-1)!.over = t;
		} else {
			if (!lengthFirst && last?.is !== 'stitches' && last?.is !== 'rows') lots.push({ counts: [] });
			lots.at(-1)!.counts.push(t);
		}
		last = t;
	}
	const found: Partial<Record<'stitches' | 'rows', number>> = {};
	let printed: Length | undefined;
	for (const { counts, over } of lots) {
		if (!over || !over.n || !counts.length) return undefined;
		for (const t of counts) {
			if (t.is === 'length') continue;
			const each = t.n / inches(over);
			// Two different counts of the same thing are two gauges, and there's no telling which to use.
			if (!each || (found[t.is] && Math.abs(found[t.is]! - each) > 0.01)) return undefined;
			found[t.is] = each;
			if (t.is === 'stitches') printed ??= over;
		}
	}
	if (!found.stitches || !printed) return undefined;
	return {
		stitches: found.stitches,
		...(found.rows && { rows: found.rows }),
		...(read.named.size === 1 && { stitch: [...read.named][0] }),
		over: printed.n,
		unit: printed.unit
	};
}

export interface PrintedGauge {
	/** The pattern's own words for it. */
	said: string;
	/** Missing when they can't be compared with a swatch. */
	gauge?: Gauge;
}

/** What a pattern says about gauge. `size` is what the library says about one of its own. */
export function gaugeOf(
	{ about }: Pick<Pattern, 'about'>,
	terms: Terms,
	size = ''
): PrintedGauge | undefined {
	const lines = about.filter((a) => a.kind === 'gauge').map((a) => a.text);
	// What follows may be about the yarn, so only a line that counts something is part of it.
	const said = lines
		.filter((l, i) => !i || /\d\s*(?:st|r(?:ow|nd|ound)|[hs]?dc|sc|h?tr)/i.test(l))
		.join('. ');
	if (said) {
		const gauge = readGauge(said, terms);
		return { said, ...(gauge && { gauge }) };
	}
	const own = new RegExp(`${NUM} stitches to the inch`).exec(size)?.[0];
	const gauge = own && readGauge(own);
	return gauge ? { said: own, gauge } : undefined;
}

/** How a swatch compares one way. `by` is the size it'll come to, as a share of the pattern's. */
export interface Compared {
	is: 'match' | 'more' | 'less';
	by: number;
}
function compare(theirs: number, mine: number): Compared {
	const off = (mine - theirs) * USUAL;
	return {
		is: Math.abs(off) <= NEAR + 1e-6 ? 'match' : off < 0 ? 'more' : 'less',
		by: theirs / mine
	};
}
export interface Result {
	wide: Compared;
	/** Missing when either doesn't count rows. */
	tall?: Compared;
}
export const compareGauge = (theirs: Density, mine: Density): Result => ({
	wide: compare(theirs.stitches, mine.stitches),
	...(theirs.rows && mine.rows && { tall: compare(theirs.rows, mine.rows) })
});

const percent = (by: number) => Math.max(1, Math.round(Math.abs(by - 1) * 100));

/** The answer in a few words, how far out it is, and what to do. */
export function sayResult({ wide, tall }: Result): { head: string; far: string; todo: string } {
	const across = wide.is === 'more' ? 'wider' : 'narrower';
	const up = tall?.is === 'more' ? 'taller' : 'shorter';
	if (wide.is === 'match' && (!tall || tall.is === 'match'))
		return {
			head: 'Your gauge matches',
			far: 'Your piece should come out the size the pattern means.',
			todo: tall
				? 'Go ahead with this yarn and hook.'
				: 'Go ahead with this yarn and hook. This only checks the width, because there are no rows to compare.'
		};
	if (wide.is === 'match')
		return {
			head: tall!.is === 'more' ? "It'll come out too tall" : "It'll come out too short",
			far: `The width is right, but it'll be about ${percent(tall!.by)}% ${up} than the pattern means.`,
			todo:
				tall!.is === 'more'
					? 'Keep the same hook. Pull the loop on your hook up less at the start of each stitch, then make another swatch.'
					: 'Keep the same hook. Pull the loop on your hook up a little higher at the start of each stitch, then make another swatch.'
		};
	const hook = wide.is === 'more' ? 'smaller' : 'bigger';
	const mixed = tall && tall.is !== 'match' && tall.is !== wide.is;
	return {
		head: mixed
			? wide.is === 'more'
				? "It'll come out too wide and too short"
				: "It'll come out too narrow and too tall"
			: wide.is === 'more'
				? "It'll come out too big"
				: "It'll come out too small",
		far: `About ${percent(wide.by)}% ${across} than the pattern means${
			!tall
				? ''
				: tall.is === 'match'
					? ', and the right height'
					: `, and about ${percent(tall.by)}% ${up}`
		}.`,
		todo: `Try a hook one size ${hook} and make another swatch.`
	};
}

export interface PartSize {
	/** Its place in the pattern's parts. */
	at: number;
	name: string;
	/** Around at its widest, for one made in rounds. */
	round: boolean;
	/** Stitches in its widest row. */
	stitches: number;
	/** Rows from end to end, when they're all the stitch the swatch is in. */
	rows?: number;
}

const real = (row: MadeRow) => row.made.filter((m) => !m.travel);
const main = (rows: readonly MadeRow[]) => {
	const uses = new Map<Stitch, number>();
	for (const { stitch } of rows.flatMap(real))
		if (stitch !== 'ch' && stitch !== 'slst') uses.set(stitch, (uses.get(stitch) ?? 0) + 1);
	return [...uses].sort((a, b) => b[1] - a[1])[0]?.[0];
};
/** The stitch most of the pattern is in. */
export const mainStitch = (worked: readonly Worked[]): Stitch | undefined =>
	main(worked.flatMap((w) => w.rows));

/**
 * How big each part is in stitches, to measure with someone's own gauge. Open work is left out,
 * because its chains and spaces aren't as wide as stitches.
 */
export function partSizes(
	{ parts }: Pattern,
	worked: readonly Worked[],
	swatch: Stitch | undefined
): PartSize[] {
	return parts.flatMap((part, at): PartSize[] => {
		if ((part.copy?.at ?? 1) > 1) return [];
		const rows = worked[at].rows.filter((r) => r.kind !== 'chain' && r.number > 0);
		if (!rows.length || rows.some((r) => real(r).some((m) => m.stitch === 'ch' || m.space)))
			return [];
		const round = rows.some((r) => r.kind === 'round');
		if (round && rows.some((r) => r.kind === 'row')) return [];
		const even = !round && rows.every((r) => real(r).every((m) => m.stitch === swatch));
		return [
			{
				at,
				name: sayPart({ name: part.name }),
				round,
				stitches: Math.max(...rows.map((r) => real(r).length)),
				...(even && { rows: rows.length })
			}
		];
	});
}

/** A length in few letters, so both sizes fit on a line each: 21.5 in, 54 cm. */
export function sayLength(inch: number, unit: Unit): string {
	const n = unit === 'cm' ? inch * CM : inch;
	const step = unit === 'cm' ? (n < 10 ? 0.5 : 1) : n < 5 ? 0.1 : 0.5;
	const tidy = +(Math.max(1, Math.round(n / step)) * step).toFixed(1);
	return `${tidy} ${unit}`;
}

/** What one part measures at a gauge, such as "21 in around, 6.5 in across". */
export function sayPartSize(part: PartSize, at: Density, unit: Unit): string {
	const wide = part.stitches / at.stitches;
	if (part.round)
		return `${sayLength(wide, unit)} around, ${sayLength(wide / Math.PI, unit)} across`;
	const long = part.rows && at.rows ? `, ${sayLength(part.rows / at.rows, unit)} long` : '';
	return `${sayLength(wide, unit)} wide${long}`;
}
