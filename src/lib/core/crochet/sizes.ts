/**
 * Many patterns are several in one: "Ch 64 (68, 72)" for three sizes, or "Option 1" and "Option 2".
 * This settles the printed lines for one size and one of each option, the way the designer says to:
 * use the number in the place of your size. Only what's printed for something else is left out, and
 * a line where that isn't clear is flagged.
 */
import type { Choices } from '../library/saved.ts';

/** Something to choose before starting, and what's chosen. */
export interface Choice {
	/** What the choice is kept under. */
	key: string;
	names: string[];
	/** The one the lines are settled for: the first, until one is chosen. */
	on: number;
	chosen: boolean;
}
export interface Sizes extends Choice {
	/** The printed line that names them, when one does. */
	at?: number;
	/** What each size measures, when a line before the first round says. */
	fits: string[];
}

export interface Settled {
	/** The words for this size. */
	text: string;
	/** Its place among the printed lines. */
	at: number;
	/** Why it can't be settled. */
	unclear?: string;
	/** Rounds printed just before this for other sizes or options, so they aren't missing. */
	passed?: number[];
}
export interface Read {
	rows: Settled[];
	sizes?: Sizes;
	options: Choice[];
}

const UNIT = String.raw`(?:"|”|″|''|cm\b|mm\b|m\b|g\b|oz\b|in(?:ch(?:es)?|s)?\b|y(?:ar)?ds?\b|st(?:itche)?s?\b|times\b)`;
const VALUE = String.raw`(?:\d+(?:\.\d+)?(?:[ -]\d\/\d)?[½¼¾⅓⅔⅛]?)`;
const RANGE = String.raw`${VALUE}(?:\s?[-–—]\s?${VALUE})?`;
/** A dash stands for a size the instruction isn't for. */
const EACH = String.raw`(?:${RANGE}|[-–—])\s?${UNIT}?`;
const BRACKET = String.raw`[([{]\s*${EACH}(?:\s*[,;|/]\s*${EACH})*\s*[)\]}]`;
const GROUP = () =>
	new RegExp(`(?<![\\d./])(${EACH})\\s*(${BRACKET}(?:\\s*,?\\s*${BRACKET})*)`, 'g');
const LIST = () => new RegExp(BRACKET, 'g');

const NUMBERED =
	/^\W*(?:rnds?|rounds?|rows?|r)\.?\s*(\d+)(?:\s*(?:-|–|—|to|&|and)\s*(\d+))?(?![\d./])/i;
const WORKED = /^\W*(?:(?:rnds?|rounds?|rows?|r)\.?\s*[\d–—-]|(?:ch|chain)\s*\d)/i;

const inside = (bracket: string) =>
	bracket
		.slice(1, -1)
		.split(/[,;|]|(?<=\S)\/(?=\S)(?!\d\b\s*$)/)
		.flatMap((s) => (/^\s*\d+(?:\/\d+)+\s*$/.test(s) ? s.split('/') : [s]))
		.map((s) => s.trim())
		.filter(Boolean);
const brackets = (all: string) => all.match(LIST()) ?? [];
const unitOf = (s: string) => new RegExp(`${UNIT}$`).exec(s)?.[0] ?? '';
const spread = new RegExp(`^(${VALUE}\\s?[-–—]\\s?)(${VALUE})`);

/** One size's value. In "7-10 (11, 12)" only the end of the range changes. */
function pick(values: readonly string[], on: number): string {
	const first = spread.exec(values[0]);
	const value = values[on];
	const own = on > 0 && first && !values.slice(1).some((v) => spread.test(v));
	return own && !/^[-–—]/.test(value) ? first[1] + value : value;
}

/**
 * With two sizes, "x 6 (12)" at the end of a round is a count and not a second size. With a noun
 * after it, or inside brackets of its own, it can only be sizes.
 */
function isCount(line: string, from: number, to: number, values: readonly string[]): boolean {
	if (values.length !== 2 || !NUMBERED.test(line)) return false;
	if (/^st/.test(unitOf(values[1])) && !unitOf(values[0])) return true;
	const before = line.slice(0, from);
	const after = line.slice(to);
	return /^\s*(?:$|[.,;])/.test(after) && !/(?:[([]|[-–—=])\s*$/.test(before);
}

interface OneLine {
	text: string;
	/** How many lists of numbers were settled. */
	found: number;
	/** The size this was settled for isn't worked here at all. */
	skip: boolean;
	unclear?: string;
}

/** One line for one of `of` sizes. */
export function settleLine(line: string, of: number, on: number): OneLine {
	let found = 0;
	let skip = false;
	let unclear: string | undefined;
	const head =
		NUMBERED.exec(line)?.[0].length ??
		/^\W*(?:rnds?|rounds?|rows?|r)\b\.?\s*/i.exec(line)?.[0].length ??
		0;
	const say = (value: string, from: number) => {
		found++;
		if (!/^[-–—]/.test(value)) return value;
		if (from <= head) skip = true;
		return value.replace(/^[-–—]/, '0');
	};
	let text = line.replace(GROUP(), (all: string, lead: string, rest: string, from: number) => {
		const lists = brackets(rest);
		const values = [lead.trim()];
		for (const [i, list] of lists.entries()) {
			values.push(...inside(list));
			if (values.length < of) continue;
			if (values.length > of) break;
			const used = all.lastIndexOf(list) + list.length;
			const end = i === lists.length - 1 ? all.length : used;
			if (isCount(line, from, from + end, values)) return all;
			return say(pick(values, on), from) + all.slice(end);
		}
		const lone = lists.map(inside);
		// "x 6 (12, 14, 16)": the brackets hold a whole list of their own, which is settled below.
		if (lone.flat().length % of === 0 && lone.flat().length >= of) return all;
		if (lone.flat().length > 1)
			unclear ??= `This gives ${values.length} numbers in "${all.trim()}", but there are ${of} sizes.`;
		return all;
	});
	text = text.replace(LIST(), (all: string, from: number) => {
		const values = inside(all);
		if (values.length !== of) return all;
		const value = say(values[on], from);
		return `(${value}${unitOf(value) ? '' : unitOf(values.at(-1)!).replace(/^(?=\w)/, ' ')})`;
	});
	if (of > 2)
		for (const by of ['\\/', '\\s?[-–—]\\s?'])
			text = text.replace(
				new RegExp(`(?<![\\d./–—-])${VALUE}(?:${by}${VALUE}){${of - 1}}(?![\\d/–—-])`, 'g'),
				(all: string, from: number) => say(all.split(new RegExp(by))[on].trim(), from)
			);
	return { text, found, skip, unclear };
}

/** Whether a line has a number for each of so many sizes. */
const hasSizes = (line: string, of: number) => settleLine(line, of, 0).found > 0;

const SIZE_WORD =
	/\b(?:(?:extra|x{1,4}|\d ?x)[- ](?:small|large)|[Ss]mall|[Mm]edium|[Ll]arge|SMALL|MEDIUM|LARGE|\dX[SL]?|X{0,5}[SL]|M|preemie|newborn|baby|toddler|child|teen|adult|\d+(?:-\d+)? ?(?:months?|mos?|years?|yrs?))\b/g;
const SIZE_NAME =
	/^(?:(?:extra|x{1,4}|\d ?x)[- ]?(?:small|large)|small|medium|large|\dx[sl]?|x{0,5}[sl]|m|[a-h]|(?:preemie|newborn|baby|toddler|child|kids?|teen|youth|adult|women|men)(?:'?s)?(?: (?:small|medium|large|x{0,5}[sl]|m))?|\d+(?:[-–]\d+)?(?: ?(?:t|m|y|months?|mos?|years?|yrs?))?)$/i;
const NOT_SIZES =
	/["”″]|\b(?:cm|mm|in|inch|inches|wide|tall|high|long|x|by|hook|needles?|approx\w*|about|around|one size)\b/i;
const SIZES =
	/^\W*(?:(?:finished|available|garment) )?sizes?\b(?:\s+(?:included|available))?\s*(.*)$/i;

/** The names in "S (M, L, XL)", "S, M, L", "S/M/L" or "S - M - L". */
function namesIn(text: string): string[] {
	const list = text
		.split(/\.\s|\.$/)[0]
		.replace(/^[\s:=–—-]+/, '')
		.trim();
	if (!list || list.length > 160) return [];
	const nested = /[([{]/.test(list);
	const by = nested
		? /[()[\]{},;|]+/
		: /[,;|]/.test(list)
			? /[,;|]|\band\b|\bor\b|&/
			: list.includes('/')
				? /\//
				: /\s[-–—]\s|(?<=[a-z])[-–—](?=\d?[A-Z])/;
	let names = list
		.split(by)
		.map((s) => s.trim().replace(/^(?:and|or) /, ''))
		.filter(Boolean);
	// "0-3 (3-6, 6-12) months"
	const unit = /\s*\b(months?|mos?|years?|yrs?)$/i;
	const last = names.at(-1) ?? '';
	if (unit.test(last) && names.slice(0, -1).every((n) => /^[\d–-]+$/.test(n))) {
		const word = unit.exec(last)![1];
		names = names
			.map((n) => n.replace(unit, ''))
			.filter(Boolean)
			.map((n) => `${n} ${word}`);
	}
	const good =
		names.length > 1 &&
		names.length <= 14 &&
		new Set(names.map(same)).size === names.length &&
		names.every((n) =>
			nested ? n.length <= 20 && n.split(' ').length <= 3 && !NOT_SIZES.test(n) : SIZE_NAME.test(n)
		);
	return good ? names : [];
}

/** Two ways of writing a size are the same size. */
const same = (name: string) =>
	name
		.toLowerCase()
		.replace(/\bextra\b/g, 'x')
		.replace(/\bsmall\b/g, 's')
		.replace(/\bmedium\b/g, 'm')
		.replace(/\blarge\b/g, 'l')
		.replace(/\b(\d)\s?x[- ]?l?\b/g, (_, n: string) => `${'x'.repeat(+n)}l`)
		.replace(/[\s-]+(?=[sl]\b)/g, '')
		.replace(/\s+/g, ' ')
		.trim();

/** The sizes a pattern comes in, from where it names them or from how its numbers are written. */
function findSizes(rows: readonly string[]): { names: string[]; at?: number } {
	for (const [i, row] of rows.entries()) {
		const named = SIZES.exec(row);
		const names =
			named && !/\bonly\b/i.test(row)
				? namesIn(named[1].replace(/^\W*$/, '') || (rows[i + 1] ?? ''))
				: /\b(?:parenthes[ei]s|brackets)\b/i.test(row)
					? [...new Map((row.match(SIZE_WORD) ?? []).map((n) => [same(n), n])).values()]
					: [];
		if (
			names.length > 1 &&
			rows.some(
				(r) =>
					r !== row &&
					(WORKED.test(r) || ONLY.test(r)) &&
					(ONLY.test(r) || hasSizes(r, names.length))
			)
		)
			return { names, at: i };
	}
	// Not named, but every list of numbers is as long as the next.
	const long = rows
		.filter((r) => WORKED.test(r))
		.flatMap((r) => {
			const of = [...r.matchAll(GROUP())].map((m) => 1 + brackets(m[2]).flatMap(inside).length);
			return of.some((n) => n > 2) ? [of.filter((n) => n > 2)] : [];
		});
	const [n] = long[0] ?? [];
	const names =
		long.length > 1 && long.flat().every((m) => m === n)
			? Array.from({ length: n }, (_, i) => `${nth(i + 1)} size`)
			: [];
	return { names };
}
const nth = (n: number) => `${n}${{ 1: 'st', 2: 'nd', 3: 'rd' }[n] ?? 'th'}`;

const ONLY = /(?:\bfor )?\bsizes? ([^:.()[\]]+?) only\b/i;
const ALL_SIZES = /^\W*(?:for )?all sizes\b\s*[:.,–—-]*\s*(.*)$/i;

/** Which sizes "M, L and XL" or "M to XL" are, or undefined when one isn't known. */
function whichSizes(text: string, names: readonly string[]): number[] | undefined {
	const at = (s: string) => names.findIndex((n) => same(n) === same(s));
	const out: number[] = [];
	for (const s of text.split(/\s*(?:,|&|\/|\band\b|\bor\b)\s*/).filter(Boolean)) {
		const one = at(s);
		if (one >= 0) {
			out.push(one);
			continue;
		}
		const [a, b] = s.split(/\s+(?:to|through)\s+|\s?[-–—]\s?/).map(at);
		if (!(a >= 0 && b > a)) return undefined;
		for (let i = a; i <= b; i++) out.push(i);
	}
	return out;
}

const OPTION =
	/^\W*(option|version|variation)\s+(\d|[A-H]|one|two|three|four|five)\b\s*(?:[:.)–—-]+\s*(.*))?$/i;
const EVERY_OPTION =
	/^\W*(?:for )?(?:both|all|either|any) (?:of the )?(?:options?|versions?|variations?)\b\s*[:.,–—-]*\s*(.*)$/i;
const ORDER = ['one', 'two', 'three', 'four', 'five'];
const orderOf = (s: string) => {
	const word = ORDER.indexOf(s.toLowerCase());
	return word >= 0 ? word : /\d/.test(s) ? +s - 1 : s.toUpperCase().charCodeAt(0) - 65;
};

const OFF = /\b(?:fasten|bind|finish|cast) off\b|\bF\.?O\b/i;

/** Starts a line of its own that says who the lines after it are for. */
export const isMarker = (row: string) =>
	OPTION.test(row) ||
	EVERY_OPTION.test(row) ||
	ALL_SIZES.test(row) ||
	/^\W*(?:for )?sizes? [^:.]{1,40}? only\b/i.test(row);

type Row = Settled & { gone?: boolean };

const highest = (rows: readonly Row[]) =>
	Math.max(0, ...rows.map(({ text }) => NUMBERED.exec(text)).map((m) => +(m?.[2] ?? m?.[1] ?? 0)));

/** Leaves out the options that weren't chosen. `heading` says which lines name a new part. */
function settleOptions(
	rows: Row[],
	chosen: Choices['options'],
	heading: (row: string) => boolean
): Choice[] {
	const heads = rows.flatMap((r, i) => {
		const m = r.gone ? null : OPTION.exec(r.text);
		return m
			? [{ i, order: orderOf(m[2]), title: `${m[1]} ${m[2]}`, rest: (m[3] ?? '').trim() }]
			: [];
	});
	const groups: (typeof heads)[] = [];
	for (const h of heads) {
		if (h.order === 0) groups.push([h]);
		else if (groups.at(-1)?.length === h.order) groups.at(-1)!.push(h);
	}
	const seen = new Map<string, number>();
	return groups
		.filter((g) => g.length > 1)
		.map((group) => {
			const names = group.map(({ title, rest }) =>
				rest && rest.length < 50 && !WORKED.test(rest) ? rest.replace(/[:.]$/, '') : title
			);
			const joined = names.join(' / ');
			const times = (seen.get(joined) ?? 0) + 1;
			seen.set(joined, times);
			const key = times > 1 ? `${joined} (${times})` : joined;
			const at = names.indexOf(chosen?.[key] ?? '');
			const on = Math.max(0, at);

			const bodies = group.map(({ i }, k) => rows.slice(i + 1, group[k + 1]?.i ?? i + 1));
			// The last one has nothing after it to say where it ends, so it's as long as the others.
			const parts = Math.max(...bodies.map((b) => b.filter((r) => heading(r.text)).length));
			const most = Math.max(...bodies.map(highest));
			const last = group.at(-1)!.i + 1;
			/** Where another option or one part too many starts, which has to be past its end. */
			let stop = last;
			for (let h = 0; stop < rows.length; stop++) {
				const { text } = rows[stop];
				if (OPTION.test(text) || (!isMarker(text) && heading(text) && ++h > parts)) break;
			}
			let end = rows.findIndex((r, i) => i >= last && i < stop && EVERY_OPTION.test(r.text));
			if (end >= 0) {
				const [, rest] = EVERY_OPTION.exec(rows[end].text)!;
				rows[end].text = rest;
				rows[end].gone = !rest;
			} else {
				end = rows.findIndex(
					(r, i) => i >= last && i < stop && +(NUMBERED.exec(r.text)?.[1] ?? 0) > most
				);
				// Nothing for everyone can follow an option that has already been fastened off.
				const done = bodies.slice(0, -1).some((b) => b.some((r) => OFF.test(r.text)));
				if (end < 0 || !most || parts || done) end = stop;
				else if (on < group.length - 1)
					rows[end].unclear =
						`I can't tell if this is only for "${names.at(-1)}" or for every option. If it's for every option, add a line above it that says "All options:".`;
			}
			bodies[bodies.length - 1] = rows.slice(last, end);
			group.forEach(({ i, rest }, k) => {
				if (names[k] === rest.replace(/[:.]$/, '') || !rest || k !== on) rows[i].gone = true;
				else rows[i].text = rest;
				if (k !== on) for (const r of bodies[k]) r.gone = true;
			});
			return { key, names, on, chosen: at >= 0 };
		});
}

/** Leaves out the lines that are only for other sizes. */
function settleOnly(
	rows: Row[],
	names: readonly string[],
	on: number,
	heading: (row: string) => boolean
) {
	/** Set while a "Size M only:" on a line of its own holds. */
	let block: number[] | undefined;
	let held = 0;
	/** Whether the pattern says further on where the lines for one size end. */
	const ends = (from: number) => {
		for (const { text } of rows.slice(from)) {
			if (ALL_SIZES.test(text) || ONLY.test(text)) return true;
			if (heading(text)) return false;
		}
		return false;
	};
	for (const [i, row] of rows.entries()) {
		const all = ALL_SIZES.exec(row.text);
		const only = ONLY.exec(row.text);
		if (all) {
			block = undefined;
			if (all[1]) row.text = all[1];
			else row.gone = true;
			continue;
		}
		if (only) {
			const which = whichSizes(only[1], names);
			if (!which) {
				row.unclear = `I don't know which sizes "${only[1]}" means. This pattern's sizes are ${names.join(', ')}.`;
				continue;
			}
			const before = row.text.slice(0, only.index).replace(/[([]\s*$/, '');
			const after = row.text
				.slice(only.index + only[0].length)
				.replace(/^\s*[)\]]/, '')
				.replace(before.trim() ? /^\s*(?=[:.])/ : /^[\s:.,–—-]+/, '');
			if (before.trim() && !NUMBERED.test(before)) {
				row.unclear = `Part of this line is only for some sizes. Put that part on a line of its own.`;
				continue;
			}
			if (!before.trim() && !after.trim()) {
				block = which;
				held = 0;
				row.gone = true;
				continue;
			}
			block = undefined;
			row.text = `${before.trim()}${after}`;
			row.gone = !which.includes(on);
			continue;
		}
		if (!block) continue;
		if (heading(row.text)) block = undefined;
		else if (WORKED.test(row.text) && held++ && !block.includes(on) && !ends(i)) {
			row.unclear = `I can't tell if this is only for size ${block.map((n) => names[n]).join(', ')} or for every size. If it's for every size, add a line above it that says "All sizes:".`;
			block = undefined;
		} else row.gone = !block.includes(on);
	}
}

const BEFORE =
	/\b(?:bust|chest|head|waist|hips?|foot|hand|length|circumference|width|around|measure\w*|fits?|size)\b/i;

/** Settles every line of a pattern for what's chosen. */
export function settle(
	printed: readonly string[],
	{ size, options }: Choices = {},
	heading: (row: string) => boolean = () => false
): Read {
	const { names, at: named } = findSizes(printed);
	const of = names.length;
	const at = names.findIndex((n) => n === size);
	const on = Math.max(0, at);
	const rows: Row[] = printed.map((text, i) => {
		if (!of) return { text, at: i };
		const { skip, unclear, text: now } = settleLine(text, of, on);
		return {
			text: SIZES.test(text) && !ONLY.test(text) ? text : now,
			at: i,
			...(skip && { gone: true }),
			...(unclear && WORKED.test(text) && { unclear })
		};
	});
	if (of) settleOnly(rows, names, on, heading);
	const choices = settleOptions(rows, options, heading);

	let passed: number[] = [];
	const out = rows.flatMap(({ gone, ...row }): Settled[] => {
		const m = NUMBERED.exec(row.text);
		if (gone) {
			// Not worked for this size or option, though the numbers after it carry on.
			if (m) for (let n = +m[1]; n <= +(m[2] ?? m[1]); n++) passed.push(n);
			return [];
		}
		if (!m || !passed.length) return [row];
		const mine = passed;
		passed = [];
		return [{ ...row, passed: mine }];
	});
	return {
		rows: out,
		options: choices,
		...(of > 0 && {
			sizes: { key: 'size', names, on, chosen: at >= 0, at: named, fits: fitsOf(printed, of) }
		})
	};
}

/** What each size measures, from the first line that gives it with a unit. */
function fitsOf(rows: readonly string[], of: number): string[] {
	const first = rows.findIndex((r) => WORKED.test(r));
	const unit = /\b(?:cm|in|inch|inches)\b|["”″]/i;
	const row = rows
		.slice(0, Math.max(0, first))
		.find(
			(r) => BEFORE.test(r) && unit.test(r) && !/gauge|tension|hook/i.test(r) && hasSizes(r, of)
		);
	const m =
		row && [...row.matchAll(GROUP())].find((g) => 1 + brackets(g[2]).flatMap(inside).length === of);
	if (!m) return [];
	const values = [m[1].trim(), ...brackets(m[2]).flatMap(inside)];
	const after = /^\s*(cm|inch(?:es)?|in)\b|^\s*(["”″])/i.exec(row.slice(m.index + m[0].length));
	const word = after?.[1] ? ` ${after[1]}` : (after?.[2] ?? '');
	return values.map((v) =>
		unitOf(v) ? v : v + (word || unitOf(values.at(-1)!).replace(/^(?=\w)/, ' '))
	);
}
