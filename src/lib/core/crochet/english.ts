/** Says a line of a pattern the way a patient friend would. Worked out from the data. */
import type { Action, Line, Made, MadeRow, Part, Pattern, Step, Stitch } from './pattern.ts';
import type { Worked } from './work.ts';

export const STITCH_NAMES: Record<Stitch, [one: string, many: string]> = {
	ch: ['chain', 'chains'],
	slst: ['slip stitch', 'slip stitches'],
	sc: ['single crochet', 'single crochets'],
	hdc: ['half double crochet', 'half double crochets'],
	dc: ['double crochet', 'double crochets'],
	tr: ['treble crochet', 'treble crochets']
};

export const HOW_TO: Record<Stitch, string[]> = {
	ch: ['Wrap the yarn over the hook.', 'Pull it through the loop on the hook.'],
	slst: [
		'Push the hook into the stitch.',
		'Wrap the yarn over the hook.',
		'Pull it through the stitch and the loop on the hook.'
	],
	sc: [
		'Push the hook into the stitch.',
		'Wrap the yarn and pull up a loop. You have 2 loops.',
		'Wrap the yarn and pull it through both.'
	],
	hdc: [
		'Wrap the yarn, then push the hook into the stitch.',
		'Wrap the yarn and pull up a loop. You have 3 loops.',
		'Wrap the yarn and pull it through all 3.'
	],
	dc: [
		'Wrap the yarn, then push the hook into the stitch.',
		'Wrap the yarn and pull up a loop. You have 3 loops.',
		'Wrap the yarn and pull it through 2 loops.',
		'Wrap the yarn and pull it through the last 2.'
	],
	tr: [
		'Wrap the yarn twice, then push the hook into the stitch.',
		'Wrap the yarn and pull up a loop. You have 4 loops.',
		'Wrap the yarn and pull it through 2 loops. Do that 3 times in all.'
	]
};

export const TOGETHER: string[] = [
	'Push the hook into the next stitch and pull up a loop.',
	'Push the hook into the stitch after it and pull up a loop. You have 3 loops.',
	'Wrap the yarn and pull it through all 3. Two stitches are now one.'
];

const some = (n: number, s: Stitch) => `${n} ${STITCH_NAMES[s][n === 1 ? 0 : 1]}`;
const list = (parts: string[]) =>
	parts.length < 2 ? parts.join('') : `${parts.slice(0, -1).join(', ')}, then ${parts.at(-1)}`;
const upper = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

function sayAct(act: Action, times: number | 'each'): string {
	if (act.stitch === 'skip')
		return times === 1 ? 'skip the next stitch' : `skip the next ${times} stitches`;
	if (act.standsFor)
		return `make a starting chain, which counts as the first ${STITCH_NAMES[act.standsFor][0]}`;
	if (act.stitch === 'ch') return `make ${some(times as number, 'ch')}`;
	const name = STITCH_NAMES[act.stitch];
	if (act.same) return `${some(times as number, act.stitch)} in that same stitch`;
	if (act.over > 1)
		return times === 1
			? `join the next ${act.over} stitches into 1 with ${name[0]}`
			: `join ${act.over} stitches into 1 with ${name[0]}, ${times} times`;
	if (act.make > 1) {
		const what = `${some(act.make, act.stitch)} in`;
		return times === 'each'
			? `${what} every stitch`
			: times === 1
				? `${what} the next stitch`
				: `${what} each of the next ${times} stitches`;
	}
	return times === 'each'
		? `1 ${name[0]} in every stitch`
		: times === 1
			? `1 ${name[0]} in the next stitch`
			: `1 ${name[0]} in each of the next ${times} stitches`;
}

function saySteps(steps: readonly Step[], ring: boolean): string {
	return list(
		steps.map((s) => {
			if ('act' in s) {
				if (ring && !s.act.standsFor)
					return `${some(s.times === 'each' ? 1 : s.times, s.act.stitch as Stitch)} into it`;
				return sayAct(s.act, s.times);
			}
			const body = saySteps(s.group, ring);
			if (s.times === 'to-end')
				return `repeat this until ${s.leave ? `there are ${s.leave} left` : 'the end'}: ${body}`;
			return `do this ${s.times} times: ${body}`;
		})
	);
}

/** One line as whole sentences. `rows` are the rows it makes. */
export function sayLine(line: Line, rows: readonly MadeRow[]): string {
	if (line.kind === 'note') return line.source;
	const word = line.kind === 'round' ? 'round' : 'row';
	const count = rows.at(-1)?.made.length;
	const out: string[] = [];
	if (line.kind === 'chain')
		return `Make ${some(count ?? 0, 'ch')}. This is the edge everything grows from.`;
	if (line.copies)
		out.push(
			`Work ${word} ${line.copies.join(` and ${word} `)} again, in turn, until you've finished ${word} ${line.to}.`
		);
	else {
		if (line.yarn) out.push(`Use ${sayYarn(line.yarn)}.`);
		if (line.start === 'ring')
			out.push(
				!line.ring
					? `Make a magic ring and work ${saySteps(line.steps, true)}.`
					: line.ring.joined
						? `Make ${some(line.ring.chain, 'ch')} and slip stitch into the first one to form a ring.${line.turningChain ? ` Make ${some(line.turningChain, 'ch')} to get up to height.` : ''} Work ${saySteps(line.steps, true)}.`
						: `Make ${some(line.ring.chain, 'ch')}. Work ${saySteps(line.steps, true).replace('into it', 'into the one 2nd from the hook')}.`
			);
		else {
			if (line.chain) out.push(`Make ${some(line.chain, 'ch')}.`);
			if (line.turningChain)
				out.push(
					`Make ${some(line.turningChain, 'ch')} to get up to height. ${line.turningChain === 1 ? "It doesn't" : "They don't"} count as a stitch.`
				);
			if (line.start === 'chain' && line.skipFirst)
				out.push(
					`Skip the ${line.skipFirst === 1 ? 'chain' : `${line.skipFirst} chains`} nearest the hook.`
				);
			out.push(`${upper(saySteps(line.steps, false))}.`);
			if (line.back)
				out.push(
					`Now carry on round the end and back along the other side of the chain: ${saySteps(line.back, false)}.`
				);
			for (const s of line.strands ?? [])
				out.push(
					`Then make ${s.chain} more chains, skip the ${s.skipFirst === 1 ? 'one' : s.skipFirst} nearest the hook, and work ${saySteps(s.steps, false)}.`
				);
		}
		if (line.join) out.push('Close the round with a slip stitch into the first stitch.');
		if (line.to > line.from)
			out.push(`Do the same for ${line.to - line.from + 1} ${word}s in all.`);
	}
	if (count !== undefined && !line.strands) {
		const change = count - (rows[0]?.below ?? 0);
		const same = line.start === 'previous' && change === 0;
		out.push(
			same
				? `You still have ${count} stitches.`
				: line.start === 'previous'
					? `You'll have ${count} stitches, ${Math.abs(change)} ${change > 0 ? 'more' : 'fewer'} than before.`
					: `You'll have ${count} stitches.`
		);
	}
	if (line.faint)
		out.push('The printed count is too faint to read, but the next round agrees with this one.');
	if (line.turn) out.push('Turn your work around.');
	return out.join(' ');
}

export const sayYarn = (y: NonNullable<Line['yarn']>) =>
	y.colour ? `the ${y.colour} yarn (${y.code})` : `yarn ${y.code}`;

/** What to do before the first stitch of a row: close the last one, stuff the piece, get up to height. */
export function sayBefore(part: Part, rows: readonly MadeRow[], r: number): string {
	const row = rows[r];
	const line = part.lines[row.line];
	const last = rows[r - 1];
	const out: string[] = [];
	if (last && part.lines[last.line].join && last.kind !== 'chain' && last.number !== row.number)
		out.push('Slip stitch into the first stitch to close the round.');
	if (last && last.line !== row.line)
		for (const l of part.lines.slice(last.line, row.line))
			out.push(...(l.kind === 'note' ? [l.source] : l.notes));
	if (line.yarn && last?.line !== row.line) out.push(`Use ${sayYarn(line.yarn)}.`);
	if (row.ring)
		out.push(
			row.ring.joined
				? `Make ${some(row.ring.chain, 'ch')} and slip stitch into the first one to form a ring.`
				: `Make ${some(row.ring.chain, 'ch')}, then work into the one 2nd from the hook.`
		);
	if (
		row.kind !== 'chain' &&
		line.turningChain &&
		!line.steps.some((s) => 'act' in s && s.act.standsFor)
	)
		out.push(`Make ${some(line.turningChain, 'ch')} to get up to height.`);
	if (row.start === 'chain' && row.kind !== 'chain') out.push('Skip the chain nearest the hook.');
	return out.join(' ');
}

/** What the pattern says to do once a part's last stitch is made. */
export function sayAfter(part: Part, rows: readonly MadeRow[]): string {
	const last = rows.at(-1);
	if (!last) return '';
	const line = part.lines[last.line];
	const notes = part.lines
		.slice(last.line + 1)
		.flatMap((l) => (l.kind === 'note' ? [l.source] : []));
	return [
		...(line.join ? ['Slip stitch into the first stitch to close the round.'] : []),
		...line.notes,
		...(notes.length || line.notes.length ? notes : ['Fasten off and weave in the end.'])
	].join(' ');
}

/** A part's name, with which one it is when there are several the same. */
export const sayPart = ({ name, copy }: Pick<Part, 'name' | 'copy'>) => {
	const plain = name === name.toUpperCase() ? upper(name.toLowerCase()) : name;
	return copy ? `${plain} ${copy.at} of ${copy.of}` : plain;
};

/** What to do for one stitch, short enough to read with a hook in hand. */
export function sayStitch(m: Made, row: MadeRow): string {
	const name = STITCH_NAMES[m.stitch][0];
	if (row.kind === 'chain' || m.kind === 'chain') return 'Chain 1';
	if (row.start === 'ring')
		return `${upper(name)} into the ${row.ring?.joined === false ? 'same chain' : 'ring'}`;
	if (m.kind === 'decrease') return `Join the next ${m.into.length} stitches into 1`;
	if (m.kind === 'increase')
		return m.share && m.share.at === 1
			? `${upper(name)} in the next stitch`
			: `${upper(name)} again, in the same stitch`;
	return `${upper(name)} in the next stitch`;
}

/** The whole pattern in plain English, as text to keep or print. */
export function sayPattern(
	name: string,
	pattern: Pattern,
	worked: readonly Worked[],
	say?: typeof sayLine
): string {
	const out = [name, ...pattern.notes.flatMap((n) => ['', n])];
	pattern.parts.forEach((part, p) => {
		if (part.copy && part.copy.at > 1) return;
		out.push('', sayPart({ name: part.name }) + (part.copy ? ` (make ${part.copy.of})` : ''), '');
		part.lines.forEach((line, i) => {
			const rows = worked[p].rows.filter((r) => r.line === i);
			const wrong = worked[p].problems.find((x) => x.line === i);
			const word = line.kind === 'round' ? 'Round' : 'Row';
			const label =
				line.kind === 'round' || line.kind === 'row'
					? line.to > line.from
						? `${word}s ${line.from} to ${line.to}: `
						: `${word} ${line.from}: `
					: '';
			out.push(
				wrong
					? `${line.source} (Check this line: ${wrong.text})`
					: `${say ? say(line, rows) : label + sayLine(line, rows)}${line.kind !== 'note' && line.notes.length ? ` ${line.notes.join(' ')}` : ''}`
			);
		});
	});
	if (pattern.finishing.length)
		out.push('', 'Putting it together', '', ...pattern.finishing.map((f, i) => `${i + 1}. ${f}`));
	return out.join('\n') + '\n';
}
