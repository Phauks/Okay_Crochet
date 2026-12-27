/**
 * Bobbles, puffs, popcorns and clusters: several stitches begun in one place and drawn together
 * into a bump that counts as one. Patterns say how big theirs is in a list of special stitches,
 * or in its name ("5-dc bobble").
 *
 * How each is made was checked against sarahmaker.com (puff-bobble-popcorn) and interweave.com
 * (puff-bobble-popcorn-stitches), and the abbreviations against craftyarncouncil.com, on 2026-12-26.
 */
import type { Bunch, Post, Stitch } from './pattern.ts';
import { POST_NAMES } from './post.ts';
import { STITCH_NAMES } from './stitch-names.ts';

export const BUNCH_NAMES: Record<Bunch['kind'], [one: string, many: string]> = {
	bobble: ['bobble', 'bobbles'],
	puff: ['puff stitch', 'puff stitches'],
	popcorn: ['popcorn', 'popcorns'],
	cluster: ['cluster', 'clusters']
};

/** What patterns shorten them to. */
export const BUNCH_SHORT: Record<string, Bunch['kind']> = {
	bo: 'bobble',
	mb: 'bobble',
	pc: 'popcorn',
	ps: 'puff',
	cl: 'cluster'
};

/** What a pattern means by one of them. */
export type Meaning =
	| { as: 'bunch'; of: number; stitch: Stitch }
	/** Whole stitches side by side in one place, never joined. */
	| { as: 'group'; of: number; stitch: Stitch }
	/** Joined over several stitches, which is a decrease. */
	| { as: 'together'; of: number; stitch: Stitch };

export interface Special {
	means: Map<Bunch['kind'], Meaning>;
	/** Abbreviations the pattern gives them. */
	short: Map<string, Bunch['kind']>;
	/** The lines that say so, by their place. */
	at: Set<number>;
}
export const noSpecial = (): Special => ({ means: new Map(), short: new Map(), at: new Set() });

/** What's usual when a pattern doesn't say, which is always pointed out. */
export const USUAL: Record<Exclude<Bunch['kind'], 'cluster'>, { of: number; stitch: Stitch }> = {
	bobble: { of: 5, stitch: 'dc' },
	popcorn: { of: 5, stitch: 'dc' },
	puff: { of: 5, stitch: 'hdc' }
};

const DEFINES =
	/^\W*(?:(?:special |pattern )?stitch(?:es)?(?: used)?\s*[:=–-]\s*)?(?:(\d+)[- ]?([a-z]{2,3})[- ])?(?:(bobble|popcorn|puff|cluster)(?:[- ]st(?:itch)?)?|(bo|mb|pc|ps|cl))\s*(?:[([]\s*([a-z-]{1,6})(?: st)?\s*[)\]])?\s*(?:[:=–]|-(?=\s)|$)\s*(.*)$/i;
const NUMBERS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];

/** How many stitches a definition asks for, and of which kind. */
function meaningOf(
	kind: Bunch['kind'],
	words: string,
	names: Record<string, Stitch>
): Meaning | undefined {
	const text = words
		.toLowerCase()
		.replace(/\b(?:two|three|four|five|six|seven|eight|nine)\b/g, (w) =>
			String(NUMBERS.indexOf(w))
		);
	const st = Object.keys(names)
		.filter((n) => names[n] !== 'ch' && names[n] !== 'slst')
		.sort((a, b) => b.length - a.length)
		.join('|');
	const across = /\b(?:over|in|into) (?:each of )?(?:the )?next [2-9] st/.test(text);
	const tog = new RegExp(`\\b(${st}) ?([2-9]) ?tog`).exec(text);
	if (tog)
		return {
			as: /same|1 st\b/.test(text) || !across ? 'bunch' : 'together',
			of: +tog[2],
			stitch: names[tog[1]]
		};
	const loops = [...text.matchAll(/(\d+) (?:loops|lps)\b/g)].map((m) => +m[1]);
	const most = Math.max(0, ...loops);
	const whole = new RegExp(`\\b([2-9])[- ]?(${st})s?\\b`).exec(text);
	/** Loops left on the hook, or drawn through all at once, mean it's joined. */
	const joined = /\b(?:all|remaining|rem) (?:the )?(?:\d+ )?(?:loops|lps)\b/.test(text);
	if (whole && !joined && kind === 'cluster' && !/tog|join|remove|drop/.test(text))
		return { as: 'group', of: +whole[1], stitch: names[whole[2]] };
	if (whole && kind !== 'cluster') return { as: 'bunch', of: +whole[1], stitch: names[whole[2]] };
	if (!joined) return undefined;
	const as = across ? 'together' : 'bunch';
	// Each part of a puff leaves 2 loops on the hook, and each part of a bobble leaves 1.
	const parts = /through (?:the )?(?:first |next )?2 (?:loops|lps)/.test(text);
	const stitch: Stitch = !parts
		? 'hdc'
		: /(?:yo|yarn over|wrap)[^,.;]* (?:2 times|twice)/.test(text)
			? 'tr'
			: 'dc';
	if (most > 2) {
		const of = parts ? most - 1 : (most - 1) / 2;
		if (Number.isInteger(of) && of > 1) return { as, of, stitch };
	}
	const more = /(\d+) more times|(\d+) times more/.exec(text);
	const times = /(\d+) times/.exec(text);
	const of = more ? +(more[1] ?? more[2]) + 1 : times ? +times[1] : 0;
	return of > 1 ? { as, of, stitch } : undefined;
}

/** The special stitches a pattern explains, wherever it does. */
export function specialIn(rows: readonly string[], names: Record<string, Stitch>): Special {
	const out = noSpecial();
	rows.forEach((row, i) => {
		const m = DEFINES.exec(row);
		if (!m) return;
		const [, of, st, long, brief, alias, body] = m;
		const kind = (long?.toLowerCase() ?? BUNCH_SHORT[brief.toLowerCase()]) as Bunch['kind'];
		const next = body ? '' : (rows[i + 1] ?? '');
		if (!body && !/\b(?:yo|yarn over|loops?|lps?|same|tog)\b/i.test(next)) return;
		const stitch = st && names[st.toLowerCase()];
		const means = meaningOf(kind, body || next, names);
		if (means) out.means.set(kind, means);
		else if (of && stitch && kind !== 'cluster')
			out.means.set(kind, { as: 'bunch', of: +of, stitch });
		if (alias) out.short.set(alias.toLowerCase(), kind);
		out.at.add(i);
		if (!body) out.at.add(i + 1);
	});
	// Without a list, the first one with its size in its name says how big the rest are.
	const st = Object.keys(names).join('|');
	const sized = new RegExp(`\\b([2-9])[- ]?(${st})[- ](bobble|popcorn|puff)`, 'gi');
	for (const row of rows)
		for (const [, of, name, kind] of row.matchAll(sized)) {
			const k = kind.toLowerCase() as Bunch['kind'];
			if (!out.means.has(k))
				out.means.set(k, { as: 'bunch', of: +of, stitch: names[name.toLowerCase()] });
		}
	return out;
}

const TOKEN = /^(bobble|puff|popcorn|cluster)(\d+)(sc|hdc|dc|tr)$/;
/** One of them written as a single word, for the parser. */
export const TOKENS = '(?:bobble|puff|popcorn|cluster)\\d+(?:sc|hdc|dc|tr)';
export function fromToken(word: string): { stitch: Stitch; bunch: Bunch } | undefined {
	const m = TOKEN.exec(word);
	return m
		? { stitch: m[3] as Stitch, bunch: { kind: m[1] as Bunch['kind'], of: +m[2] } }
		: undefined;
}

/**
 * Turns each one in a line, in small letters, into a single word that says how big it is. `assumed`
 * is told what had to be taken as usual.
 */
export function tokens(
	text: string,
	names: Record<string, Stitch>,
	{ means, short }: Special,
	assumed: (what: string) => void
): string {
	const st = Object.keys(names)
		.sort((a, b) => b.length - a.length)
		.join('|');
	const brief = [...new Set([...Object.keys(BUNCH_SHORT), ...short.keys()])].join('|');
	const find = new RegExp(
		`\\b(?:([2-9])[- ]?(${st})[- ])?(?:(bobble|popcorn|puff|cluster)(?:s\\b|[- ]st(?:itch)?(?:es)?\\b|\\b)|(${brief})s?\\b)`,
		'g'
	);
	return text.replace(
		find,
		(all, of?: string, name?: string, long?: string, little?: string, at?: number) => {
			const kind = (long ?? short.get(little!) ?? BUNCH_SHORT[little!]) as Bunch['kind'];
			const said = means.get(kind);
			const word = (n: number, s: Stitch) => `${kind}${n}${s}`;
			const sized = of && name ? { of: +of, stitch: names[name] } : undefined;
			if (said) {
				const { of: n, stitch } = sized ?? said;
				if (said.as === 'bunch') return word(n, stitch);
				const plain = Object.keys(names).find((k) => names[k] === stitch)!;
				return said.as === 'group' ? `${n} ${plain}` : `${plain}${n}tog`;
			}
			if (sized) {
				if (kind === 'cluster')
					assumed(
						`Some patterns call stitches side by side a cluster. This is worked as ${sized.of} ${STITCH_NAMES[sized.stitch][1]} joined at the top.`
					);
				return word(sized.of, sized.stitch);
			}
			// A bare "cluster" could be anything, so it's left to be flagged.
			if (kind === 'cluster') return all;
			// "2 dc in ps" is no size, but "next ps" only names one that's there.
			const usual = USUAL[kind];
			if (!/(?:next|same|each|last|first) $/.test(text.slice(0, at)))
				assumed(
					`The pattern doesn't say how big its ${BUNCH_NAMES[kind][0]} is. It's worked here with ${usual.of} ${STITCH_NAMES[usual.stitch][1]}, which is usual.`
				);
			return word(usual.of, usual.stitch);
		}
	);
}

/** Its name, or the stitch's when it's a plain one. */
export const nameOf = ({
	stitch,
	bunch,
	post
}: {
	stitch: Stitch;
	bunch?: Bunch;
	post?: Post;
}): [one: string, many: string] => {
	if (bunch) return BUNCH_NAMES[bunch.kind];
	const [one, many] = STITCH_NAMES[stitch];
	return post ? [`${POST_NAMES[post]} ${one}`, `${POST_NAMES[post]} ${many}`] : [one, many];
};
