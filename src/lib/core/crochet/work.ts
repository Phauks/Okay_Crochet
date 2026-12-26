/**
 * Works a part stitch by stitch, as a person would, and checks the sums as it goes. The count a
 * designer prints at the end of each row is a checksum: a misread number almost always breaks it.
 */
import type { Action, Counted, Into, Line, Made, MadeRow, Part, Step } from './pattern.ts';
import { STITCH_NAMES } from './stitch-names.ts';

export interface Problem {
	line: number;
	row?: number;
	what: 'missing' | 'unread' | 'count' | 'too-many' | 'left-over' | 'no-start' | 'unclear';
	text: string;
}

export interface Worked {
	rows: MadeRow[];
	problems: Problem[];
}

const MOST_REPEATS = 2000;

const uses = (steps: readonly Step[]): number =>
	steps.reduce(
		(sum, s) =>
			sum +
			('act' in s
				? s.times === 'each'
					? 0
					: s.act.over * s.times
				: s.times === 'to-end'
					? 0
					: uses(s.group) * s.times),
		0
	);

type Workable = Pick<Line, 'kind' | 'start' | 'steps' | 'skipFirst' | 'back' | 'joinsLast'>;

/** The row below, as something to work into. */
interface Below {
	made: readonly Made[];
	/** Its chains are spaces to work around or pass over, rather than stitches. */
	open: boolean;
	/** Its decreases are counted apart, so "dc" doesn't mean a "dc2tog". */
	apart: boolean;
	/** The starting chain, where every stitch is a chain and naming them says nothing. */
	plain: boolean;
}
const NOTHING: Below = { made: [], open: false, apart: false, plain: true };

interface RowWork {
	made: Made[];
	used: number;
	/** Stitches below that nothing was worked into or skipped, at the end. */
	left: number;
	/** Something was asked for that isn't there. */
	short?: string;
	/** Two lengths of chain with nothing between them, such as "ch 10" and "ch 7". */
	runOn?: [number, number];
	/** It names what it's worked into, so it may pass over the rest without saying so. */
	named: boolean;
}

const naming = (steps: readonly Step[]): boolean =>
	steps.some((s) => ('act' in s ? !!(s.act.into || s.act.run) : naming(s.group)));

/** Decreases of any kind. */
const together = (m: Made) => m.kind === 'decrease';

function workRow(line: Workable, below: Below): RowWork {
	const made: Made[] = [];
	const travelled = below.made.findIndex((m) => !m.travel);
	const lead = Math.max(0, travelled);
	/** What can be worked into. Slip stitches that only moved along are passed. */
	const under = below.made.slice(lead);
	const size = under.length;
	/** Going back along the other side of the chain, where the last chain is already filled. */
	let other = false;
	const from = line.start === 'chain' && line.kind !== 'chain' ? line.skipFirst : 0;
	// Slip stitches along start from the join, which already sits in the first stitch.
	let used = line.steps[0] && 'act' in line.steps[0] && line.steps[0].act.travel ? 1 : from;
	/** Where a round's first stitch went. The round ends when it comes back to it. */
	let first: number | undefined;
	/** Where the last stitch went. */
	let here = Math.max(0, used - 1);
	let short: string | undefined;
	let runOn: [number, number] | undefined;
	/** The length of chain just made, when nothing has come after it. */
	let chain = 0;
	const ring = line.start === 'ring';
	const named = !below.plain && naming(line.steps);
	const turnsRound = line.kind === 'round' && (named || below.open);
	const end = () => size + (turnsRound ? (first ?? 0) : 0);
	const at = (p: number): Made | undefined => (p < end() ? under[p % size] : undefined);
	/** Its place in the whole row below. Past the end stays past the end. */
	const index = (p: number) => (p < end() ? lead + (p % size) : lead + size + p - end());

	const passes = (m: Made) => below.open && m.kind === 'chain';
	/** The next one it can go into, from here. */
	const next = (into?: Into): number => {
		if (!into || !('stitch' in into) || below.plain) {
			let p = used;
			for (let m = at(p); m && passes(m); m = at(p)) p++;
			return p;
		}
		for (let p = used; p < end(); p++) {
			const m = at(p)!;
			if (m.stitch !== into.stitch) continue;
			if (into.together ? together(m) : !(below.apart && together(m))) return p;
		}
		short ??= 'end';
		return end();
	};
	/** The chain space that comes next, as where it starts and how long it is. */
	const nextSpace = (into: {
		space: number | 'any';
	}): { start: number; of: number } | undefined => {
		for (let p = used; p < end(); p++) {
			const c = at(p)!.chain;
			if (!c || at(p)!.kind !== 'chain') continue;
			// Part way along one is still in it only when slip stitches led there.
			if (c.at !== 1 && first !== undefined) continue;
			if (into.space !== 'any' && c.of !== into.space) continue;
			return { start: p - c.at + 1, of: c.of };
		}
		return undefined;
	};
	const took = (p: number, to = p) => {
		first ??= p;
		here = p;
		used = to + 1;
	};

	const run = (act: Action, repeat?: Made['repeat']) => {
		if (act.stitch === 'skip') {
			if (act.run) {
				for (let m = at(next()); m && act.run.includes(m.stitch); m = at(next())) took(next());
				return;
			}
			if (act.into && 'space' in act.into) {
				const space = nextSpace(act.into);
				if (space) took(space.start, space.start + space.of - 1);
				else short ??= 'space';
			} else took(next(act.into));
			return;
		}
		const chains = act.stitch === 'ch' && !act.standsFor;
		let into: number[] = [];
		let space: number | undefined;
		if (ring || chains) into = [];
		else if (act.travel) {
			// Moving along uses nothing up: the round starts from the last place it reaches.
			const p = next(act.into);
			into = [index(p)];
			here = p;
			used = p + 1;
		} else if (act.same) {
			into = [index(here)];
			space = made.findLast((m) => m.kind !== 'chain')?.space;
			first ??= here;
		} else if (act.into && 'space' in act.into) {
			const found = nextSpace(act.into);
			if (!found) short ??= 'space';
			else {
				const { start, of } = found;
				const nth = act.into.chain;
				// Halfway along, which is where a stitch around a space hangs from.
				const p = nth ? start + Math.min(nth, of) - 1 : start + Math.floor((of - 1) / 2);
				into = [index(p)];
				if (!nth) space = of;
				took(p, nth ? p : start + of - 1);
			}
		} else if (act.over > 0) {
			for (let i = 0; i < act.over; i++) {
				const p = next(i ? undefined : act.into);
				into.push(other ? size - 2 - p : index(p));
				took(p);
			}
		} else into = [];
		if (!chains) chain = 0;
		for (let i = 0; i < act.make; i++) {
			made.push({
				stitch: act.standsFor ?? act.stitch,
				into,
				kind: chains
					? 'chain'
					: act.make > 1 || act.same
						? 'increase'
						: act.over > 1
							? 'decrease'
							: 'plain',
				repeat,
				share: act.make > 1 ? { at: i + 1, of: act.make } : undefined,
				...(space && { space }),
				...(act.same && { same: true }),
				...(act.chains && { chains: act.chains }),
				...(act.travel && { travel: true })
			});
		}
	};

	/** Stitches left to work into. */
	const left = () => {
		let n = 0;
		for (let p = used; p < end(); p++) if (!passes(at(p)!)) n++;
		return n;
	};
	const several = (act: Action, times: number, repeat?: Made['repeat']) => {
		const n = Math.min(times, MOST_REPEATS);
		// The round starts at the last place slip stitches lead to, which is still to be worked into.
		const start = made.length;
		for (let k = 0; k < n; k++) run(act, repeat);
		if (act.stitch === 'ch' && !act.standsFor && line.kind !== 'chain') {
			made.slice(start).forEach((m, k) => (m.chain = { at: k + 1, of: n }));
			if (chain) runOn ??= [chain, n];
			chain = n;
		}
	};
	const walk = (steps: readonly Step[], after: number, repeat?: Made['repeat']) => {
		steps.forEach((s, i) => {
			const later = after + uses(steps.slice(i + 1));
			if ('act' in s) {
				const last = steps[i + 1];
				several(
					s.act,
					s.times === 'each'
						? Math.max(0, Math.floor((left() - later) / Math.max(1, s.act.over)))
						: s.times,
					repeat
				);
				if (s.act.travel && !(last && 'act' in last && last.act.travel)) used = here;
				return;
			}
			if (s.times === 'to-end' && naming(s.group)) {
				// What it goes into is named, so the only way to know how often it fits is to try.
				const keep = Math.max(later, s.leave ?? 0);
				const from = made.length;
				const ends: number[] = [];
				while (ends.length < MOST_REPEATS && left() > keep) {
					const was = { used, first, here, chain, short, runOn, made: made.length };
					walk(s.group, 0);
					if (short === was.short && used > was.used && used <= end() && left() >= keep) {
						ends.push(made.length);
						continue;
					}
					({ used, first, here, chain, short, runOn } = was);
					made.length = was.made;
					break;
				}
				let k = 0;
				for (let m = from; m < made.length; m++) {
					if (m >= ends[k]) k++;
					made[m].repeat = { at: k + 1, of: ends.length };
				}
				return;
			}
			const each = Math.max(1, uses(s.group));
			const n =
				s.times === 'to-end'
					? Math.max(0, Math.floor((left() - Math.max(later, s.leave ?? 0)) / each))
					: s.times;
			for (let k = 0; k < Math.min(n, MOST_REPEATS); k++) walk(s.group, 0, { at: k + 1, of: n });
		});
	};
	walk(line.steps, 0);
	if (line.back) {
		const front = used;
		other = true;
		used = 0;
		walk(line.back, line.skipFirst + 1);
		// Too few chains for the other side is as wrong as too few for the first.
		used = Math.max(front, used + line.skipFirst + 1);
	}
	if (line.joinsLast) {
		// It would have gone where the round began, and the join goes there instead.
		const last = made.pop();
		if (last && first !== undefined && used > size + first) used = size + first;
		if (short === 'end') short = undefined;
	}
	// Stitches between spaces are passed without a word, so they aren't left over after the last one.
	const spent = made.findLast((m) => m.kind !== 'chain')?.space && !nextSpace({ space: 'any' });
	return { made, used, left: ring || spent ? 0 : left(), short, runOn, named };
}

/** Each kind of thing a row holds, for a count that lists them. */
function countOf(made: readonly Made[], what: Counted, all: readonly Counted[]): number {
	if ('space' in what)
		return made.filter((m) => m.kind === 'chain' && m.chain?.of === what.space && m.chain.at === 1)
			.length;
	// Decreases are in with the rest unless the count lists them apart.
	const apart = all.some((c) => 'stitch' in c && c.together && c.stitch === what.stitch);
	return made.filter(
		(m) =>
			!m.travel &&
			m.stitch === what.stitch &&
			(what.together ? together(m) : !(apart && together(m)))
	).length;
}
const sayCounted = (c: Counted, n: number) =>
	'space' in c
		? `${n} chain-${c.space} ${n === 1 ? 'space' : 'spaces'}`
		: `${n} ${c.together ? `${STITCH_NAMES[c.stitch][0]} ${n === 1 ? 'decrease' : 'decreases'}` : STITCH_NAMES[c.stitch][n === 1 ? 0 : 1]}`;
const list = (all: string[]) =>
	all.length < 2 ? all.join('') : `${all.slice(0, -1).join(', ')} and ${all.at(-1)}`;

/** Where a printed count and the stitches disagree. */
function miscounted(made: readonly Made[], tally: readonly Counted[]): string | undefined {
	const wrong = tally.filter((c) => countOf(made, c, tally) !== c.count);
	if (!wrong.length) return undefined;
	return `The pattern says ${list(wrong.map((c) => sayCounted(c, c.count)))}, but this works out to ${list(wrong.map((c) => sayCounted(c, countOf(made, c, tally))))}.`;
}

/** Real stitches: not chains, and not slip stitches that only move along. */
const solid = (made: readonly Made[]) =>
	made.filter((m) => m.kind !== 'chain' && m.stitch !== 'slst').length;

/** How the next row should see this one, going by what its count calls a stitch. */
function asBelow(row: MadeRow | undefined, line: Line | undefined): Below {
	if (!row) return NOTHING;
	const { made } = row;
	const { tally, stated } = line ?? {};
	return {
		made,
		open: tally
			? made.some((m) => m.kind === 'chain')
			: stated !== undefined &&
				row.kind !== 'chain' &&
				stated !== made.length &&
				stated === solid(made),
		plain: row.kind === 'chain',
		apart: !!tally?.some((c) => 'stitch' in c && c.together)
	};
}

/** The same steps with "5 more times" taken as 5 in all, or nothing when it isn't said. */
function notMore(steps: readonly Step[]): { steps: Step[]; times: number } | undefined {
	const i = steps.findIndex((s) => 'group' in s && s.more);
	const s = steps[i];
	if (!s || !('group' in s) || s.times === 'to-end') return undefined;
	return { steps: steps.with(i, { ...s, times: s.times - 1, more: false }), times: s.times - 1 };
}

const chainy = (made: readonly Made[]) => made.some((m) => m.kind === 'chain' || m.travel);
/** The line with the count for a row, which is another line's when the row repeats it. */
const stated = (part: Part, row: MadeRow): Line => part.lines[row.copyOf ?? row.line];

export function workPart(part: Part): Worked {
	const rows: MadeRow[] = [];
	const problems: Problem[] = [];
	const lineOf = new Map<number, number>();
	part.lines.forEach((l, i) => {
		if (l.kind === 'round' || l.kind === 'row')
			for (let n = l.from; n <= l.to; n++) if (l.copies?.[0] !== n) lineOf.set(n, i);
	});

	part.lines.forEach((line, index) => {
		if (line.unclear) problems.push({ line: index, what: 'unclear', text: line.unclear });
		if (line.kind === 'note' && line.unread === undefined) return;
		if (line.unread !== undefined) {
			problems.push({ line: index, what: 'unread', text: `I couldn't read "${line.unread}".` });
			// With its count known, the rounds after it can still be worked and checked.
			const below = rows.at(-1)?.made.length ?? 0;
			const n = line.stated;
			if (n && (below || line.from === 1))
				for (let r = line.from; r <= line.to; r++)
					rows.push({
						number: r,
						line: index,
						kind: line.kind === 'row' ? 'row' : 'round',
						start: below ? 'previous' : 'ring',
						turned: line.kind === 'row' && below > 0,
						made: Array.from({ length: n }, (_, i) => ({
							stitch: 'sc',
							into: below ? [Math.floor((i * below) / n)] : [],
							kind: 'plain'
						})),
						below,
						used: below
					});
			return;
		}
		let due =
			(part.lines.slice(0, index).findLast((l) => l.kind === line.kind && l.to > 0)?.to ?? 0) + 1;
		while (line.passed?.includes(due)) due++;
		if (line.kind !== 'chain' && line.from > due) {
			const word = line.kind === 'round' && !line.word ? 'Round' : 'Row';
			problems.push({
				line: index,
				what: 'missing',
				text:
					line.from - due === 1
						? `${word} ${due} is missing before this.`
						: `${word}s ${due} to ${line.from - 1} are missing before this.`
			});
		}
		for (let n = line.from; n <= line.to; n++) {
			let use = line;
			let copyOf: number | undefined;
			let sameAs = 0;
			// A repeated row may itself repeat another, always an earlier one.
			for (let row = n; use.copies;) {
				const to = use.copies[(row - use.from) % use.copies.length];
				const from = to < row ? lineOf.get(to) : undefined;
				if (from === undefined) {
					problems.push({
						line: index,
						row: n,
						what: 'no-start',
						text: `It repeats a row that isn't here.`
					});
					return;
				}
				use = part.lines[from];
				if (copyOf === undefined) [copyOf, sameAs] = [from, to];
				row = to;
			}
			const chained = (chain: number) =>
				rows.push({
					number: n,
					line: index,
					kind: 'chain',
					start: 'chain',
					turned: false,
					made: Array.from({ length: chain }, () => ({ stitch: 'ch', into: [], kind: 'chain' })),
					below: 0,
					used: 0
				});
			if (use.chain) chained(use.chain);
			const last = rows.at(-1);
			const below = last?.made.length ?? 0;
			if (!last && use.start === 'previous') {
				problems.push({
					line: index,
					row: n,
					what: 'no-start',
					text: `There's nothing to work into yet. The first row may be missing.`
				});
				return;
			}
			/** The line with the count for this row. */
			const counted = line.again && copyOf !== undefined ? part.lines[copyOf] : line;
			const under = asBelow(last, last && stated(part, last));
			let work = workRow(use, under);
			/** What it says about how often to repeat can't be right, but the count shows what is. */
			let fits: number | undefined;
			const less = notMore(use.steps);
			if (less && (work.short || work.used > below)) {
				const again = workRow({ ...use, steps: less.steps }, under);
				if (
					!again.short &&
					again.used <= below &&
					(counted.tally
						? !miscounted(again.made, counted.tally)
						: counted.stated === again.made.length)
				) {
					fits = less.times;
					work = again;
				}
			}
			const { made, used, left, short, runOn, named } = work;
			const turned = use.kind === 'row' && last !== undefined;
			rows.push({
				number: n,
				line: index,
				kind: use.kind as MadeRow['kind'],
				...(line.word && { word: line.word }),
				...(line.again && { copyOf, sameAs }),
				start: use.start,
				ring: use.ring,
				turned,
				made,
				below,
				used
			});
			for (const strand of use.strands ?? []) {
				chained(strand.chain);
				const more = workRow(
					{ ...strand, kind: 'row', start: 'chain' },
					{ ...NOTHING, made: rows.at(-1)!.made }
				);
				rows.push({
					number: n,
					line: index,
					kind: 'row',
					start: 'chain',
					turned: true,
					made: more.made,
					used: more.used,
					below: strand.chain
				});
				if (more.used !== strand.chain)
					problems.push({
						line: index,
						row: n,
						what: more.used > strand.chain ? 'too-many' : 'left-over',
						text: `This works into ${more.used} of the ${strand.chain} chains just made.`
					});
			}
			const word = line.kind === 'round' && !line.word ? 'round' : 'row';
			const before = problems.length;
			const loose = named || under.open;
			if (fits)
				problems.push({
					line: index,
					row: n,
					what: 'count',
					text: `It says "${fits} more times", but the stitch count and the ${word} below only fit ${fits} times in all. That's how it's worked here.`
				});
			if (use.start !== 'ring' && use.kind !== 'chain') {
				if (loose) {
					if (short || used > below + made.length)
						problems.push({
							line: index,
							row: n,
							what: 'too-many',
							text:
								short === 'space'
									? `This needs a chain space that the ${word} below doesn't have.`
									: `This runs past the end of the ${word} below, which has ${solid(under.made)} stitches.`
						});
					else if (left > 0 && !(counted.tally && !miscounted(made, counted.tally)))
						problems.push({
							line: index,
							row: n,
							what: 'left-over',
							text: `This stops ${left} short of the end of the ${word} below, which has ${solid(under.made)} stitches.`
						});
				} else if (used > below)
					problems.push({
						line: index,
						row: n,
						what: 'too-many',
						text: `This needs ${used} stitches to work into, but the ${word} below has ${below}.`
					});
				else if (used < below)
					problems.push({
						line: index,
						row: n,
						what: 'left-over',
						text: `This stops ${below - used} short of the end of the ${word} below, which has ${below} stitches.`
					});
			}
			if (counted.tally) {
				const wrong = miscounted(made, counted.tally);
				if (wrong)
					problems.push({
						line: index,
						row: n,
						what: 'count',
						text:
							problems.length > before
								? wrong
								: `${wrong} The stitches fit the ${word} below, so the printed count may be the mistake.`
					});
				if (runOn)
					problems.push({
						line: index,
						row: n,
						what: 'count',
						text: `Chain ${runOn[0]} runs straight into chain ${runOn[1]} here. A stitch may be missing between them.`
					});
				// The stitches here are what the next line is worked into, whatever the count says.
				continue;
			}
			const says = counted.stated;
			if (says !== undefined && says !== made.length && !(chainy(made) && says === solid(made)))
				problems.push({
					line: index,
					row: n,
					what: 'count',
					text: `The pattern says ${says} stitches, but this works out to ${made.length}.`
				});
			if (line.faint) {
				// The next round says how many stitches it needs, which stands in for the lost count.
				const next = part.lines.slice(index + 1).find((l) => l.kind !== 'note');
				if (!next || next.steps.length === 0 || uses(next.steps) !== made.length)
					problems.push({
						line: index,
						row: n,
						what: 'count',
						text: `The printed count is too faint to read. This works out to ${made.length} stitches.`
					});
			}
			// Carry on from the printed count, so one misread number flags its own line and not every line after it.
			if (problems.length > before && line.stated) {
				while (made.length < line.stated)
					made.push({
						stitch: made.at(-1)?.stitch ?? 'sc',
						into: [Math.max(0, below - 1)],
						kind: 'plain'
					});
				made.length = line.stated;
				return;
			}
		}
	});
	return { rows, problems };
}
