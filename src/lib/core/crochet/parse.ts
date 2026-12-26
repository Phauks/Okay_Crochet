/** Reads written crochet instructions into data. Anything it can't read is kept and flagged, never guessed. */
import type { Action, Line, Part, Pattern, Step, Stitch } from './pattern.ts';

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
		this.#names = terms === 'UK' ? UK : US;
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
		if ((m = /^(?:(\d+) )?inc(?:rease)?s?(?: (\d+))?(?: in (?:the )?next(?: (\d+))? st)?$/.exec(c)))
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
	/^\s*(rnds?|rounds?|rows?|r)\.?\s*(\d+)(?:\s*(?:-|–|—|to|&|and)\s*(\d+))?(?:\s*[:.)-]\s*|\s+(?=[([*\d]|sc|dc|hdc|inc|dec|ch|sk|rep))(.*)$/i;
/** Starts like a round or row, whether or not the rest can be read. */
const ROWISH = /^\W*(rnds?|rounds?|rows?)\b/i;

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

	let text = body.trim();
	// The printed count: "(18)", "[18 sts]", "(19 sc)", "- 18 sts". Sentences after it are notes.
	const count =
		/\s*(?:[([]\s*(\d+)\s*(?:sts?|stitches|sc|dc|hdc|tr|htr)?(?:\s*total)?\s*[)\]]|[-–=]\s*(\d+)\s*(?:sts?|stitches|sc|dc|hdc|tr)?)\s*(?:$|\.\s*(.*)$)/i.exec(
			text
		);
	if (count) {
		line.stated = +(count[1] ?? count[2]);
		if (count[3]) line.notes.push(count[3].trim());
		text = text.slice(0, count.index);
	}
	text = tidy(text).replace(/\.$/, '');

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

	text = text
		.replace(
			/[,.;]?\s*(?:and )?(?:join(?: with (?:a )?sl st)?(?: (?:in|to) (?:the )?(?:first|top)[^,.;]*)?|sl st (?:in|to) (?:the )?(?:first|top)[^,.;]*)(?=$|[,.;])/g,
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
		const ring =
			/^(?:start |make )?(?:(?:a )?ring[,:]?\s*)?(.*?)(?: in(?:to)?(?: a| the)? ring)$/.exec(
				text
			) ?? /^(?:start |make )?(?:a )?ring[,:]\s*(.*)$/.exec(text);
		if (ring) {
			line.start = 'ring';
			line.steps.push(...read.steps(ring[1]));
			for (const s of line.steps) if ('act' in s) s.act = { ...s.act, over: 0 };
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

/** Joins a printed line that wrapped onto the next one, then splits a text into named parts. */
export function parsePattern(text: string, terms: Terms = 'US'): Pattern {
	const rows: string[] = [];
	for (const raw of text.split(/\r?\n/)) {
		const s = raw.trim();
		if (!s) {
			rows.push('');
			continue;
		}
		const last = rows.at(-1);
		const isNew = HEAD.test(s) || /^(ch|chain)\s*\d+/i.test(s);
		const wrapped = last && !isNew && HEAD.test(last) && !/[)\].]$/.test(last);
		if (wrapped || (last && HEAD.test(last) && /^[([]\s*\d+[^)\]]*[)\]]\.?$/.test(s)))
			rows[rows.length - 1] = `${last} ${s}`;
		else rows.push(s);
	}
	const parts: Part[] = [];
	for (const s of rows.filter(Boolean)) {
		const line = parseLine(s, terms);
		const heading =
			line.kind === 'note' &&
			line.unread === undefined &&
			s.length < 40 &&
			!/[.!?]$/.test(s) &&
			!/\d/.test(s);
		if (heading || parts.length === 0) {
			parts.push({ name: heading ? s.replace(/:$/, '') : 'Piece', lines: heading ? [] : [line] });
		} else parts.at(-1)!.lines.push(line);
	}
	return {
		parts: parts.filter((p) => p.lines.some((l) => l.kind !== 'note' || l.unread !== undefined))
	};
}
