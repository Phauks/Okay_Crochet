/** Says what to do at each stitch, the way a patient friend would. Whole lines are said in `exact.ts`. */
import { nameOf } from './bunch.ts';
import { sayLine, sayNote } from './exact.ts';
import type { Terms } from './parse.ts';
import type { Bunch, Line, Made, MadeRow, Part, Pattern, Post, Stitch } from './pattern.ts';
import { notesBefore } from './steps.ts';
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

/** Joining stitches taller than a single crochet, where each is left with its last loop on the hook. */
const TALL_TOGETHER: string[] = [
	'Make the next stitch, but stop before its last pull through.',
	'Do the same in the stitch after it. You have 3 loops.',
	'Wrap the yarn and pull it through all 3. Two stitches are now one.'
];

/** A bobble and the like, with its numbers. A puff is made of long loops, and so is any made of half doubles. */
export function howToBunch({ kind, of }: Bunch, stitch: Stitch): string[] {
	const more = of - 1 === 1 ? 'once more' : `${of - 1} more times`;
	const wrap = stitch === 'tr' ? 'Wrap the yarn twice' : 'Wrap the yarn';
	if (kind === 'popcorn')
		return [
			`Make ${some(of, stitch)} in the same place.`,
			'Take the hook out of the loop, and push it into the top of the first one.',
			'Put the loop back on the hook.',
			`Pull it through. The ${of} fold up into 1 stitch.`
		];
	if (stitch === 'hdc')
		return [
			`${wrap}, then push the hook into the stitch and pull up a long loop. You have 3 loops.`,
			`Do that ${more} in the same place. You have ${of * 2 + 1} loops.`,
			`Wrap the yarn and pull it through all ${of * 2 + 1}. It counts as 1 stitch.`
		];
	return [
		`${wrap}, then push the hook into the stitch and pull up a loop.`,
		`Wrap the yarn and pull it through 2 loops${stitch === 'tr' ? ', twice' : ''}. You have 2 loops.`,
		`Do both of those ${more} in the same place. You have ${of + 1} loops.`,
		`Wrap the yarn and pull it through all ${of + 1}. It counts as 1 stitch.`
	];
}

/** How to make one stitch, a step at a time. */
export function howTo(m: Made): string[] {
	const how = waysTo(m);
	if (m.post && !m.chains) return aroundPost(m.post, m, how);
	if (!m.loop) return how;
	return [
		`Look at the V on top of the stitch. The ${m.loop} loop is the half ${m.loop === 'back' ? 'farther from' : 'nearer to'} you, and the hook goes under only that one.`,
		...how.map((h) => h.replace('into the stitch', `under the ${m.loop} loop`))
	];
}
/** Where the hook goes for a post stitch. */
const POST_WAY: Record<Post, string> = {
	front:
		'Go in from the front beside the post, behind it, and out to the front on its other side. The post sits in front of the hook.',
	back: 'Go in from the back beside the post, in front of it, and out to the back on its other side. The post sits behind the hook.'
};
const aroundPost = (post: Post, m: Pick<Made, 'kind'>, how: string[]): string[] => [
	'Find the post, which is the upright part of the stitch below. Leave the V on top alone.',
	...(m.kind === 'decrease' ? [POST_WAY[post], ...how] : wrapFirst(post, how))
];
/** Taller stitches need the yarn wrapped before the hook goes in. */
function wrapFirst(post: Post, [first, ...rest]: string[]): string[] {
	const wrap = /^(Wrap the yarn(?: twice)?), then/.exec(first);
	return [`${wrap ? `${wrap[1]}. ` : ''}${POST_WAY[post]}`, ...firstLoop(first), ...rest];
}
/** Single crochet says how to go in as a step of its own, so nothing is left over. */
const firstLoop = (first: string) => (/into the stitch\.$/.test(first) ? [] : [first]);
/** How to make a double crochet around a post, for the lessons. */
export const howToPost = (post: Post, stitch: Stitch = 'dc') =>
	aroundPost(post, { kind: 'plain' }, HOW_TO[stitch]);
const waysTo = (m: Made): string[] =>
	m.passed
		? ["There's nothing to do. The chains you passed over stand up like a stitch."]
		: m.chains
			? HOW_TO.ch
			: m.bunch
				? howToBunch(m.bunch, m.stitch)
				: m.kind !== 'decrease'
					? HOW_TO[m.stitch]
					: m.stitch === 'sc'
						? TOGETHER
						: TALL_TOGETHER;

const some = (n: number, s: Stitch) => `${n} ${STITCH_NAMES[s][n === 1 ? 0 : 1]}`;
const upper = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export const sayYarn = (y: NonNullable<Line['yarn']>) =>
	y.colour ? `the ${y.colour} yarn${y.code === y.colour ? '' : ` (${y.code})`}` : `yarn ${y.code}`;

/** What to do before the first stitch of a row: close the last one, stuff the piece, get up to height. */
export function sayBefore(part: Part, rows: readonly MadeRow[], r: number): string {
	const row = rows[r];
	const line = part.lines[row.line];
	const last = rows[r - 1];
	const out: string[] = [];
	if (last && part.lines[last.line].join && last.kind !== 'chain' && last.number !== row.number)
		out.push('Slip stitch into the first stitch to close the round.');
	if (last?.kind === 'chain' && row.start === 'ring' && part.lines[last.line].join)
		out.push('Slip stitch into the first chain to close the ring.');
	if (last && last.line !== row.line)
		for (const l of part.lines.slice(last.line, row.line))
			out.push(...(l.kind === 'note' ? [l.source] : l.notes));
	if (row.copyOf !== undefined)
		out.push(...notesBefore(part, rows, r).map((l) => part.lines[l].source));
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
	const up = last && last.line !== row.line && part.lines[last.line].chainAfter;
	if (up) out.push(`Make ${some(up, 'ch')} to get up to height, and turn.`);
	if (last?.line !== row.line && last && part.lines[last.line].yarnAfter)
		out.push(`Use ${sayYarn(part.lines[last.line].yarnAfter!)}.`);
	if (row.start === 'chain' && row.kind !== 'chain')
		out.push(
			line.skipFirst > 1
				? `Skip the ${line.skipFirst} chains nearest the hook.`
				: 'Skip the chain nearest the hook.'
		);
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
	const said = sayWhere(m, row);
	return m.loop ? `${said}, under the ${m.loop} loop only` : said;
}
function sayWhere(m: Made, row: MadeRow): string {
	const name = nameOf(m)[0];
	const again = m.same || (m.share?.at ?? 1) > 1;
	if (m.kind === 'chain' && m.chain && m.chain.of > 1)
		return `Chain ${m.chain.at} of ${m.chain.of}`;
	if (row.kind === 'chain' || m.kind === 'chain') return 'Chain 1';
	if (m.fresh)
		return `Join the new yarn with a slip stitch ${m.space ? 'around the next' : 'in the'} ${m.space ? `chain-${m.space} space` : 'next stitch'}`;
	if (m.travel)
		return m.space
			? `Slip stitch around the next chain-${m.space} space, to move along`
			: 'Slip stitch into the next one, to move along';
	if (m.passed) return `The ${m.chains} chains you passed over count as a ${name}`;
	if (m.chains)
		return m.kind === 'decrease'
			? `Chain ${m.chains}, then ${name} in the next stitch. Together they count as 1`
			: `Chain ${m.chains}, which counts as a ${name}`;
	if (row.start === 'ring')
		return `${upper(name)} into the ${row.ring?.joined === false ? 'same chain' : 'ring'}`;
	if (m.space)
		return again
			? `${upper(name)} again, around the same chains`
			: `${upper(name)} around the next chain-${m.space} space`;
	if (m.gap)
		return again
			? `${upper(name)} again, in the same gap`
			: `${upper(name)} in the gap between the next two groups`;
	if (m.post) {
		if (m.kind === 'decrease')
			return `${upper(name)} around the next ${m.into.length} stitches, joined into 1`;
		return again || (m.kind === 'increase' && m.share?.at !== 1)
			? `${upper(name)} again, around the same post`
			: `${upper(name)} around the post of the next stitch`;
	}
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
