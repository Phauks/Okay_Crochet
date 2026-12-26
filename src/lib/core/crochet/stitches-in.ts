/** Which stitches a pattern is made of, for looking patterns up by them and learning them first. */
import type { Line, Step, Stitch } from './pattern.ts';
import { parsePattern, type Terms } from './parse.ts';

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
				found.add(LESSON[s.act.stitch]);
				if (s.act.make > 1) found.add('increase');
				if (s.act.over > 1) found.add('decrease');
			}
		}
	};
	for (const line of lines) {
		look(line.steps);
		if (line.start === 'ring' && !line.ring) found.add('magic-ring');
		if (line.chain) found.add('chain');
	}
	return ORDER.filter((id) => found.has(id));
}
const ORDER = [
	'chain',
	'magic-ring',
	'slip-stitch',
	'single-crochet',
	'half-double-crochet',
	'double-crochet',
	'treble-crochet',
	'increase',
	'decrease'
];
