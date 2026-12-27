/** What there is to know about a pattern before starting it: its parts, its yarns and its stitches, counted. */
import { sayPart } from './english.ts';
import { BUNCH_LESSON, POST_LESSON } from './stitches-in.ts';
import type { MadeRow, Pattern } from './pattern.ts';
import type { Worked } from './work.ts';

export interface PartFacts {
	/** Its place in the pattern's parts; the first one, when several the same are made. */
	at: number;
	name: string;
	copies: number;
	/** Of one copy. The starting chain isn't a row. */
	rounds: number;
	rows: number;
	/** Its rounds are called rows in the pattern. */
	word?: 'Row';
	stitches: number;
	yarns: string[];
}
export interface YarnFacts {
	code: string;
	colour?: string;
	/** Over every copy of every part. */
	stitches: number;
	parts: string[];
}
export interface Facts {
	parts: PartFacts[];
	/** How many separate pieces come off the hook. */
	pieces: number;
	stitches: number;
	yarns: YarnFacts[];
	/** How often each lesson's stitch is worked, by the lesson's id. */
	uses: Record<string, number | undefined>;
}

export function factsOf({ parts }: Pattern, worked: readonly Worked[]): Facts {
	const yarns = new Map<string, YarnFacts>();
	const uses: Facts['uses'] = {};
	const use = (id: string, n = 1) => (uses[id] = (uses[id] ?? 0) + n);
	const all: PartFacts[] = [];
	parts.forEach((part, at) => {
		const { rows } = worked[at];
		const name = sayPart({ name: part.name });
		const stitches = rows.reduce((n, r) => n + r.made.length, 0);
		const mine = new Set<string>();
		for (const row of rows) {
			count(row, use);
			// A yarn stays on the hook until the pattern names another.
			const yarn = part.lines.slice(0, row.line + 1).findLast((l) => l.yarn)?.yarn;
			if (!yarn) continue;
			mine.add(yarn.code);
			const had = yarns.get(yarn.code) ?? { ...yarn, stitches: 0, parts: [] };
			had.stitches += row.made.length;
			if (!had.parts.includes(name)) had.parts.push(name);
			yarns.set(yarn.code, had);
		}
		if ((part.copy?.at ?? 1) > 1) return;
		all.push({
			at,
			name,
			copies: part.copy?.of ?? 1,
			rounds: rows.filter((r) => r.kind === 'round' && r.number > 0).length,
			rows: rows.filter((r) => r.kind === 'row').length,
			...(rows.some((r) => r.word) && { word: 'Row' as const }),
			stitches,
			yarns: [...mine]
		});
	});
	return {
		parts: all,
		pieces: worked.filter((w) => w.rows.length).length,
		stitches: all.reduce((n, p) => n + p.stitches * p.copies, 0),
		yarns: [...yarns.values()],
		uses
	};
}

/** The lesson that shows how to make each stitch, by its id. */
export const LESSON_FOR = {
	ch: 'chain',
	slst: 'slip-stitch',
	sc: 'single-crochet',
	hdc: 'half-double-crochet',
	dc: 'double-crochet',
	tr: 'treble-crochet'
} as const;

function count(row: MadeRow, use: (id: string) => void) {
	if (row.start === 'ring' && !row.ring) use('magic-ring');
	for (const m of row.made) {
		// Chains made to get up to height aren't counted as stitches, so a number here would be wrong.
		if (m.bunch) use(BUNCH_LESSON[m.bunch.kind]);
		else if (m.stitch !== 'ch' && !m.chains) use(LESSON_FOR[m.stitch]);
		if (m.post) use(POST_LESSON[m.post]);
		if (m.kind === 'increase' && m.share?.at === 1) use('increase');
		if (m.kind === 'decrease') use('decrease');
	}
}
