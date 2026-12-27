/**
 * Writes a line of a pattern in standard abbreviations, from the data, so a pattern printed in
 * whole words can be read short too. What this writes, `parse.ts` reads back as the same thing.
 */
import { nameOf } from './bunch.ts';
import type { Terms } from './parse.ts';
import { notesBefore } from './steps.ts';
import type {
	Action,
	Bunch,
	Counted,
	Into,
	Line,
	Loop,
	Made,
	MadeRow,
	Part,
	Post,
	Step,
	Stitch
} from './pattern.ts';

const NAMES: Record<Terms, Record<Stitch, string>> = {
	US: { ch: 'ch', slst: 'sl st', sc: 'sc', hdc: 'hdc', dc: 'dc', tr: 'tr' },
	UK: { ch: 'ch', slst: 'ss', sc: 'dc', hdc: 'htr', dc: 'tr', tr: 'dtr' }
};
/** How many chains stand as tall as each stitch. */
const HEIGHT: Record<Stitch, number> = { ch: 1, slst: 1, sc: 1, hdc: 2, dc: 3, tr: 4 };

const upper = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const times = (what: string, n: number) => (n === 1 ? what : `${what} x ${n}`);
const nth = (n: number) => `${n}${n === 2 ? 'nd' : n === 3 ? 'rd' : 'th'}`;

const POST = { front: 'FP', back: 'BP' };
const BUNCH = { bobble: 'bobble', puff: 'puff', popcorn: 'popcorn', cluster: 'cl' };
/** A stitch, or "5-dc bobble". */
const short = (
	{ stitch, bunch, post }: { stitch: Stitch; bunch?: Bunch; post?: Post },
	terms: Terms
) =>
	bunch
		? `${bunch.of}-${NAMES[terms][stitch]} ${BUNCH[bunch.kind]}`
		: (post ? POST[post] : '') + NAMES[terms][stitch];

const place = (into: Into, terms: Terms): string =>
	'stitch' in into
		? short(into, terms) + (into.together ? '2tog' : '')
		: 'bunch' in into
			? BUNCH[into.bunch]
			: 'gap' in into
				? 'sp between groups'
				: into.back
					? 'same sp as beg ch'
					: into.corner
						? `next corner ${into.space === 'any' ? '' : `ch-${into.space} `}sp`
						: `${into.chain ? `${into.chain}${['st', 'nd', 'rd'][into.chain - 1] ?? 'th'} ch of ` : ''}next ${into.space === 'any' ? '' : `ch-${into.space} `}sp`;

const LOOP = { back: 'BLO', front: 'FLO' };
/** The one loop that every stitch here goes under, when they all do. */
function loopOf(steps: readonly Step[]): Loop | undefined {
	const loops = new Set<Loop | undefined>();
	const look = (all: readonly Step[]) => {
		for (const s of all)
			if ('group' in s) look(s.group);
			else if (s.act.stitch !== 'skip' && s.act.stitch !== 'ch') loops.add(s.act.loop);
	};
	look(steps);
	return loops.size === 1 ? [...loops][0] : undefined;
}
const bothLoops = (steps: readonly Step[]): Step[] =>
	steps.map((s) =>
		'group' in s
			? { ...s, group: bothLoops(s.group) }
			: { ...s, act: { ...s.act, loop: undefined } }
	);

function shortAct(
	act: Action,
	n: number | 'each',
	terms: Terms,
	end: string,
	/** The name to use for it, when it isn't a plain one. */
	as?: string
): string {
	if (act.loop)
		return `${shortAct({ ...act, loop: undefined }, n, terms, end)} in ${LOOP[act.loop]}`;
	if (act.by)
		return `${act.by.map((b) => `${short(b, terms)} ${b.post ? 'around' : 'in'} each ${short(b.into, terms)}`).join(' and ')} ${end}`;
	if (act.post)
		return shortAct(
			{ ...act, post: undefined },
			n,
			terms,
			end,
			short({ stitch: act.stitch as Stitch, post: act.post }, terms)
		).replace(/ in (?=(?:next|each|same) )/, ' around ');
	if (act.run) return `sk ${act.run.map((s) => `${NAMES[terms][s]}s`).join(' and ')}`;
	if (act.stitch === 'skip')
		return !act.into
			? `sk ${n}`
			: 'space' in act.into
				? `sk ${place(act.into, terms)}`
				: `sk ${n === 1 ? 'next' : n} ${place(act.into, terms)}`;
	const names = NAMES[terms];
	const st = as ?? short({ stitch: act.stitch, bunch: act.bunch }, terms);
	/** Only plain single crochet has short names for these. */
	const sc = act.stitch === 'sc' && !as;
	if (act.bunch && n !== 'each' && n > 1 && !act.same && !act.into)
		return times(shortAct(act, 1, terms, end), n);
	if (act.standsFor) {
		const chains = `ch ${act.chains ?? HEIGHT[act.standsFor]}`;
		const stand = names[act.standsFor];
		return act.over > 1
			? `${chains}, ${stand} in next st (counts as ${stand}${act.over}tog)`
			: `${chains} (counts as first ${stand})`;
	}
	if (act.stitch === 'ch') return `ch ${n}`;
	if (act.same) return `${n === 1 ? '' : `${n} `}${st} in same st`;
	if (act.into && act.over === 1) {
		const made = `${act.make > 1 ? `${act.make} ` : ''}${st} in `;
		if (!('stitch' in act.into || 'bunch' in act.into))
			return times(made + place(act.into, terms), n === 'each' ? 1 : n);
		return `${made}next ${n === 1 ? '' : `${n} `}${place(act.into, terms)}`;
	}
	if (n === 'each' && act.over > 1)
		return sc && act.over === 2 ? `dec ${end}` : `${st}${act.over}tog ${end}`;
	const many = n === 'each' ? 1 : n;
	if (act.over > 1) return times(sc && act.over === 2 ? 'dec' : `${st}${act.over}tog`, many);
	if (act.make > 1) {
		const inc = sc && act.make === 2;
		if (n === 'each') return `${inc ? 'inc' : `${act.make} ${st}`} in each st ${end}`;
		return inc ? times('inc', n) : `${act.make} ${st} in next ${n === 1 ? 'st' : `${n} sts`}`;
	}
	return n === 'each' ? `${st} in each st ${end}` : n === 1 ? st : `${n} ${st}`;
}

function shortSteps(all: readonly Step[], terms: Terms, end: string, inside = false): string {
	const loop = inside ? undefined : loopOf(all);
	const steps = loop ? bothLoops(all) : all;
	const lead = loop ? `in ${LOOP[loop]}, ` : '';
	/** Only one repeat in a line can use the star. */
	const star = steps.findIndex((s) => 'group' in s && s.times === 'to-end' && !s.until);
	const out: string[] = [];
	for (let i = 0; i < steps.length; i++) {
		const [way, then] = [steps[i], steps[i + 1]];
		// Slip stitches along to a corner, and the one that goes into it.
		if (
			'group' in way &&
			way.until &&
			way.group.every((s) => 'act' in s && s.act.travel) &&
			then &&
			'act' in then &&
			then.act.travel
		) {
			out.push(`${NAMES[terms].slst} to corner sp`);
			i++;
			continue;
		}
		const all = inOnePlace(steps, i);
		if (all) {
			out.push(shared(steps.slice(i, i + all), terms, inSpace(steps, i)));
			i += all - 1;
		} else
			out.push(
				one(steps[i], i).replace(/ in same st$/, inSpace(steps, i) ? ' in same sp' : ' in same st')
			);
	}
	return lead + out.join(', ');

	function one(s: Step, i: number): string {
		if ('act' in s) return shortAct(s.act, s.times, terms, end);
		const body = shortSteps(s.group, terms, end, true);
		if (s.more && s.times !== 'to-end') return `(${body}) x ${s.times - 1} more`;
		if (s.times !== 'to-end') return `(${body}) x ${s.times}`;
		if (s.until) return `(${body}) to corner`;
		if (inside || i !== star) return `(${body}) ${end}`;
		const to = s.leave ? `to last ${s.leave === 1 ? 'st' : `${s.leave} sts`}` : end;
		return `*${body}; rep from * ${to}`;
	}
}

/** Whether the last place named before here is a space. */
function inSpace(steps: readonly Step[], i: number): boolean {
	const s = steps.slice(0, i).findLast((s) => 'act' in s && s.act.into);
	return !!s && 'act' in s && !!s.act.into && ('space' in s.act.into || 'gap' in s.act.into);
}

/** How many steps from here all go in one place, with chains between them: "(3 dc, ch 2, 3 dc) in next st". */
function inOnePlace(steps: readonly Step[], i: number): number {
	const first = steps[i];
	const isSame = (s: Step) => 'act' in s && !!s.act.same;
	const chains = (s: Step) => 'act' in s && s.act.stitch === 'ch' && !s.act.standsFor;
	if (!('act' in first) || first.act.travel || first.act.standsFor) return 0;
	const { act } = first;
	const starts =
		act.stitch !== 'skip' &&
		act.stitch !== 'ch' &&
		!act.run &&
		(act.same || (first.times === 1 && act.over === 1)) &&
		!(act.into && 'space' in act.into && act.into.chain);
	if (!starts) return 0;
	let last = i;
	for (let k = i + 1; k < steps.length && (isSame(steps[k]) || chains(steps[k])); k++)
		if (isSame(steps[k])) last = k;
	return last > i && steps.slice(i, last).some(chains) ? last - i + 1 : 0;
}
function shared(steps: readonly Step[], terms: Terms, space: boolean): string {
	const [first] = steps;
	const into = 'act' in first ? first.act.into : undefined;
	const all = steps.map((s) => {
		if (!('act' in s)) return '';
		const n = s.act.make * (s.times === 'each' ? 1 : s.times);
		if (s.act.stitch === 'ch') return `ch ${n}`;
		const st = short(
			{ stitch: s.act.stitch as Stitch, bunch: s.act.bunch, post: s.act.post },
			terms
		);
		return n === 1 ? st : s.act.bunch ? `${st} x ${n}` : `${n} ${st}`;
	});
	const at =
		'act' in first && first.act.same
			? `same ${space ? 'sp' : 'st'}`
			: !into
				? 'next st'
				: 'stitch' in into || 'bunch' in into
					? `next ${place(into, terms)}`
					: place(into, terms);
	return `(${all.join(', ')}) in ${at}`;
}

/** Stitches along a new chain, where the first goes in a chain counted from the hook. */
function alongChain(
	steps: readonly Step[],
	skip: number,
	terms: Terms,
	end: string,
	counts?: Stitch
): string {
	const [first, ...rest] = steps;
	if (!first || !('act' in first)) return shortSteps(steps, terms, end);
	const { act } = first;
	const st = `${act.make > 1 ? `${act.make} ` : ''}${NAMES[terms][act.stitch as Stitch]}`;
	const more =
		first.times === 'each'
			? ' and in each ch across'
			: first.times > 1
				? ` and next ${first.times - 1} ch`
				: '';
	return [
		`${st} in ${nth(skip + 1)} ch from hook${counts ? ` (first ${skip} ch count as ${NAMES[terms][counts]})` : ''}${more}`,
		...(rest.length ? [shortSteps(rest, terms, end)] : [])
	].join(', ');
}

const counted = (c: Counted, terms: Terms) =>
	`${c.count} ${'space' in c ? `ch-${c.space} sp` : 'any' in c ? 'sts' : 'bunch' in c ? nameOf({ stitch: 'dc', bunch: { kind: c.bunch, of: 0 } })[1] : short(c, terms) + (c.together ? '2tog' : '')}`;

/** One line in abbreviations. `rows` are the rows it makes. */
export function shortLine(line: Line, rows: readonly MadeRow[], terms: Terms = 'US'): string {
	if (line.kind === 'note' || line.unread !== undefined || line.again) return line.source;
	const made = rows.at(-1)?.made;
	// Chains with stitches worked around them are spaces, so they aren't counted.
	const spaces = rows.at(-1)?.start === 'ring' && made?.some((m) => m.chain && m.chain.of > 1);
	const count =
		spaces || made?.some((m) => m.space || m.gap)
			? made?.filter((m) => m.kind !== 'chain' && m.stitch !== 'slst').length
			: made?.length;
	if (line.kind === 'chain')
		return `${line.from ? 'Row 1: ch' : 'Ch'} ${count ?? 0}${line.join ? ', join with sl st to first ch' : ''}`;
	if (!line.from) return `Make a MR with ${shortSteps(line.steps, terms, '')}`;
	const word = line.kind === 'round' && !line.word ? 'Rnd' : 'Row';
	const end = line.kind === 'round' ? 'around' : 'across';
	const several = line.to > line.from;
	const head = `${word}${several ? 's' : ''} ${line.from}${several ? `-${line.to}` : ''}: `;
	const total = line.tally
		? ` (${line.tally.map((c) => counted(c, terms)).join(', ')})`
		: count === undefined || line.strands
			? ''
			: ` (${count})`;
	if (line.copies) {
		const [a, b] = [line.copies[0], line.copies.at(-1)!];
		return `${head}rep ${word}${a === b ? ` ${a}` : `s ${a}-${b}`}${total}`;
	}
	const out: string[] = [];
	if (line.yarn) out.push(`with ${line.yarn.code}`);
	if (line.ring?.joined) out.push(`ch ${line.ring.chain}, join with sl st to form a ring`);
	if (line.chain) out.push(`ch ${line.chain}`);
	if (line.turningChain) out.push(`ch ${line.turningChain}`);
	if (line.ring?.joined === false)
		out.push(`ch ${line.ring.chain}, ${shortSteps(line.steps, terms, end)} in 2nd ch from hook`);
	else if (line.start === 'ring')
		out.push(`${shortSteps(line.steps, terms, end)} in ${line.ring ? 'ring' : 'MR'}`);
	else if (line.start === 'chain' && line.skipFirst)
		out.push(alongChain(line.steps, line.skipFirst, terms, end, line.skipCounts));
	else out.push(shortSteps(line.steps, terms, end));
	if (line.back) out.push(`working on other side of ch, ${shortSteps(line.back, terms, end)}`);
	for (const s of line.strands ?? [])
		out.push(`ch ${s.chain}, ${alongChain(s.steps, s.skipFirst, terms, end)}`);
	if (line.joinsLast) out.push('replacing last st of last rep with a sl st in top of first st');
	else if (line.join) out.push('join');
	if (line.chainAfter) out.push(`ch ${line.chainAfter}`);
	if (line.turn) out.push('turn');
	if (line.yarnAfter) out.push(`change to ${line.yarnAfter.code}`);
	return `${head}${out.filter(Boolean).join(', ')}${total}`;
}

/** One stitch, as a pattern would write it. */
export function shortStitch(m: Made, row: MadeRow, terms: Terms = 'US'): string {
	if (m.passed) return `Skipped chs count as ${NAMES[terms][m.stitch]}`;
	if (m.loop) return `${shortStitch({ ...m, loop: undefined }, row, terms)}, ${LOOP[m.loop]}`;
	const st = short(m, terms);
	if (row.kind === 'chain' || m.kind === 'chain') return 'ch 1';
	if (m.travel) return `${st} in next ${m.space ? `ch-${m.space} sp` : 'st'}`;
	if (m.chains)
		return m.kind === 'decrease'
			? `ch ${m.chains}, ${st} in next st (counts as ${st}${m.into.length}tog)`
			: `ch ${m.chains} (counts as ${st})`;
	if (m.space && row.start !== 'ring')
		return `${st} in ${m.same || (m.share?.at ?? 1) > 1 ? 'same' : 'next'} ch-${m.space} sp`;
	if (m.gap)
		return `${st} in ${m.same || (m.share?.at ?? 1) > 1 ? 'same sp' : 'sp between groups'}`;
	if (row.start === 'ring') return `${st} in ${row.ring?.joined === false ? 'same ch' : 'ring'}`;
	if (m.kind === 'decrease') return `${st}${m.into.length}tog`;
	const where = m.post ? 'around' : 'in';
	return `${st} ${where} ${m.kind === 'increase' && m.share?.at !== 1 ? 'same' : 'next'} st`;
}

/** What to do before the first stitch of a row, short. */
export function shortBefore(part: Part, rows: readonly MadeRow[], r: number): string {
	const row = rows[r];
	const line = part.lines[row.line];
	const last = rows[r - 1];
	const out: string[] = [];
	if (last && part.lines[last.line].join && last.kind !== 'chain' && last.number !== row.number)
		out.push('Join.');
	if (last && last.line !== row.line)
		for (const l of part.lines.slice(last.line, row.line))
			out.push(...(l.kind === 'note' ? [l.source] : l.notes));
	if (row.copyOf !== undefined)
		out.push(...notesBefore(part, rows, r).map((l) => part.lines[l].source));
	if (line.yarn && last?.line !== row.line) out.push(`With ${line.yarn.code}.`);
	if (row.ring) out.push(`Ch ${row.ring.chain}${row.ring.joined ? ', join to form a ring' : ''}.`);
	if (
		row.kind !== 'chain' &&
		line.turningChain &&
		!line.steps.some((s) => 'act' in s && s.act.standsFor)
	)
		out.push(`Ch ${line.turningChain}.`);
	const from = last && last.line !== row.line ? part.lines[last.line] : undefined;
	if (from?.chainAfter) out.push(`Ch ${from.chainAfter}, turn.`);
	if (from?.yarnAfter) out.push(`With ${from.yarnAfter.code}.`);
	if (row.start === 'chain' && row.kind !== 'chain') out.push(`Sk ${line.skipFirst || 1} ch.`);
	return upper(out.join(' '));
}
