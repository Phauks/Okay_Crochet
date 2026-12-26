/** Says what to do at each stitch, the way a patient friend would. Whole lines are said in `exact.ts`. */
import { sayLine, sayNote } from './exact.ts';
import type { Terms } from './parse.ts';
import type { Line, Made, MadeRow, Part, Pattern, Stitch } from './pattern.ts';
import { STITCH_NAMES } from './stitch-names.ts';
import type { Worked } from './work.ts';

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
const upper = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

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
		...(line.join
			? [
					line.kind === 'round'
						? 'Slip stitch into the first stitch to close the round.'
						: 'Join with a slip stitch.'
				]
			: []),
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
	terms: Terms = 'US',
	say?: (line: Line, rows: readonly MadeRow[]) => string
): string {
	const { sizes, options, about } = pattern;
	const out = [
		name,
		...(sizes ? [`Size: ${sizes.names[sizes.on]}`] : []),
		...options.map((o) => `Option: ${o.names[o.on]}`),
		...(about.length ? ['', ...about.map((a) => (say ? a.text : sayNote(a.text, terms)))] : []),
		...pattern.notes.flatMap((n) => ['', say ? n : sayNote(n, terms)])
	];
	pattern.parts.forEach((part, p) => {
		if (part.copy && part.copy.at > 1) return;
		out.push('', sayPart({ name: part.name }) + (part.copy ? ` (make ${part.copy.of})` : ''), '');
		part.lines.forEach((line, i) => {
			const rows = worked[p].rows.filter((r) => r.line === i);
			const wrong = worked[p].problems.find((x) => x.line === i);
			out.push(
				wrong
					? `${line.source} (Check this line: ${wrong.text})`
					: say
						? [say(line, rows), ...(line.kind === 'note' ? [] : line.notes)].join(' ')
						: sayLine(line, terms)
			);
		});
	});
	if (pattern.finishing.length)
		out.push(
			'',
			'Putting it together',
			'',
			...pattern.finishing.map((f, i) => `${i + 1}. ${say ? f : sayNote(f, terms)}`)
		);
	return out.join('\n') + '\n';
}
