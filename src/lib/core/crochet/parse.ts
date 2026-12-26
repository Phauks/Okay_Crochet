/** Reads written crochet instructions into data. Anything it can't read is kept and flagged, never guessed. */
import type { Choices } from '../library/saved.ts';
import type { About, Action, Line, Part, Pattern, Step, Stitch } from './pattern.ts';
import { isMarker, settle } from './sizes.ts';

export type Terms = 'US' | 'UK';

const US: Record<string, Stitch> = {
	ch: 'ch',
	chain: 'ch',
	'sl st': 'slst',
	'slip stitch': 'slst',
	ss: 'slst',
	sc: 'sc',
	'single crochet': 'sc',
	hdc: 'hdc',
	'half double crochet': 'hdc',
	dc: 'dc',
	'double crochet': 'dc',
	tr: 'tr',
	'treble crochet': 'tr'
};
const UK: Record<string, Stitch> = {
	ch: 'ch',
	chain: 'ch',
	'sl st': 'slst',
	'slip stitch': 'slst',
	ss: 'slst',
	dc: 'sc',
	'double crochet': 'sc',
	htr: 'hdc',
	'half treble crochet': 'hdc',
	'half treble': 'hdc',
	tr: 'dc',
	'treble crochet': 'dc',
	treble: 'dc',
	dtr: 'tr',
	'double treble': 'tr'
};

/** What each way of writing patterns calls the stitches. */
export const STITCH_WORDS: Record<Terms, Record<string, Stitch>> = { US, UK };

const NUMBER_WORDS: Record<string, string> = {
	one: '1',
	two: '2',
	three: '3',
	four: '4',
	five: '5',
	six: '6',
	seven: '7',
	eight: '8',
	nine: '9',
	ten: '10',
	twice: '2 times',
	once: '1 times'
};

class Unread extends Error {}

const plain = (stitch: Stitch): Action => ({ stitch, make: 1, over: stitch === 'ch' ? 0 : 1 });

function tidy(text: string): string {
	return text
		.toLowerCase()
		.replace(/[–—]/g, '-')
		.replace(/[×✕]/g, 'x')
		.replace(
			/\b(one|two|three|four|five|six|seven|eight|nine|ten|twice|once)\b/g,
			(w) => NUMBER_WORDS[w]
		)
		.replace(/\bslst\b/g, 'sl st')
		.replace(/\bstitch(es)?\b(?<!slip stitch)/g, 'st')
		.replace(/\bsts\b/g, 'st')
		.replace(/\((?:inc|dec|sc)[^()]* made\)|\(beg sc\)/g, '')
		.replace(/\bbeginning\b/g, 'beg')
		.replace(/\bst (?=\[)/g, 'st, ')
		.replace(/\b(magic (ring|circle|loop)|mc|mr)\b/g, 'ring')
		.replace(/\s+/g, ' ')
		.trim();
}

/** Split on commas and "then"/"and", but never inside brackets. */
function clauses(text: string): string[] {
	const out: string[] = [];
	let depth = 0;
	let now = '';
	for (const c of text) {
		if ('([{'.includes(c)) depth++;
		if (')]}'.includes(c)) depth--;
		if (depth === 0 && (c === ',' || c === ';')) {
			out.push(now);
			now = '';
		} else now += c;
	}
	out.push(now);
	return out
		.map((s) =>
			s
				.trim()
				.replace(/^(and|then)\s+/, '')
				.replace(/\.$/, '')
				.trim()
		)
		.filter(Boolean);
}

class Reader {
	readonly #names: Record<string, Stitch>;
	readonly #st: string;
	constructor(terms: Terms) {
		this.#names = STITCH_WORDS[terms];
		this.#st = Object.keys(this.#names)
			.sort((a, b) => b.length - a.length)
			.join('|');
	}

	stitch(name: string): Stitch {
		return this.#names[name];
	}

	steps(text: string): Step[] {
		// *a, b; rep from * around / to end / to last 2 st / 5 times
		const star =
			/^(.*?)\*(.+?)\*?[;,.]?\s*(?:rep(?:eat)?)\s+(?:from\s+)?(?:\*(?:\s*to\s*\*)?\s*)?(.*)$/.exec(
				text
			);
		if (star) {
			const [, before, body, rest] = star;
			const group = this.steps(body);
			const end =
				/^(?:(around|across|to (?:the )?end(?: of (?:rnd|round|row))?)|(?:to|until) (?:the )?last (?:(\d+) )?st|(?:(\d+) (?:more )?times))\s*,?\s*(.*)$/.exec(
					rest
				);
			if (!end) throw new Unread(rest);
			const more = / more /.test(rest) ? 1 : 0;
			const step: Step = end[3]
				? { group, times: +end[3] + more }
				: { group, times: 'to-end', leave: end[1] ? 0 : +(end[2] ?? 1) };
			return [
				...(before.trim() ? this.steps(before) : []),
				step,
				...(end[4] ? this.steps(end[4]) : [])
			];
		}
		return clauses(text).flatMap((c) => this.clause(c));
	}

	clause(c: string): Step[] {
		// (a, b) x 6 and [a, b] 6 times
		const group = /^[([](.+)[)\]]\s*(?:x\s*(\d+)|(\d+)\s*(?:x|times)|(around|across|to end))$/.exec(
			c
		);
		if (group) {
			const [, body, a, b] = group;
			return [{ group: this.steps(body), times: a || b ? +(a ?? b) : 'to-end' }];
		}
		// inc x 6, sc x 4
		const times = /^(.+?)\s*x\s*(\d+)$/.exec(c);
		if (times) {
			const inner = this.clause(times[1]);
			if (inner.length === 1 && 'act' in inner[0])
				return [
					{ act: inner[0].act, times: +times[2] * (inner[0].times === 'each' ? 1 : inner[0].times) }
				];
			return [{ group: inner, times: +times[2] }];
		}
		const act = this.action(c);
		if (act) return [act];
		throw new Unread(c);
	}

	action(c: string): Step | undefined {
		const st = this.#st;
		let m: RegExpExecArray | null;
		const each = String.raw`in (?:each|every)(?: (?:st|ch|sc|dc|hdc|tr|htr))?(?: (?:around|across|to end))?`;
		if (
			(m =
				/^(?:sk|skip|miss)(?: (?:next )?(\d+))?(?: ?(?:st|ch))?$/.exec(c) ??
				/^(?:sk|skip|miss) next (?:(\d+) )?(?:st|ch)$/.exec(c))
		)
			return { act: { stitch: 'skip', make: 0, over: 1 }, times: +(m[1] ?? 1) };
		// inc, inc in next st, inc in next 3 st, 3 inc, inc in each st around
		if (
			(m =
				/^(?:(\d+) )?inc(?:rease)?s?(?: (\d+))?(?: in (?:the )?(?:next|last|first)(?: (\d+))? st)?$/.exec(
					c
				))
		)
			return { act: { stitch: 'sc', make: 2, over: 1 }, times: +(m[1] ?? m[2] ?? m[3] ?? 1) };
		if (new RegExp(`^inc(?:rease)? ${each}$`).test(c))
			return { act: { stitch: 'sc', make: 2, over: 1 }, times: 'each' };
		if (
			(m =
				/^(?:(\d+) )?(?:inv(?:isible)? ?)?dec(?:rease)?s?(?: (\d+))?(?: (?:over|in) (?:the )?next 2 st)?$/.exec(
					c
				))
		)
			return { act: { stitch: 'sc', make: 1, over: 2 }, times: +(m[1] ?? m[2] ?? 1) };
		if ((m = new RegExp(`^(${st}) ?(\\d+) ?tog(?: (?:over|in) (?:the )?next \\d+ st)?$`).exec(c)))
			return { act: { stitch: this.stitch(m[1]), make: 1, over: +m[2] }, times: 1 };
		// ch 3
		if ((m = /^(?:ch|chain) ?(\d+)$/.exec(c) ?? /^(\d+) ch$/.exec(c)))
			return { act: plain('ch'), times: +m[1] };
		// 2 sc in each st around, 2 sc in next st, 2 sc in next 3 st
		if ((m = new RegExp(`^(\\d+) (${st}) ${each}$`).exec(c)))
			return { act: { stitch: this.stitch(m[2]), make: +m[1], over: 1 }, times: 'each' };
		if (
			(m = new RegExp(
				`^(\\d+) (${st}) in (?:the )?(?:next|first|last|1) (?:(\\d+) )?(?:st|ch)$`
			).exec(c))
		)
			return { act: { stitch: this.stitch(m[2]), make: +m[1], over: 1 }, times: +(m[3] ?? 1) };
		if ((m = new RegExp(`^(?:(\\d+) )?(${st}) in (?:the )?same st$`).exec(c)))
			return {
				act: { stitch: this.stitch(m[2]), make: 1, over: 0, same: true },
				times: +(m[1] ?? 1)
			};
		// sc in each st around
		if ((m = new RegExp(`^(?:1 )?(${st}) ${each}$`).exec(c)))
			return { act: plain(this.stitch(m[1])), times: 'each' };
		if ((m = new RegExp(`^(?:1 )?(${st}) (?:around|across)$`).exec(c)))
			return { act: plain(this.stitch(m[1])), times: 'each' };
		// sc in next 4 st, sc in first 3 st
		if (
			(m = new RegExp(
				`^(?:1 )?(${st}) in (?:the |each of the )?(?:next|first|last) (?:(\\d+) )?(?:st|ch)$`
			).exec(c))
		)
			return { act: plain(this.stitch(m[1])), times: +(m[2] ?? 1) };
		// 4 sc, sc 4, sc
		if ((m = new RegExp(`^(\\d+) (${st})$`).exec(c)))
			return { act: plain(this.stitch(m[2])), times: +m[1] };
		if ((m = new RegExp(`^(${st})(?: (\\d+))?$`).exec(c)))
			return { act: plain(this.stitch(m[1])), times: +(m[2] ?? 1) };
		return undefined;
	}
}

const HEAD =
	/^\s*(rnds?|rounds?|rows?|r)\.?\s*(\d+)(?:\s*(?:-|–|—|to|&|and)\s*(\d+))?(?:\s*\((?:rs|ws|right side|wrong side)\))?(?:\s*[:.)-]\s*|\s+(?=[([*\d]|sc|dc|hdc|inc|dec|ch|sk|rep|with))(.*)$/i;
/** Starts like a round or row, whether or not the rest can be read. */
const ROWISH = /^\W*(rnds?|rounds?|rows?)\b(?![(/]|[^:]*=)/i;

/** Where a round turns the end of its chain and comes back along the other side. */
const OTHER_SIDE =
	/[,.;]?\s*(?:turn,? (?:and )?|rotate,? (?:and )?|now )?(?:work(?:ing)?|continue)\b[^,;]*\b(?:opposite|other) side[^,;]*[,;]\s*/;

/** The far side of a chain is loops, which are worked into like any stitch. */
const loops = (text: string) =>
	text
		.replace(/\bloops?\b/g, 'st')
		.replace(/\bin (next|last)\s*(?=$|[,;])/g, 'in $1 st')
		.trim();

/** "2 sc in 2nd ch from hook" as plain stitches along the chain, and how many chains it passes over. */
function fromHook(text: string): { skip: number; rest: string } {
	let skip = 0;
	const rest = loops(text).replace(
		/^((?:\d+ )?\S+(?: st)?) in (?:the )?(\d+)(?:st|nd|rd|th) (?:ch|st) from (?:the )?hook(?:,? (?:and )?(?:in )?(?:(each|every) (?:ch|st)(?: (?:across|to end))?|(?:the )?next (\d+) (?:ch|st)))?/,
		(_, what: string, nth: string, each?: string, more?: string) => {
			skip = +nth - 1;
			return each ? `${what} in each st` : `${what} in next ${more ? +more + 1 : 1} st`;
		}
	);
	if (!skip) throw new Unread(text);
	return { skip, rest };
}

/** Stitches into a ring use up nothing below. */
const overRing = (steps: Step[]): Step[] =>
	steps.map((s) => ('act' in s ? { ...s, act: { ...s.act, over: 0 } } : s));

const blank = (source: string, kind: Line['kind']): Line => ({
	source,
	kind,
	from: 0,
	to: 0,
	start: 'previous',
	steps: [],
	skipFirst: 0,
	turn: false,
	join: false,
	turningChain: 0,
	notes: []
});

export function parseLine(source: string, terms: Terms = 'US'): Line {
	const read = new Reader(terms);
	const head = HEAD.exec(source);
	if (!head) {
		const chain = /^\s*(?:ch|chain)\s*(\d+)\b\.?\s*(.*)$/i.exec(source);
		if (!chain) {
			const line = blank(source, 'note');
			if (ROWISH.test(source)) line.unread = source;
			return line;
		}
		const line = blank(source, 'chain');
		line.start = 'chain';
		line.steps = [{ act: plain('ch'), times: +chain[1] }];
		if (chain[2]) line.notes.push(chain[2]);
		return line;
	}
	const [, word, from, to, body] = head;
	const line = blank(source, /^row/i.test(word) ? 'row' : 'round');
	line.from = +from;
	line.to = +(to ?? from);
	if (line.to < line.from) {
		line.unread = `${from} to ${to}`;
		return line;
	}

	let text = body.trim();
	// The printed count: "(18)", "[18 sts]", "(19 sc)", "- 18 sts". Sentences after it are notes.
	const joined = /\bjoin\W*(\d+)\s*sts?\b[.,;]?\s*(.*)$/i.exec(text);
	const count = joined
		? undefined
		: /\s*(?:[([]\s*(\d+)\s*(?:sts?|stitches|sc|dc|hdc|tr|htr)?(?:\s*total)?\s*[)\]]|[-–—=]+\s*(\d+)\s*(?:sts?|stitches|sc|dc|hdc|tr)?|(?<=\b(?:join|turn|around|across))\s+(\d+)\s*sts?)\s*(?:[,;]?\s*$|\.\s*(.*)$)/i.exec(
				text
			);
	if (joined) {
		line.stated = +joined[1];
		line.join = true;
		if (/[a-z]{3}/i.test(joined[2])) line.notes.push(joined[2]);
		text = text.slice(0, joined.index).replace(/[,;]\s*$/, '');
	} else if (!count && line.kind === 'round') {
		// Glare often takes the end of a line: "join" and a count that can't be made out.
		text = text.replace(
			/[,;.]\s*(?:join\b[^,;()[\]]{1,12}|(?:joi|jo|ju|jun|juin|jom|loin|foin)\b[^,;()[\]]{0,12})$/i,
			() => {
				line.join = line.faint = true;
				return '';
			}
		);
	}
	if (count) {
		line.stated = +(count[1] ?? count[2] ?? count[3]);
		if (count[4]) line.notes.push(count[4].trim());
		text = text.slice(0, count.index);
	}
	text = tidy(text).replace(/\.$/, '');

	text = text.replace(
		/^(?:with|using) (?:(?:yarn|color|colour) )?([a-z]{1,2})\b[,;.]?\s*/,
		(_, code: string) => ((line.yarn = { code: code.toUpperCase() }), '')
	);

	const copies =
		/^(?:rep(?:eat)?|work as for|as) (?:rnds?|rounds?|rows?) (\d+)(?: ?(-|to|and|&) ?(\d+))?$/.exec(
			text
		);
	if (copies) {
		const a = +copies[1];
		const b = +(copies[3] ?? a);
		line.copies =
			copies[2] === 'and' || copies[2] === '&'
				? [a, b]
				: Array.from({ length: b - a + 1 }, (_, i) => a + i);
		return line;
	}

	// "Ch 3, join with a sl st to beg ch to form a ring."
	text = text.replace(
		/^ch (\d+)\b[^.\d]*?\bto (?:form|make) (?:a )?ring[.,;]?\s*/,
		(_, n: string) => {
			line.ring = { chain: +n, joined: true };
			return '';
		}
	);
	if (line.ring) text = text.replace(/^1[,.;]\s*/, 'ch 1, ');
	// "Ch 5, 2 sc in 2nd ch from hook": the chain and what's worked into it, on one line.
	const [own, ...others] = text.split(/[,.;]\s*(?=ch \d+[,.;] [^,;]* from (?:the )?hook)/);
	const chain = /^ch (\d+)[,.;]\s*(?=[^,;]* from (?:the )?hook)/.exec(own);
	if (chain) {
		line.chain = +chain[1];
		text = own.slice(chain[0].length);
	}

	text = text
		.replace(
			/[,.;]?\s*(?:and )?(?:join(?: with (?:a )?sl st)?(?: (?:in|to) (?:the )?(?:first|top|beg)[^,.;]*)?|sl st (?:in|to) (?:the )?(?:first|top|beg)[^,.;]*)(?=$|[,.;])/g,
			() => ((line.join = true), '')
		)
		.replace(/[,.;]?\s*(?:and )?turn(?=$|[,.;])/g, () => ((line.turn = true), ''))
		.replace(
			/^ch (\d+) \(counts as (?:the )?(?:first |1 )?(\w+)[^)]*\)[,.;]?\s*(?:turn[,.;]?)?/,
			(_, _n, st: string) => {
				line.steps.push({
					act: { stitch: 'ch', make: 1, over: 1, standsFor: read.stitch(st) },
					times: 1
				});
				return '';
			}
		)
		.replace(
			/^ch (\d+)(?: \((?:does not|doesn't)[^)]*\))?[,.;]\s*/,
			(_, n: string) => ((line.turningChain = +n), '')
		)
		.trim()
		.replace(/^[,.;]\s*/, '');

	try {
		if (line.chain) {
			line.start = 'chain';
			// All in one chain is a small ring, not a row.
			const one = /^(\d+ \S+) in (?:the )?2(?:nd) (?:ch|st) from (?:the )?hook$/.exec(text);
			if (one && line.kind === 'round') {
				line.start = 'ring';
				line.ring = { chain: line.chain, joined: false };
				line.chain = undefined;
				line.steps = overRing(read.steps(one[1]));
				return line;
			}
			const [front, back] = text.split(OTHER_SIDE);
			const { skip, rest } = fromHook(front);
			line.skipFirst = skip;
			line.steps = read.steps(rest);
			if (back !== undefined) line.back = read.steps(loops(back));
			if (/\bjoin\b[^,;]*$/.test(others.at(-1) ?? '')) line.join = true;
			if (others.length)
				line.strands = others.map((o) => {
					const [, n, body] = /^ch (\d+)[,.;]\s*(.*)$/.exec(o.replace(/[,.;]\s*(?:join.*)?$/, ''))!;
					const each = fromHook(body);
					return { chain: +n, skipFirst: each.skip, steps: read.steps(each.rest) };
				});
			return line;
		}
		const ring =
			/^(?:start |make )?(?:(?:a )?ring[,:]?\s*)?(.*?)(?: in(?:to)?(?: a| the)? ring)$/.exec(
				text
			) ?? /^(?:start |make )?(?:a )?ring[,:]\s*(.*)$/.exec(text);
		if (ring) {
			line.start = 'ring';
			line.steps.push(...overRing(read.steps(ring[1])));
			return line;
		}
		const first =
			/^(\S+(?: st)?) in (?:the )?(\d+)(?:st|nd|rd|th) (?:ch|st) from (?:the )?hook(?:,)?(?: and)?(?: (?:\S+ )?in (?:each|every)(?: \w+)?(?: across| to end)?)?$/.exec(
				text
			);
		if (first) {
			line.start = 'chain';
			line.skipFirst = +first[2] - 1;
			line.steps.push({ act: plain(read.stitch(first[1])), times: 'each' });
			if (!read.stitch(first[1])) throw new Unread(text);
			return line;
		}
		line.steps.push(...read.steps(text));
	} catch (e) {
		if (!(e instanceof Unread)) throw e;
		line.unread = e.message;
		line.steps = [];
	}
	return line;
}

/** A round or row that already has its count, so nothing more of it can follow. */
const COMPLETE =
	/(?:\b(?:join|turn|around|across)\W*|[-–—=]\s*|[([]\s*)\d+\s*(?:sts?)?\s*[)\]]?[.,;]?$/i;
const COPIES = /\s*[([]\s*(?:make|work)\s+(\d+|two|three|four|five|six)\s*[)\]]\s*:?\s*$/i;
const FINISHING =
	/^(?:assembly|finishing|to finish|making up|joining|to assemble|put(?:ting)? (?:it )?together)\b/i;
/** Print that follows a pattern but isn't part of it. */
const SMALL_PRINT = /care instructions|choking|need help|e-?mail us|copyright|©/i;
const YARN = /\b(MC|C[A-Z]|[A-Z](?=\s*=))\s*[=:–-]*\s*((?:[a-z]+[ -]){0,2}[a-z]+)\s+yarn\b/g;

/** What a page says to know before starting. A list of yarns is known by its colours. */
const ADVICE = /^(?:notes?:|gauge\b|small amount\b)/i;

/** A line without the numbers for other sizes. */
const oneSize = (s: string) => s.replace(/(\d)\s*(?:[([{][\d\s,;|/.–-]+[)\]}]\s*)+/g, '$1 ');
/** Ends in the middle of a list of numbers, one for each size. */
const HALF_LIST = /\d\s*[([{][\d\s,;/.–-]*$/;

/** Puts lines that wrapped on the page back together. */
function unwrap(text: string): string[] {
	const rows: string[] = [];
	for (const raw of text.split(/\r?\n/)) {
		const s = raw.trim();
		const last = rows.at(-1);
		if (!s || !last) {
			rows.push(s);
			continue;
		}
		const row = HEAD.test(last);
		const goesOn = /^(?:[a-z(]|\d+\s*(?:times|x)\b|[-–—]\s*\d)/.test(s) && !/^x?\s*$/.test(s);
		const isNew =
			HEAD.test(s) ||
			isMarker(s) ||
			(!row && /^(ch|chain)\s*\d+/i.test(s)) ||
			(COPIES.test(s) && !goesOn);
		const joins = HALF_LIST.test(last)
			? /^[\d–-]/.test(s)
			: isNew
				? false
				: row
					? goesOn ||
						/^[([]\s*\d+[^)\]]*[)\]]\.?$/.test(s) ||
						!(/[)\].]$/.test(last) || COMPLETE.test(last) || COMPLETE.test(oneSize(last)))
					: goesOn && (last.length > 30 || /^[•*·]/.test(last)) && !/[.!?:]$/.test(last);
		if (joins) rows[rows.length - 1] = `${last} ${s}`;
		else rows.push(s);
	}
	return rows.filter(Boolean);
}

const GAUGE = /^\W*(?:gauge|tension)\b/i;
const NEEDS =
	/^\W*(?:yarns?|materials?|supplies|(?:crochet )?hooks?|needles?|notions|you(?:['’]ll| will) need|what you(?:['’]ll)? need)\b/i;
const MEASURES =
	/^\W*(?:(?:finished|final|actual|body|garment|to fit|fits|total|upper) )*(?:sizes?|measurements?|dimensions|bust|chest|waist|hips?|head|foot|hand|length|width|height|circumference|sleeves?)\b[^:]{0,40}:/i;
/** An amount of something, which carries on a list of what's needed. */
const AMOUNT =
	/^[•*·-]\s*\S|\d\s*(?:[([][\d\s,;/.–-]+[)\]]\s*)*(?:"|yards?\b|yds?\b|m\b|g\b|grams?\b|oz\b|skeins?\b|balls?\b|mm\b|cm\b|in(?:ch(?:es)?)?\b|st(?:itche)?s\b)/i;

/** What's printed ahead of the first round about gauge, yarn, hook and size, by its place. */
function aboutIn(
	rows: readonly { text: string; at: number }[],
	printed: readonly string[]
): Map<number, About> {
	const out = new Map<number, About>();
	let kind: About['kind'] | undefined;
	for (const { text: whole, at } of rows) {
		if (HEAD.test(whole) || /^\W*(?:ch|chain)\s*\d/i.test(whole)) break;
		const text = whole.replace(/\s+/g, ' ');
		const starts = GAUGE.test(text)
			? 'gauge'
			: NEEDS.test(text)
				? 'needs'
				: MEASURES.test(text)
					? 'measures'
					: undefined;
		const alone = starts && /^\W*[^:\d]{0,24}:?$/.test(text);
		/** "For the striped version:", in a list of what's needed. */
		const under = kind === 'needs' && /^(?:for|or|if)\b[^:]{3,60}:$/i.test(text);
		if (!starts && !under && !AMOUNT.test(text)) kind = undefined;
		kind = starts ?? kind;
		// Yarn colors have a list of their own.
		if (!kind || alone || text.match(YARN)) continue;
		out.set(at, {
			kind,
			text: text.replace(/^[•*·]\s*/, ''),
			at,
			...(whole !== printed[at] && { printed: printed[at] })
		});
	}
	return out;
}

const bareOf = (s: string) => s.replace(COPIES, '').replace(/:$/, '').trim();
/** Short words on a line of their own, which could name a part. */
const titled = (s: string) => {
	const bare = bareOf(s);
	return (
		bare.length > 2 &&
		bare.length < 40 &&
		!/[.!?,;]$/.test(bare) &&
		!/\d/.test(bare) &&
		!/^[•*·]/.test(s)
	);
};

/**
 * Joins printed lines that wrapped, settles them for the size and options chosen, then splits
 * them into named parts.
 */
export function parsePattern(text: string, terms: Terms = 'US', choices: Choices = {}): Pattern {
	const colours = new Map([...text.matchAll(YARN)].map((m) => [m[1], m[2]]));
	const printed = unwrap(text);
	const {
		rows: settled,
		sizes,
		options
	} = settle(printed, choices, (s) => titled(s) && !HEAD.test(s) && !/^(?:ch|chain)\b/i.test(s));
	const about = aboutIn(
		settled.filter((r) => r.at !== sizes?.at),
		printed
	);
	const rows = settled.map((r) => r.text);
	const lines = settled.map((r): Line => {
		const line = parseLine(r.text, terms);
		return {
			...line,
			at: r.at,
			...(printed[r.at] !== r.text && { printed: printed[r.at] }),
			...(r.unclear && { unclear: r.unclear }),
			...(r.passed && { passed: r.passed })
		};
	});
	const parts: Part[] = [];
	const notes: string[] = [];
	const finishing: { text: string; at: number }[] = [];
	let sewing = false;
	const numbered = (l: Line) => l.kind === 'round' || l.kind === 'row';

	lines.forEach((line, i) => {
		const s = rows[i];
		if (line.yarn) line.yarn.colour = colours.get(line.yarn.code);
		if (about.has(line.at!) || line.at === sizes?.at) return;
		const bare = bareOf(s);
		let heading =
			line.kind === 'note' &&
			line.unread === undefined &&
			titled(s) &&
			// Among the finishing steps, a short line is more likely half a sentence than a new part.
			(!sewing || s.endsWith(':') || s === s.toUpperCase());
		if (heading && parts.length) {
			// Rounds that carry on counting past a stray scrap of print are still the same part.
			const before = parts.at(-1)!.lines.findLast(numbered);
			const after = lines.slice(i + 1).find(numbered);
			if (before && after && after.from === before.to + 1) heading = false;
		}
		if (sewing && !heading && line.kind === 'note') {
			if (SMALL_PRINT.test(s)) sewing = false;
			else finishing.push({ text: s.replace(/^[•*·°-]\s*/, ''), at: line.at! });
			return;
		}
		if (heading) sewing = FINISHING.test(bare);
		if (ADVICE.test(s) || [...s.matchAll(YARN)].length > 1)
			if (!parts.some((p) => p.lines.some(numbered))) notes.push(s);
		if (heading) {
			const copies = COPIES.exec(s)?.[1].toLowerCase();
			const of = copies ? +(NUMBER_WORDS[copies] ?? copies) : 1;
			parts.push({ name: bare, lines: [], ...(of > 1 && { copy: { at: 1, of } }) });
		} else if (parts.length === 0) parts.push({ name: 'Piece', lines: [line] });
		else parts.at(-1)!.lines.push(line);
	});
	const steps = finishing.filter((f) => f.text.length > 2);
	return {
		printed,
		...(sizes && { sizes }),
		options,
		about: [...about.values()],
		// The two sides of a page often say the same thing twice.
		notes: notes.filter((n, i) => !notes.some((m, j) => m.includes(n) && (m !== n || j < i))),
		finishing: steps.map((f) => f.text),
		finishingAt: steps.map((f) => f.at),
		parts: parts
			.filter((p) => p.lines.some((l) => l.kind !== 'note' || l.unread !== undefined))
			.flatMap((p) =>
				p.copy
					? Array.from({ length: Math.min(p.copy.of, 12) }, (_, k) => ({
							...p,
							copy: { at: k + 1, of: p.copy!.of }
						}))
					: [p]
			)
	};
}
