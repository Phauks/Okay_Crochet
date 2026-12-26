/**
 * Writes a line of a pattern in standard abbreviations, from the data, so a pattern printed in
 * whole words can be read short too. What this writes, `parse.ts` reads back as the same thing.
 */
import type { Terms } from './parse.ts';
import { notesBefore } from './steps.ts';
import type { Action, Counted, Into, Line, Made, MadeRow, Part, Step, Stitch } from './pattern.ts';

const NAMES: Record<Terms, Record<Stitch, string>> = {
	US: { ch: 'ch', slst: 'sl st', sc: 'sc', hdc: 'hdc', dc: 'dc', tr: 'tr' },
	UK: { ch: 'ch', slst: 'ss', sc: 'dc', hdc: 'htr', dc: 'tr', tr: 'dtr' }
};
/** How many chains stand as tall as each stitch. */
const HEIGHT: Record<Stitch, number> = { ch: 1, slst: 1, sc: 1, hdc: 2, dc: 3, tr: 4 };

const upper = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const times = (what: string, n: number) => (n === 1 ? what : `${what} x ${n}`);
const nth = (n: number) => `${n}${n === 2 ? 'nd' : n === 3 ? 'rd' : 'th'}`;

const place = (into: Into, terms: Terms): string =>
	'stitch' in into
		? NAMES[terms][into.stitch] + (into.together ? '2tog' : '')
		: `${into.chain ? `${into.chain}${['st', 'nd', 'rd'][into.chain - 1] ?? 'th'} ch of ` : ''}next ${into.space === 'any' ? '' : `ch-${into.space} `}sp`;

function shortAct(act: Action, n: number | 'each', terms: Terms, end: string): string {
	if (act.run) return `sk ${act.run.map((s) => `${NAMES[terms][s]}s`).join(' and ')}`;
	if (act.stitch === 'skip')
		return !act.into
			? `sk ${n}`
			: 'space' in act.into
				? `sk ${place(act.into, terms)}`
				: `sk ${n === 1 ? 'next' : n} ${place(act.into, terms)}`;
	const names = NAMES[terms];
	const st = names[act.stitch];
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
		if ('space' in act.into) return times(made + place(act.into, terms), n === 'each' ? 1 : n);
		return `${made}next ${n === 1 ? '' : `${n} `}${place(act.into, terms)}`;
	}
	if (n === 'each' && act.over === 2 && act.stitch === 'sc') return `dec ${end}`;
	const many = n === 'each' ? 1 : n;
	if (act.over > 1)
		return times(act.stitch === 'sc' && act.over === 2 ? 'dec' : `${st}${act.over}tog`, many);
	if (act.make > 1) {
		const inc = act.stitch === 'sc' && act.make === 2;
		if (n === 'each') return `${inc ? 'inc' : `${act.make} ${st}`} in each st ${end}`;
		return inc ? times('inc', n) : `${act.make} ${st} in next ${n === 1 ? 'st' : `${n} sts`}`;
	}
	return n === 'each' ? `${st} in each st ${end}` : n === 1 ? st : `${n} ${st}`;
}

function shortSteps(steps: readonly Step[], terms: Terms, end: string, inside = false): string {
	/** Only one repeat in a line can use the star. */
	const star = steps.findIndex((s) => 'group' in s && s.times === 'to-end');
	return steps
		.map((s, i) => {
			if ('act' in s) return shortAct(s.act, s.times, terms, end);
			const body = shortSteps(s.group, terms, end, true);
			if (s.more && s.times !== 'to-end') return `(${body}) x ${s.times - 1} more`;
			if (s.times !== 'to-end') return `(${body}) x ${s.times}`;
			if (inside || i !== star) return `(${body}) ${end}`;
			const to = s.leave ? `to last ${s.leave === 1 ? 'st' : `${s.leave} sts`}` : end;
			return `*${body}; rep from * ${to}`;
		})
		.join(', ');
}

/** Stitches along a new chain, where the first goes in a chain counted from the hook. */
function alongChain(steps: readonly Step[], skip: number, terms: Terms, end: string): string {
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
		`${st} in ${nth(skip + 1)} ch from hook${more}`,
		...(rest.length ? [shortSteps(rest, terms, end)] : [])
	].join(', ');
}

const counted = (c: Counted, terms: Terms) =>
	`${c.count} ${'space' in c ? `ch-${c.space} sp` : NAMES[terms][c.stitch] + (c.together ? '2tog' : '')}`;

/** One line in abbreviations. `rows` are the rows it makes. */
export function shortLine(line: Line, rows: readonly MadeRow[], terms: Terms = 'US'): string {
	if (line.kind === 'note' || line.unread !== undefined || line.again) return line.source;
	const count = rows.at(-1)?.made.length;
	if (line.kind === 'chain')
		return `Ch ${count ?? 0}${line.join ? ', join with sl st to first ch' : ''}`;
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
		out.push(alongChain(line.steps, line.skipFirst, terms, end));
	else out.push(shortSteps(line.steps, terms, end));
	if (line.back) out.push(`working on other side of ch, ${shortSteps(line.back, terms, end)}`);
	for (const s of line.strands ?? [])
		out.push(`ch ${s.chain}, ${alongChain(s.steps, s.skipFirst, terms, end)}`);
	if (line.joinsLast) out.push('replacing last st of last rep with a sl st in top of first st');
	else if (line.join) out.push('join');
	if (line.turn) out.push('turn');
	return `${head}${out.filter(Boolean).join(', ')}${total}`;
}

/** One stitch, as a pattern would write it. */
export function shortStitch(m: Made, row: MadeRow, terms: Terms = 'US'): string {
	const st = NAMES[terms][m.stitch];
	if (row.kind === 'chain' || m.kind === 'chain') return 'ch 1';
	if (m.travel) return `${st} in next st`;
	if (m.chains)
		return m.kind === 'decrease'
			? `ch ${m.chains}, ${st} in next st (counts as ${st}${m.into.length}tog)`
			: `ch ${m.chains} (counts as ${st})`;
	if (m.space && row.start !== 'ring')
		return `${st} in ${m.same || (m.share?.at ?? 1) > 1 ? 'same' : 'next'} ch-${m.space} sp`;
	if (row.start === 'ring') return `${st} in ${row.ring?.joined === false ? 'same ch' : 'ring'}`;
	if (m.kind === 'decrease') return `${st}${m.into.length}tog`;
	return m.kind === 'increase' && m.share?.at !== 1 ? `${st} in same st` : `${st} in next st`;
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
	if (row.start === 'chain' && row.kind !== 'chain') out.push(`Sk ${line.skipFirst || 1} ch.`);
	return upper(out.join(' '));
}
