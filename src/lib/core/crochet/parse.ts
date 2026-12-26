/** Reads written crochet instructions into data. Anything it can't read is kept and flagged, never guessed. */
import type { Choices } from '../library/saved.ts';
import { fromToken, noSpecial, specialIn, TOKENS, tokens, type Special } from './bunch.ts';
import type { About, Action, Counted, Into, Line, Part, Pattern, Step, Stitch } from './pattern.ts';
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

type Named = Pick<Action, 'bunch'> & { stitch: Stitch };
const plain = (what: Named): Action => ({ ...what, make: 1, over: what.stitch === 'ch' ? 0 : 1 });
/** How many chains stand in for each stitch. */
const TALL: Partial<Record<Stitch, number>> = { hdc: 2, dc: 3, tr: 4 };

/** Remarks on where you are in the piece, which ask for nothing. */
const REMARK =
	/\s*\((?:(?:begin|finish|start|end)(?:s|ing)? (?:the )?[a-z]+|(?:one )?on (?:the |each )?(?!back|front|other|right|wrong)[a-z]+|[a-z]+ (?:completed?|done|finished|made))\)/gi;

/** The same at the end of something to do, or before it, apart from the words. */
export const ASIDE = new RegExp(
	`^(.+?)${REMARK.source.replace('\\(', '\\((').replace(/\\\)$/, ')\\)')}$`,
	'i'
);

function tidy(text: string): string {
	return (
		text
			.toLowerCase()
			.replace(REMARK, '')
			.replace(/\bea\b/g, 'each')
			// "ch-2-sp", "chain-2 space", "ch 2 sp" and "ch-2 corner space" are all one thing.
			.replace(
				/\b(corner )?ch(?:ain)?[- ]?(\d+)[- ](corner[- ])?(?:spaces?|sps?)\b/g,
				(_, a: string | undefined, n: string, b?: string) => `${a || b ? 'corner ' : ''}ch-${n} sp`
			)
			.replace(/\bch(?:ain)?[- ](?=(?:spaces?|sps?)\b)/g, '')
			.replace(/\b(\d+)ch(?= ?(?:$|[,;]))/g, '$1 ch')
			// Where two groups meet with no chain between them.
			.replace(
				/\b(?:(?:the )?(?:next )?(?:spaces?|sp|gap) )?(?:in[- ]?)?between (?:the )?(?:next )?(?:(?:2|two) )?(?:(?:groups?|clusters?|sets?) of \d ?-?[a-z]{2,3}s?|(?:\d[- ]?[a-z]{2,3}[- ])?(?:groups?|clusters?|sets?|shells?))(?: and (?:the )?next (?:group|cluster|set|shell))?\b/g,
				'gap'
			)
			.replace(/\b(?:third|fourth)(?= ch)/g, (w) => (w === 'third' ? '3rd' : '4th'))
			// "sk scs and slsts" is all of them, while "sk dc" is one.
			.replace(
				/\b(?:sk|skip|miss) (?:the )?((?:sc|dc|hdc|tr|htr|dtr|slst|sl st)s)(?: and (?:the )?((?:sc|dc|hdc|tr|htr|dtr|slst|sl st)s))?(?=\s*[,.;*]|$)/g,
				(_, a: string, b?: string) => `sk all ${a.slice(0, -1)}${b ? ` & ${b.slice(0, -1)}` : ''}`
			)
			.replace(/\b(slst|ch|sc|hdc|dc|tr|htr|dtr)s\b/g, '$1')
			.replace(/(\dtog)s\b/g, '$1')
			.replace(/\b(\d+)(?=(?:sc|hdc|dc|tr|htr|dtr)\b)/g, '$1 ')
			// A raised "st" comes off the page as a word of its own.
			.replace(/\b(\d+) (st|nd|rd|th) (?=ch of\b)/g, '$1$2 ')
			.replace(/\binto\b/g, 'in')
			.replace(/\b(?:spaces?|sps)\b/g, 'sp')
			.replace(/\bcorners\b/g, 'corner')
			.replace(/\bin (?:the )?circle\b/g, 'in ring')
			.replace(/[–—]/g, '-')
			.replace(/[×✕]/g, 'x')
			.replace(
				/\b(one|two|three|four|five|six|seven|eight|nine|ten|twice|once)\b/g,
				(w) => NUMBER_WORDS[w]
			)
			.replace(/\b(?:slst|ss)\b/g, 'sl st')
			.replace(/\bjoin (?:the |this |each )?(?:rnd|round)\b/g, 'join')
			.replace(/ to join\b(?: (?:the |this )?(?:rnd|round))?/g, '')
			.replace(/\bstitch(es)?\b(?<!slip stitch)/g, 'st')
			.replace(/\bsts\b/g, 'st')
			.replace(/\((?:inc|dec|sc)[^()]* made\)|\(beg sc\)/g, '')
			.replace(/\bbeginning\b/g, 'beg')
			.replace(/\bst (?=\[)/g, 'st, ')
			.replace(/\b(magic (ring|circle|loop)|mc|mr)\b/g, 'ring')
			.replace(
				/^(?:make |start |begin )?(?:with )?(?:a )?ring with (\d+ [a-z ]+?)\.?$/,
				'$1 in ring'
			)
			.replace(
				new RegExp(`\\b(sc|hdc|dc|tr|htr|dtr|sl st|${TOKENS})(?= (?:next|same)\\b)`, 'g'),
				'$1 in'
			)
			.replace(/\s+/g, ' ')
			.trim()
	);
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
	readonly #special: Special;
	/** What the pattern leaves out that's been taken as usual. */
	assumed?: string;
	constructor(terms: Terms, special: Special) {
		this.#names = STITCH_WORDS[terms];
		this.#special = special;
		this.#st = [TOKENS, ...Object.keys(this.#names).sort((a, b) => b.length - a.length)].join('|');
	}

	stitch(name: string): Stitch {
		return this.#names[name];
	}
	/** A plain stitch, or a bobble or the like. */
	named(name: string): Named {
		return fromToken(name) ?? { stitch: this.stitch(name) };
	}
	/** `asks` is whether the words ask for stitches, rather than count some already made. */
	tidy(text: string, asks = true): string {
		return tidy(
			tokens(text.toLowerCase(), this.#names, this.#special, (what) => {
				if (asks && !this.assumed?.includes(what))
					this.assumed = this.assumed ? `${this.assumed} ${what}` : what;
			})
		);
	}
	into(name: string): Into {
		const { stitch, bunch } = this.named(name);
		return bunch ? { bunch: bunch.kind } : { stitch };
	}

	/** "*a, b*. Repeat *-* 5 times", with "**c**. Repeat **-** 2 times" inside it, as brackets. */
	dashed(text: string): string {
		const times = (n: string, more?: string) => `x ${n}${more ? ' more' : ''}`;
		return text
			.replace(
				/\*\*\s*([^*]+?)[\s,.;]*\*\*[\s,.;]*rep(?:eat)? (?:from )?\*\* ?(?:-|to) ?\*\* (?:a total of )?(\d+) (more )?(?:times|x)\b/g,
				(_, body: string, n: string, more?: string) => `[${body}] ${times(n, more)}`
			)
			.replace(
				/\*\s*([^*]+?)[\s,.;]*\*?[\s,.;]*rep(?:eat)? (?:from )?\* ?(?:-|to) ?\* (?:a total of )?(\d+) (more )?(?:times|x)\b/g,
				(_, body: string, n: string, more?: string) => `[${body}] ${times(n, more)}`
			);
	}

	/** What's named after "in": "next 3 dc", "same st", "next ch-3 sp", "1st ch of ch-2 sp". */
	place(text: string): { into?: Into; same?: boolean; times: number } | undefined {
		const st = this.#st;
		// Back where the round began, once it has come all the way around.
		if (
			/^(?:the )?(?:(?:same|first) (?:corner )?(?:ch-\d+ )?(?:sp|corner) as (?:the )?(?:beg|first|initial)\b.*|(?:beg|first) corner(?: (?:ch-\d+ )?sp)?)$/.test(
				text
			)
		)
			return { into: { space: 'any', back: true }, times: 1 };
		if (
			new RegExp(
				`^(?:the )?same (?:st|place|corner|(?:corner )?(?:ch-\\d+ )?sp|(?:${st})(?:\\dtog)?)$`
			).test(text)
		)
			return { same: true, times: 1 };
		const corner = /^(?:the )?(?:next |any |last )?corner(?: (?:ch-(\d+) )?sp)?$/.exec(text);
		if (corner) return { into: { space: corner[1] ? +corner[1] : 'any', corner: true }, times: 1 };
		if (/^(?:the )?(?:next )?gap$/.test(text)) return { into: { gap: true }, times: 1 };
		const several = /^(?:each of )?(?:the )?next (\d+) (?:ch-(\d+) )?sp$/.exec(text);
		if (several) return { into: { space: several[2] ? +several[2] : 'any' }, times: +several[1] };
		let m =
			/^(?:the )?(?:(\d+)(?:st|nd|rd|th) ch of )?(?:the )?(?:next |any |first )?(?:ch-(\d+) )?sp$/.exec(
				text
			);
		if (m)
			return {
				into: { space: m[2] ? +m[2] : 'any', ...(m[1] && { chain: +m[1] }) },
				times: 1
			};
		m = new RegExp(
			`^(?:each of )?(?:the )?(?:next |first |last )?(?:(\\d+) )?(?:(st|ch)|(${st})(\\dtog)?)$`
		).exec(text);
		if (!m) return undefined;
		return {
			...(m[3] && { into: { ...this.into(m[3]), ...(m[4] && { together: true }) } }),
			...(m[2] === 'ch' && { into: { stitch: 'ch' as const } }),
			times: +(m[1] ?? 1)
		};
	}

	/** "sk next dc2tog", "sk dc2tog and 4 dc", "sk dc2tog and sc in next dc" */
	skips(text: string): Step[] | undefined {
		const all = /^(?:sk|skip|miss) all ([a-z ]+?)(?: & ([a-z ]+))?$/.exec(text);
		if (all)
			return [
				{
					act: {
						stitch: 'skip',
						make: 0,
						over: 1,
						run: [all[1], all[2]].flatMap((s) => (s ? [this.stitch(s)] : []))
					},
					times: 1
				}
			];
		const list = /^(?:sk|skip|miss) (.+)$/.exec(text)?.[1].split(' and ');
		if (!list) return undefined;
		const out: Step[] = [];
		for (const [i, item] of list.entries()) {
			const at = / in |same/.test(item) ? undefined : this.place(item.replace(/^(\d+)$/, '$1 st'));
			if (!at) return i ? [...out, ...this.steps(list.slice(i).join(' and '))] : undefined;
			out.push({
				act: { stitch: 'skip', make: 0, over: 1, ...(at.into && { into: at.into }) },
				times: at.times
			});
		}
		return out;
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
				/^(?:(around|across|to (?:the )?end(?: of (?:rnd|round|row))?)|(?:to|until) (?:the )?last (?:(\d+) )?st|(?:(\d+) (?:more )?times(?: more)?))\s*,?\s*(.*)$/.exec(
					rest
				);
			if (!end) throw new Unread(rest);
			const more = /^\d+ (?:more times|times more)/.test(rest) ? 1 : 0;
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

	clause(text: string): Step[] {
		// "and on the body dc in next dc"
		const c = text
			.replace(/^on the (?!back|front|other|opposite|right|wrong)[a-z]+ (?=\S+ in )/, '')
			.replace(/^(?:work|make) (?=[\d([])/, '');
		// "3 dc in each ch-1 sp to next corner", along one side of a square
		const side =
			/^(.+?),? (?:(?:across |along )?(?:the )?(?:side )?(?:to|until) (?:the )?(?:next )?corner(?: (?:ch-\d+ )?sp)?|(?:across|along) (?:the |each )?(?:next )?side)$/.exec(
				c
			);
		if (side && !/^[([].*[)\]]$/.test(side[1]))
			return [{ group: this.each(side[1]), times: 'to-end', until: 'corner' }];
		if (/ in (?:each|every) (?:corner|gap|(?:ch-\d+ )?sp)\b/.test(c) || /\) in each /.test(c))
			return [{ group: this.each(c.replace(/ (?:around|across|to end)$/, '')), times: 'to-end' }];
		const shared = this.shared(c);
		if (shared) return shared;
		// (a, b) x 6 and [a, b] 6 times
		const group =
			/^[([](.+)[)\]]\s*(?:x\s*(\d+)( more)?|(\d+)\s*(?:x|times)|(around|across|to end|to corner))$/.exec(
				c
			);
		if (group) {
			const [, body, a, more, b, end] = group;
			if (more) return [{ group: this.steps(body), times: +a + 1, more: true }];
			return [
				{
					group: this.steps(body),
					times: a || b ? +(a ?? b) : 'to-end',
					...(end === 'to corner' && { until: 'corner' as const })
				}
			];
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
		// "sl st in next 2 dc and in next ch-2 sp"
		const two =
			/^((?:\d+ )?(?:sl st|\S+)) in (.+?) and (?:in )?((?:the )?(?:next|same|corner)\b.+)$/.exec(c);
		if (two && !c.startsWith('sk'))
			return [`${two[1]} in ${two[2]}`, `${two[1]} in ${two[3]}`].flatMap((s) => this.clause(s));
		const act = this.action(c);
		if (act) return [act];
		const skips = this.skips(c);
		if (skips) return skips;
		const named = new RegExp(`^(?:(\\d+) )?(${this.#st}) in (.+)$`).exec(c);
		const at = named && this.place(named[3]);
		if (at) {
			const [, make, st] = named;
			const { into, same, times } = at;
			const act = { ...this.named(st), over: same ? 0 : 1, ...(into && { into }) };
			return same
				? [{ act: { ...act, make: 1, same }, times: +(make ?? 1) }]
				: [{ act: { ...act, make: +(make ?? 1) }, times }];
		}
		throw new Unread(c);
	}

	/** "3 dc in each ch-1 sp" as what's done in one of them. */
	each(text: string): Step[] {
		return this.clause(text.replace(/ in (?:each|every)(?: of the)? /, ' in next '));
	}

	/** "(3 dc, ch 2, 3 dc) in next ch-2 sp": all of it in one place, or in each of several. */
	shared(c: string): Step[] | undefined {
		const m = /^[([]([^()[\]]+)[)\]] (?:all )?in (.+)$/.exec(c);
		const at = m && this.place(m[2]);
		if (!at) return undefined;
		let started = !!at.same;
		const group = this.steps(m[1]).map((s): Step => {
			if (!('act' in s) || s.times === 'each' || s.act.over > 1 || s.act.into || s.act.same)
				throw new Unread(c);
			if (s.act.stitch === 'skip') throw new Unread(c);
			if (s.act.stitch === 'ch') return s;
			const { stitch, bunch } = s.act;
			const what = { stitch, ...(bunch && { bunch }) };
			const make = s.act.make * s.times;
			if (started) return { act: { ...what, make: 1, over: 0, same: true }, times: make };
			started = true;
			return { act: { ...what, make, over: 1, ...(at.into && { into: at.into }) }, times: 1 };
		});
		if (!started) throw new Unread(c);
		return at.times > 1 ? [{ group, times: at.times }] : group;
	}

	action(c: string): Step | undefined {
		const st = this.#st;
		let m: RegExpExecArray | null;
		const one = `(?:st|ch|sc|dc|hdc|tr|htr|${TOKENS})`;
		const each = `in (?:each|every)(?: ${one}(?: and (?:in )?(?:each )?${one})*)?(?: (?:around|across|to end))?`;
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
		if (new RegExp(`^inc(?:rease)? (?:${each}|around|across)$`).test(c))
			return { act: { stitch: 'sc', make: 2, over: 1 }, times: 'each' };
		if (/^(?:inv(?:isible)? ?)?dec(?:rease)? (?:around|across)$/.test(c))
			return { act: { stitch: 'sc', make: 1, over: 2 }, times: 'each' };
		if (
			(m =
				/^(?:(\d+) )?(?:inv(?:isible)? ?)?dec(?:rease)?s?(?: (\d+))?(?: (?:over|in) (?:the )?next 2 st)?$/.exec(
					c
				))
		)
			return { act: { stitch: 'sc', make: 1, over: 2 }, times: +(m[1] ?? m[2] ?? 1) };
		if (
			(m = new RegExp(
				`^(${st}) ?(\\d+) ?tog(?: (?:(?:over|in) (?:the )?next \\d+ st|beg in (?:the )?next \\S+))?$`
			).exec(c))
		)
			return { act: { ...this.named(m[1]), make: 1, over: +m[2] }, times: 1 };
		// ch 3
		if ((m = /^(?:ch|chain) ?(\d+)$/.exec(c) ?? /^(\d+) ch$/.exec(c)))
			return { act: plain({ stitch: 'ch' }), times: +m[1] };
		// 2 sc in each st around, 2 sc in next st, 2 sc in next 3 st
		if ((m = new RegExp(`^(\\d+) (${st}) ${each}$`).exec(c)))
			return { act: { ...this.named(m[2]), make: +m[1], over: 1 }, times: 'each' };
		if (
			(m = new RegExp(
				`^(\\d+) (${st}) in (?:the )?(?:next|first|last|1) (?:(\\d+) )?(?:st|ch)$`
			).exec(c))
		)
			return { act: { ...this.named(m[2]), make: +m[1], over: 1 }, times: +(m[3] ?? 1) };
		if ((m = new RegExp(`^(?:(\\d+) )?(${st}) in (?:the )?same st$`).exec(c)))
			return {
				act: { ...this.named(m[2]), make: 1, over: 0, same: true },
				times: +(m[1] ?? 1)
			};
		// sc in each st around
		if ((m = new RegExp(`^(?:1 )?(${st}) ${each}$`).exec(c)))
			return { act: plain(this.named(m[1])), times: 'each' };
		if ((m = new RegExp(`^(?:1 )?(${st}) (?:around|across)$`).exec(c)))
			return { act: plain(this.named(m[1])), times: 'each' };
		// sc in next 4 st, sc in first 3 st
		if (
			(m = new RegExp(
				`^(?:1 )?(${st}) in (?:the |each of the )?(?:next|first|last) (?:(\\d+) )?(?:st|ch)$`
			).exec(c))
		)
			return {
				act: { ...plain(this.named(m[1])), ...(/ ch$/.test(c) && { into: { stitch: 'ch' } }) },
				times: +(m[2] ?? 1)
			};
		// 4 sc, sc 4, sc
		if ((m = new RegExp(`^(\\d+) (${st})$`).exec(c)))
			return { act: plain(this.named(m[2])), times: +m[1] };
		if ((m = new RegExp(`^(${st})(?: (\\d+))?$`).exec(c)))
			return { act: plain(this.named(m[1])), times: +(m[2] ?? 1) };
		return undefined;
	}
}

const HEAD =
	/^\s*(rnds?|rounds?|rows?|r)\.?\s*(\d+)(?:\s*(?:-|–|—|to|&|and)\s*(\d+))?(?:\s*\((?:rs|ws|right side|wrong side)\))?(?:\s*[:.)-]\s*|\s+(?=[([*\d]|sc|dc|hdc|inc|dec|ch|sk|sl ?st|rep|with))(.*)$/i;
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
	steps.map((s) =>
		'act' in s ? { ...s, act: { ...s.act, over: 0 } } : { ...s, group: overRing(s.group) }
	);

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

/** One entry of a count that lists several things. */
const ENTRY = String.raw`\d+ (?:(?:sl ?sts?|bobbles?|popcorns?|clusters?|puffs?(?: st(?:itche)?s?)?|[a-z]{2,3})(?:\dtog)?s?|(?:corner )?(?:ch|chain)-\d+(?:s|[ -]?(?:corner )?(?:sps?|spaces?))?)`;
/** "(12 dcs, 6 ch-1 spaces)" at the end of a line, with or without its first bracket. */
const TALLY = new RegExp(
	String.raw`[\s.,;:=–-]*[([]?((?:${ENTRY}\s*(?:[,;+&]|,? and)\s*)+${ENTRY})\s*[)\]][.\s]*((?:fasten off|cut yarn)\b.*)?$`,
	'i'
);

function tallyIn(
	text: string,
	read: Reader
): { at: number; tally: Counted[]; note?: string } | undefined {
	const found = TALLY.exec(text);
	if (!found) return undefined;
	const tally: Counted[] = [];
	for (const item of found[1].split(/\s*(?:[,;+&]|,? and)\s+|\s*[,;+&]\s*/)) {
		const [, n, what] = /^(\d+) (.+)$/.exec(read.tidy(item, false).replace(/\bcorner /, ''))!;
		const space = /^ch-(\d+)/.exec(what);
		const st = /^(.+?)(\dtog)?$/.exec(what)!;
		const named = read.named(st[1]);
		if (space) tally.push({ count: +n, space: +space[1] });
		else if (what === 'st') tally.push({ count: +n, any: true });
		else if (named.bunch) tally.push({ count: +n, bunch: named.bunch.kind });
		else if (named.stitch)
			tally.push({ count: +n, stitch: named.stitch, ...(st[2] && { together: true }) });
		else return undefined;
	}
	return { at: found.index, tally, ...(found[2] && { note: found[2] }) };
}

/** Joining a yarn part way round, as in "Join B with a sl st in any corner sp, ch 3". */
const JOINS_YARN =
	/^(?:(?:with|using) ([a-z]{1,2})[,;]? )?(?:join|attach)\b(?: (?:the |a )?(?:new |next )?(?:(?:yarn|color|colour)\b)?(?: ?([a-z]{1,2})\b(?<!in|to))?)?(?: with (?:a )?sl st)? (?:in|to) ([^,;.]+?)(?: with (?:a )?sl st)?[,;.]\s*(?=ch \d|[([\d]|\S+ in )/;

export function parseLine(
	source: string,
	terms: Terms = 'US',
	special: Special = noSpecial()
): Line {
	const read = new Reader(terms, special);
	const line = readLine(source, read);
	return read.assumed && line.unread === undefined ? { ...line, assumed: read.assumed } : line;
}

function readLine(source: string, read: Reader): Line {
	const head = HEAD.exec(source);
	if (!head) {
		const ring = /^(\d+) ([a-z ]+) in ring$/.exec(read.tidy(source).replace(/\.$/, ''));
		if (ring && read.stitch(ring[2])) {
			const line = blank(source, 'round');
			line.start = 'ring';
			line.steps = overRing(read.steps(`${ring[1]} ${ring[2]}`));
			return line;
		}
		const chain =
			/^\s*(?:(?:base|foundation)(?: (?:chain|ch|ring|round|rnd))?\s*:\s*)?(?:ch|chain)\s*(\d+)\b\.?\s*(.*)$/i.exec(
				source
			);
		if (!chain) {
			const line = blank(source, 'note');
			if (ROWISH.test(source)) line.unread = source;
			return line;
		}
		const line = blank(source, 'chain');
		line.start = 'chain';
		line.steps = [{ act: plain({ stitch: 'ch' }), times: +chain[1] }];
		const rest = chain[2].replace(
			/^[,;.]?\s*(?:and )?join (?:(?:ch|chains?) )?(?:with (?:a )?(?:sl ?st|slip stitch) )?(?:(?:to|in|into) (?:the )?(?:first|beg\w*|1st)(?: (?:ch|chain|st|stitch))?\b|(?=forming|to form|into a ring))[.,;]?\s*/i,
			() => ((line.join = true), '')
		);
		const note = line.join ? rest.replace(REMARK, '').trim() : rest;
		if (note) line.notes.push(note);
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
	const listed = tallyIn(text, read);
	if (listed) {
		line.tally = listed.tally;
		if (listed.note) line.notes.push(listed.note);
		text = text.slice(0, listed.at);
	}
	const joined = /\bjoin\W*(\d+)\s*sts?\b[.,;]?\s*(.*)$/i.exec(text);
	const count =
		joined || listed
			? undefined
			: /\s*(?:[([]\s*(\d+)\s*(?:sts?|stitches|sc|dc|hdc|tr|htr)?(?:\s*total)?\s*[)\]]|(?<!\bch(?:ain)?\s?)[-–—=]+\s*(\d+)\s*(?:sts?|stitches|sc|dc|hdc|tr)?|(?<=\b(?:join|turn|around|across))\s+(\d+)\s*sts?)\s*(?:[,;]?\s*$|\.\s*(.*)$)/i.exec(
					text
				);
	if (joined) {
		line.stated = +joined[1];
		line.join = true;
		if (/[a-z]{3}/i.test(joined[2])) line.notes.push(joined[2]);
		text = text.slice(0, joined.index).replace(/[,;]\s*$/, '');
	} else if (!count && !listed && line.kind === 'round') {
		// Glare often takes the end of a line: "join" and a count that can't be made out.
		text = text.replace(
			/[,;.]\s*(?:join\b(?!\s+(?:with|to|in|into)\b|\W*$)[^,;()[\]]{1,12}|(?:joi|jo|ju|jun|juin|jom|loin|foin)\b[^,;()[\]]{0,12})$/i,
			() => {
				line.join = line.faint = true;
				return '';
			}
		);
	}
	if (!count && !listed && !joined)
		text = text.replace(
			/\.\s+((?:fasten off|cut (?:the )?yarn|weave in)\b.*)$/i,
			(_, note: string) => (line.notes.push(note), '')
		);
	if (count) {
		line.stated = +(count[1] ?? count[2] ?? count[3]);
		if (count[4]) line.notes.push(count[4].trim());
		text = text.slice(0, count.index);
	}
	text = read
		.tidy(text)
		.replace(/\.$/, '')
		// A new sentence is only the next thing to do.
		.replace(/\.\s+(?=[\d([*]|(?:ch|sl st|sc|hdc|dc|tr|htr|dtr)\b)/g, ', ')
		// Turning first and turning last come to the same thing.
		.replace(/^turn[.,;:]?\s+(?:and )?/, () => ((line.turn = true), ''));

	let start = '';
	/** "Make a magic ring. Ch 3, 2 dc": everything goes in it, without saying so again. */
	let inRing = false;
	text = text.replace(
		/^(?:start |make )?(?:a )?ring[,:.]\s*(?=ch \d)/,
		() => ((inRing = true), '')
	);
	text = text.replace(
		JOINS_YARN,
		(all, a: string | undefined, b: string | undefined, at: string) => {
			const code = a ?? b;
			if (!read.place(at) || line.kind !== 'round') return all;
			if (code) line.yarn = { code: code.toUpperCase() };
			start = at;
			return '';
		}
	);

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

	// "replacing final dc in last repeat with a slst in top of initial ch-3"
	text = read
		.dashed(text)
		.replace(
			/[,.;]?\s*replacing (?:the )?(?:final|last) \S+(?: st)? (?:in|of) (?:the )?last rep(?:eat)? with (?:a )?(?:sl st|join)[^,;]*$/,
			() => ((line.join = line.joinsLast = true), '')
		);
	// Slip stitches along to where the round starts are followed by its chain, or go back into that place.
	let travel = '';
	if (line.kind === 'round')
		text = text.replace(
			/^((?:sl st (?:(?:across )?to|in) [^,;.[\]()]+[,;.]\s*(?:and )?)+)(?=ch \d|(?:\d+ )?\S+ in (?:the )?same\b|[[(]?\s*(?:\d+ )?\S+ in (?:the )?(?:next )?(?:ch-\d+ )?sp\b)/,
			(_, moves: string) => ((travel = moves), '')
		);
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
			/[,.;]?\s*(?:and )?(?:join(?: with (?:a )?sl st)?(?: (?:in|to) (?:the )?(?:first|top|beg|initial|\d(?:rd|th) ch|same)[^,.;]*)?|sl st (?:in|to) (?:the )?(?:first|top|beg|initial|\d(?:rd|th) ch)[^,.;]*)(?=$|[,.;])/g,
			() => ((line.join = true), '')
		)
		.replace(/[,.;]?\s*(?:and )?turn(?=$|[,.;])/g, () => ((line.turn = true), ''))
		.replace(
			/^ch (\d+)(?:,| and) (\S+) in (?:the )?next (?:st|\2) \(counts as (?:a |the )?(?:first )?\2 ?(\d) ?tog[^)]*\)[,.;]?\s*/,
			(all, n: string, st: string, over: string) => {
				if (!read.stitch(st)) return all;
				line.steps.push({
					act: { stitch: 'ch', make: 1, over: +over, standsFor: read.stitch(st), chains: +n },
					times: 1
				});
				return '';
			}
		)
		.replace(
			/^ch (\d+) \(counts as (?:the |a )?(?:first |1 )?(\w+)[^)]*\)[,.;]?\s*(?:turn[,.;]?)?/,
			(_, n: string, st: string) => {
				line.steps.push({
					act: { stitch: 'ch', make: 1, over: 1, standsFor: read.stitch(st), chains: +n },
					times: 1
				});
				return '';
			}
		)
		.replace(
			/^ch (\d+)(?: \((?:does not|doesn't)[^)]*\))?[,.;]\s*/,
			(all, n: string, at: number, whole: string) => {
				// "Ch 3, 2 dc in same sp" beside groups of "3 dc": the chain is the third of its own group.
				const own = /^(\d) ([a-z]+)\b(?! ?\d)/.exec(whole.slice(all.length));
				const stitch = own && read.stitch(own[2]);
				if (
					stitch &&
					line.kind === 'round' &&
					!/\(/.test(all) &&
					TALL[stitch] === +n &&
					new RegExp(`\\b${+own[1] + 1} ${own[2]}\\b`).test(whole)
				) {
					line.steps.push({
						act: { stitch: 'ch', make: 1, over: 1, standsFor: stitch, chains: +n },
						times: 1
					});
					return '';
				}
				line.turningChain = +n;
				return '';
			}
		)
		.trim()
		.replace(/^[,.;]\s*/, '');

	try {
		if (start) {
			const [join] = read.steps(`sl st in ${start.replace(/^(?:any|first) /, 'next ')}`);
			if (!('act' in join)) throw new Unread(start);
			line.steps.unshift({ ...join, act: { ...join.act, travel: true, fresh: true } });
		}
		if (travel) {
			line.steps.unshift(
				...moving(
					read.steps(
						// "Sl st to the corner" is as many as it takes, then one into it.
						travel.replace(
							/sl st (?:across )?to (?=(?:the )?(?:next )?(?:corner|(?:corner )?ch-\d+ sp)\b)([^,;.]+)/g,
							'(sl st in next st) to corner, sl st in $1'
						)
					)
				)
			);
		}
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
		if (inRing && !/ in(?: the)? ring\b/.test(text)) text += ' in ring';
		const ring =
			/^(?:start |make )?(?:(?:a )?ring[,:]?\s*)?(.*?)(?: in(?:to)?(?: a| the)? ring)$/.exec(
				text
			) ??
			/^(?:start |make )?(?:a )?ring[,:.]\s*(.*)$/.exec(text) ??
			/^(?:working )?in(?: the)? ring[,:]\s*(.*)$/.exec(text);
		if (ring) {
			line.start = 'ring';
			line.steps = overRing([...line.steps, ...read.steps(ring[1].replace(IN_RING, ''))]);
			return line;
		}
		if (/ in(?: the)? ring\b/.test(text)) {
			// Everything that goes somewhere goes in the ring.
			const rest = text.replace(IN_RING, '');
			if (/ in /.test(rest)) throw new Unread(rest);
			line.start = 'ring';
			line.steps = overRing([...line.steps, ...read.steps(rest)]);
			return line;
		}
		const first =
			/^(\S+(?: st)?) in (?:the )?(\d+)(?:st|nd|rd|th) (?:ch|st) from (?:the )?hook(?:,)?(?: and)?(?: (?:\S+ )?in (?:each|every)(?: \w+)?(?: across| to end)?)?$/.exec(
				text
			);
		if (first) {
			line.start = 'chain';
			line.skipFirst = +first[2] - 1;
			line.steps.push({ act: plain(read.named(first[1])), times: 'each' });
			if (!read.stitch(first[1])) throw new Unread(text);
			return line;
		}
		line.steps.push(...read.steps(text));
	} catch (e) {
		if (!(e instanceof Unread)) throw e;
		line.unread = e.message.replace(new RegExp(TOKENS, 'g'), (t) => t.replace(/\d.*/, ''));
		line.steps = [];
	}
	return line;
}

/** The same steps, only to get to where the round starts. */
const moving = (steps: Step[]): Step[] =>
	steps.map((s) =>
		'act' in s ? { ...s, act: { ...s.act, travel: true } } : { ...s, group: moving(s.group) }
	);

const IN_RING = / in(?: a| the)? ring\b/g;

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

/** Print at the foot of every page, which can fall in the middle of a round. */
export const FOOTER = /^\s*(?:©|\(c\) ).*$/i;
/** A stretch made again, told in a sentence: "Repeat for the second leg, ending on Row 66." */
const AGAIN = /^repeat\b(?!\s*\*|\s+(?:from|rnds?|rounds?|rows?)\b)/i;

/** A bracket still open at the end of a line. */
const unclosed = (s: string) => s.lastIndexOf('(') > s.lastIndexOf(')');
/** A line without the numbers for other sizes. */
const oneSize = (s: string) => s.replace(/(\d)\s*(?:[([{][\d\s,;|/.–-]+[)\]}]\s*)+/g, '$1 ');
/** Ends in the middle of a list of numbers, one for each size. */
const HALF_LIST = /\d\s*[([{][\d\s,;/.–-]*$/;

/** Puts lines that wrapped on the page back together. */
function unwrap(text: string): string[] {
	const rows: string[] = [];
	const all = text.split(/\r?\n/).map((s) => s.trim());
	for (const [i, s] of all.entries()) {
		if (FOOTER.test(s) && all.indexOf(s, i + 1) > 0) continue;
		const last = rows.at(-1);
		if (!s || !last) {
			rows.push(s);
			continue;
		}
		const row = HEAD.test(last);
		const goesOn =
			/^(?:[Rr]ep(?:eat)? \*|[a-z(]|\d+\s*(?:times|x)\b|[-–—]\s*\d)/.test(s) && !/^x?\s*$/.test(s);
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
						unclosed(last) ||
						/^[([]\s*\d+[^)\]]*[)\]]\.?$/.test(s) ||
						!(/[)\].]$/.test(last) || COMPLETE.test(last) || COMPLETE.test(oneSize(last)))
					: (AGAIN.test(last) && /^ending (?:on|with|at|after)\b/i.test(s)) ||
						(goesOn && (last.length > 30 || /^[•*·]/.test(last)) && !/[.!?:]$/.test(last));
		if (joins) rows[rows.length - 1] = `${last} ${s}`;
		else rows.push(s);
	}
	return rows.filter(Boolean);
}

const startsRows = (l: Line) => l.kind === 'round' || l.kind === 'row';

/** Works out which rows a "Repeat for the second leg" covers, and flags it when they don't add up. */
function repeatStretches(lines: readonly Line[], isHeading: (i: number) => boolean) {
	const stretches: { name: string; from: number; to: number }[] = [];
	let last: Line | undefined;
	lines.forEach((line, i) => {
		if (line.kind === 'note' && line.unread === undefined && AGAIN.test(line.source) && last) {
			const words = line.source.toLowerCase();
			const named = stretches.findLast((s) => words.includes(s.name));
			const of = named ?? stretches.at(-1);
			if (!of || !last.to) return;
			const times = +(/\b(\d+) (?:more )?times\b/.exec(tidy(words))?.[1] ?? 1);
			const long = of.to - of.from + 1;
			const next = lines.slice(i + 1).find((l) => startsRows(l) && l.from > 0);
			const said = /\bending (?:on|with|at|after) (?:row|rnd|round) (\d+)/.exec(words)?.[1];
			const to = said ? +said : next && next.from > last.to + 1 ? next.from - 1 : 0;
			if (!to) return;
			if (to - last.to !== long * times) {
				line.unread = line.source;
				return;
			}
			Object.assign(line, {
				kind: last.kind,
				from: last.to + 1,
				to,
				again: true,
				copies: Array.from({ length: long }, (_, k) => of.from + k)
			});
			last = line;
			return;
		}
		if (startsRows(line)) {
			const open = stretches.at(-1);
			if (open && line.from > 0) {
				open.from ||= line.from;
				open.to = line.to;
			}
			last = line;
		} else if (isHeading(i) && lines[i + 1] && startsRows(lines[i + 1]))
			stretches.push({ name: line.source.replace(/:$/, '').toLowerCase(), from: 0, to: 0 });
	});
}

/** Rows that go around from a magic ring and never turn are rounds, whatever the pattern calls them. */
function spiral({ lines }: Part) {
	const rows = lines.filter(startsRows);
	if (rows[0]?.start !== 'ring' || rows.some((l) => l.turn)) return;
	if (!rows.some((l) => l.kind === 'row' && /\b(?:around|join)\b/i.test(l.source))) return;
	for (const l of rows)
		if (l.kind === 'row') {
			l.kind = 'round';
			l.word = 'Row';
		}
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
function aboutIn(rows: readonly { text: string; at: number }[]): Map<number, About> {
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
		if (!starts && !under && !AMOUNT.test(text) && !text.match(YARN)) kind = undefined;
		kind = starts ?? kind;
		// Yarn colors have a list of their own.
		if (!kind || alone || text.match(YARN)) continue;
		out.set(at, { kind, text: text.replace(/^[•*·]\s*/, ''), at });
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
	const about = aboutIn(settled.filter((r) => r.at !== sizes?.at));
	const rows = settled.map((r) => r.text);
	const special = specialIn(rows, STITCH_WORDS[terms]);
	const lines = settled.map((r): Line => {
		const line = parseLine(r.text, terms, special);
		return {
			...line,
			at: r.at,
			...(printed[r.at] !== r.text && { printed: printed[r.at] }),
			...(r.unclear && { unclear: r.unclear }),
			...(r.passed && { passed: r.passed })
		};
	});
	const isHeading = (i: number, sewing = false) =>
		lines[i].kind === 'note' &&
		lines[i].unread === undefined &&
		titled(rows[i]) &&
		!special.at.has(i) &&
		// Among the finishing steps, a short line is more likely half a sentence than a new part.
		(!sewing || rows[i].endsWith(':') || rows[i] === rows[i].toUpperCase());
	repeatStretches(lines, isHeading);
	const parts: Part[] = [];
	const notes: string[] = [];
	const finishing: { text: string; at: number }[] = [];
	let sewing = false;
	const numbered = (l: Line) => l.kind === 'round' || l.kind === 'row';

	lines.forEach((line, i) => {
		const s = rows[i];
		if (line.yarn) line.yarn.colour = colours.get(line.yarn.code);
		if (about.has(line.at!) || line.at === sizes?.at) return;
		if (special.at.has(i) && line.kind === 'note') {
			notes.push(s);
			return;
		}
		const bare = bareOf(s);
		let heading = isHeading(i, sewing);
		if (heading && parts.length) {
			// Rounds that carry on counting past a stray scrap of print are still the same part.
			const before = parts.at(-1)!.lines.findLast(numbered);
			const after = lines.slice(i + 1).find(numbered);
			if (before && after && after.from === before.to + 1) {
				heading = false;
				// A name straight above its rows is a stretch of the same piece.
				if (/^[A-Z]/.test(bare) && lines[i + 1] && startsRows(lines[i + 1])) line.section = true;
			}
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
			parts.push({
				name: /^(?:pattern|instructions|directions|(?:special |pattern )?stitch(?:es)?(?: used)?|abbreviations|notes)$/i.test(
					bare
				)
					? 'Piece'
					: bare,
				lines: [],
				...(of > 1 && { copy: { at: 1, of } })
			});
		} else if (parts.length === 0) parts.push({ name: 'Piece', lines: [line] });
		else parts.at(-1)!.lines.push(line);
	});
	for (const part of parts) {
		if (part.lines.some((l) => l.section) && part.name !== 'Piece') {
			// The first stretch gave the whole piece its name.
			part.lines.unshift({ ...blank(part.name, 'note'), section: true });
			part.name = 'Piece';
		}
		spiral(part);
	}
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
