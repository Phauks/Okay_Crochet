/** Which stitches a pattern is made of, for looking patterns up by them and learning them first. */
import type { Bunch, Line, Post, Step, Stitch } from './pattern.ts';
import { parsePattern, type Terms } from './parse.ts';

/** A cluster in one place is made as a bobble is. */
export const BUNCH_LESSON: Record<Bunch['kind'], string> = {
	bobble: 'bobble',
	cluster: 'bobble',
	puff: 'puff-stitch',
	popcorn: 'popcorn'
};

export const POST_LESSON: Record<Post, string> = { front: 'front-post', back: 'back-post' };

/** The lessons that teach what a pattern needs, by id, easiest first. */
export const lessonsFor = (text: string, terms: Terms): string[] =>
	lessonsIn(parsePattern(text, terms).parts.flatMap((p) => p.lines));

/** The same for some of a pattern's lines, such as the one being made. */
export function lessonsIn(lines: readonly Line[]): string[] {
	const found = new Set<string>();
	const LESSON: Record<Stitch, string> = {
		ch: 'chain',
		slst: 'slip-stitch',
		sc: 'single-crochet',
		hdc: 'half-double-crochet',
		dc: 'double-crochet',
		tr: 'treble-crochet'
	};
	const look = (steps: readonly Step[]) => {
		for (const s of steps) {
			if ('group' in s) look(s.group);
			else if (s.act.stitch !== 'skip') {
				found.add(s.act.bunch ? BUNCH_LESSON[s.act.bunch.kind] : LESSON[s.act.stitch]);
				for (const { post } of s.act.by ?? [s.act]) if (post) found.add(POST_LESSON[post]);
				if (s.act.make > 1) found.add('increase');
				if (s.act.over > 1) found.add('decrease');
			}
		}
	};
	for (const line of lines) {
		look(line.steps);
		if (line.kind === 'round' && hasCorners(line.steps)) found.add('granny-square');
		if (line.start === 'ring' && !line.ring) found.add('magic-ring');
		if (line.chain) found.add('chain');
	}
	return ORDER.filter((id) => found.has(id));
}
/** Stitches, chains and more stitches, all in one space. */
const hasCorners = (steps: readonly Step[]): boolean =>
	steps.some((s, i) => {
		if ('group' in s) return hasCorners(s.group);
		const [chain, more] = [steps[i + 1], steps[i + 2]];
		return (
			!!s.act.into &&
			'space' in s.act.into &&
			s.act.make > 1 &&
			!!chain &&
			'act' in chain &&
			chain.act.stitch === 'ch' &&
			!!more &&
			'act' in more &&
			!!more.act.same
		);
	});

const ORDER = [
	'chain',
	'magic-ring',
	'slip-stitch',
	'single-crochet',
	'half-double-crochet',
	'double-crochet',
	'treble-crochet',
	'increase',
	'decrease',
	'bobble',
	'puff-stitch',
	'popcorn',
	'front-post',
	'back-post',
	'granny-square'
];
