/** Which stitches a pattern is made of, for looking patterns up by them and learning them first. */
import type { Step, Stitch } from './pattern.ts';
import { parsePattern, type Terms } from './parse.ts';

/** The lessons that teach what a pattern needs, by id, easiest first. */
export function lessonsFor(text: string, terms: Terms): string[] {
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
	for (const part of parsePattern(text, terms).parts)
		for (const line of part.lines) {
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
