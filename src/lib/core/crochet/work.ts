/**
 * Works a part stitch by stitch, as a person would, and checks the sums as it goes. The count a
 * designer prints at the end of each row is a checksum: a misread number almost always breaks it.
 */
import type { Action, Line, Made, MadeRow, Part, Step } from './pattern.ts';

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

type Workable = Pick<Line, 'kind' | 'start' | 'steps' | 'skipFirst' | 'back'>;

function workRow(line: Workable, below: number): { made: Made[]; used: number } {
	const made: Made[] = [];
	/** Going back along the other side of the chain, where the last chain is already filled. */
	let other = false;
	let used = line.start === 'chain' && line.kind !== 'chain' ? line.skipFirst : 0;
	const ring = line.start === 'ring';

	const run = (act: Action, repeat?: Made['repeat']) => {
		if (act.stitch === 'skip') {
			used += act.over;
			return;
		}
		const into =
			ring || (act.stitch === 'ch' && !act.standsFor)
				? []
				: act.same
					? [Math.max(0, used - 1)]
					: Array.from({ length: act.over }, (_, i) => (other ? below - 2 - used - i : used + i));
		used += act.over;
		for (let i = 0; i < act.make; i++) {
			made.push({
				stitch: act.standsFor ?? act.stitch,
				into,
				kind:
					act.stitch === 'ch' && !act.standsFor
						? 'chain'
						: act.make > 1 || act.same
							? 'increase'
							: act.over > 1
								? 'decrease'
								: 'plain',
				repeat,
				share: act.make > 1 ? { at: i + 1, of: act.make } : undefined
			});
		}
	};

	const walk = (steps: readonly Step[], after: number, repeat?: Made['repeat']) => {
		steps.forEach((s, i) => {
			const later = after + uses(steps.slice(i + 1));
			if ('act' in s) {
				const n =
					s.times === 'each'
						? Math.max(0, Math.floor((below - used - later) / Math.max(1, s.act.over)))
						: s.times;
				for (let k = 0; k < Math.min(n, MOST_REPEATS); k++) run(s.act, repeat);
			} else {
				const each = Math.max(1, uses(s.group));
				const n =
					s.times === 'to-end'
						? Math.max(0, Math.floor((below - used - Math.max(later, s.leave ?? 0)) / each))
						: s.times;
				for (let k = 0; k < Math.min(n, MOST_REPEATS); k++) walk(s.group, 0, { at: k + 1, of: n });
			}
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
	return { made, used };
}

export function workPart(part: Part): Worked {
	const rows: MadeRow[] = [];
	const problems: Problem[] = [];
	const lineOf = new Map<number, number>();
	part.lines.forEach((l, i) => {
		if (l.kind === 'round' || l.kind === 'row')
			for (let n = l.from; n <= l.to; n++) if (!l.copies) lineOf.set(n, i);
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
			const word = line.kind === 'round' ? 'Round' : 'Row';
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
			if (line.copies) {
				const from = lineOf.get(line.copies[(n - line.from) % line.copies.length]);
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
			const { made, used } = workRow(use, below);
			const turned = use.kind === 'row' && last !== undefined;
			rows.push({
				number: n,
				line: index,
				kind: use.kind as MadeRow['kind'],
				start: use.start,
				ring: use.ring,
				turned,
				made,
				below,
				used
			});
			for (const strand of use.strands ?? []) {
				chained(strand.chain);
				const more = workRow({ ...strand, kind: 'row', start: 'chain' }, strand.chain);
				rows.push({
					number: n,
					line: index,
					kind: 'row',
					start: 'chain',
					turned: true,
					...more,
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
			const word = line.kind === 'round' ? 'round' : 'row';
			const before = problems.length;
			if (use.start !== 'ring' && use.kind !== 'chain') {
				if (used > below)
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
			if (line.stated !== undefined && line.stated !== made.length)
				problems.push({
					line: index,
					row: n,
					what: 'count',
					text: `The pattern says ${line.stated} stitches, but this works out to ${made.length}.`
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
