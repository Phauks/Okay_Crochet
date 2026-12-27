/**
 * Says a printed line in whole words. It works from the designer's own words, in their order, and
 * only ever spells them out, so nothing they wrote can be left out, merged or summed up.
 */
import { BUNCH_NAMES, BUNCH_SHORT } from './bunch.ts';
import { STITCH_WORDS, type Terms } from './parse.ts';
import type { Line, Stitch } from './pattern.ts';
import { STITCH_NAMES } from './stitch-names.ts';

const upper = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const INC = '(2 single crochets in 1 stitch)';
/** Either of those, or an increase in another stitch. */
export const MEANS = / \((2 [a-z ]+ in 1 stitch|2 stitches worked together into 1)\)/;
export const DEC = '(2 stitches worked together into 1)';

/** Every abbreviation spelled out, wherever it is in a sentence. */
function sayWords(text: string, terms: Terms = 'US', hints = true): string {
	const words = STITCH_WORDS[terms];
	const names = Object.keys(words)
		.sort((a, b) => b.length - a.length)
		.map(escape)
		.join('|');
	const name = (w: string): Stitch => words[w.toLowerCase()];
	/** What an increase or a decrease is, said once in each line. */
	const said = new Set<string>();
	const hint = (what: string) => (!hints || said.has(what) ? '' : (said.add(what), ` ${what}`));

	const postOf = (_: string, n: string, side: string) =>
		`${/f/i.test(side) ? 'front' : 'back'} post ${n}`;

	return (
		text
			.replace(/\s+/g, ' ')
			.trim()
			.replace(/\bslst(s?)\b/gi, 'sl st$1')
			.replace(/\bea\b/gi, 'each')
			.replace(/\b(ch)(\d+)\b(?!-)/gi, '$1 $2')
			.replace(/\b(ch-\d+)-(sps?|spaces?)\b/gi, '$1 $2')
			.replace(
				/\b(\d+) (sc|hdc|dc|tr|htr|dtr)(?= (?:bobble|puff|popcorn|cluster|bo|pc|ps|cl)s?\b)/gi,
				'$1-$2'
			)
			// Post stitches first, as two words, so the stitch in them is spelled out like any other.
			.replace(new RegExp(`\\braised (${names}) (front|back)\\b`, 'gi'), '$2 post $1')
			.replace(new RegExp(`\\br(${names})([fb])\\b`, 'gi'), postOf)
			.replace(new RegExp(`\\b(${names})/r([fb])\\b`, 'gi'), postOf)
			.replace(
				new RegExp(`(?<![a-z])([fb])p[- ]?(${names})(?=(?:\\d ?tog|s)?\\b)`, 'gi'),
				(_, w, n) => postOf(_, n, w)
			)
			.replace(/\b(front|back)-post\b/gi, '$1 post')
			// In advice these could be short for anything.
			.replace(
				hints ? /(?:\b(\d+) )?\b(bo|mb|pc|ps|cl)(s?)\b(?!-)/gi : /$^/,
				(_, n: string | undefined, w: string, s: string) => {
					const [one, many] = BUNCH_NAMES[BUNCH_SHORT[w.toLowerCase()]];
					return `${n ? `${n} ` : ''}${s || (n && +n > 1) ? many : one}`;
				}
			)
			.replace(/\bpuff(?! ?st)(s?)\b/gi, 'puff stitch')
			.replace(new RegExp(`\\b(\\d+)(?=(?:${names})s?\\b)`, 'gi'), '$1 ')
			.replace(/ ([:,;.])(?= |$)/g, '$1')
			.replace(/,(?: ?,)+/g, ',')
			.replace(/\b(\d+) (st|nd|rd|th)(?= (?:ch|chain)\b)/gi, '$1$2')
			// "ch-3" names something already made, so it isn't "chain 3".
			.replace(/\bch-(\d+)(s?)\b/gi, 'chain-$1$2')
			.replace(/\*\* ?- ?\*\*/g, 'from ** to **')
			.replace(/\* ?- ?\*/g, 'from * to *')
			// A decrease already made is one stitch, while "dc2tog" on its own is something to do.
			.replace(
				new RegExp(
					`\\b((?:sk|skip|miss|next|initial|final|last|same|of|as|a|\\d+|two) (?:the )?)(${names}) ?(\\d+) ?tog(s?)\\b`,
					'gi'
				),
				(all, w: string, st: string, n: string, s: string) =>
					/^(?:in|of) /i.test(w)
						? all
						: `${/^as /i.test(w) ? `${w}a ` : w}${STITCH_NAMES[name(st)][0]} ${n}-together${s || (/^(?:\d+|two) /i.test(w) && !/^1 /.test(w)) ? ' stitches' : ' stitch'}`
			)
			// A bar of yarn colours is printed with gaps where the full stops would be.
			.replace(/\byarn (?=[A-Z]{1,2} ?=|Small )/g, 'yarn. ')
			.replace(
				/\b(rnd|round|row)s?\.? (\d+)(?: ?([-–—]|and\b|to\b|through\b|thru\b|&) ?(\d+))?/gi,
				(_, w: string, a: string, to?: string, b?: string) => {
					const word = /^row/i.test(w) ? 'Row' : 'Round';
					return b ? `${word}s ${a} ${/and|&/i.test(to!) ? 'and' : 'to'} ${b}` : `${word} ${a}`;
				}
			)
			.replace(/\brnd(s?)\b/gi, 'round$1')
			.replace(/\bRS\b/g, 'right side')
			.replace(/\bWS\b/g, 'wrong side')
			.replace(
				new RegExp(
					`(?:\\b(\\d+) )?\\b((?:front|back) post )?(${names})(?!-\\d| \\d+-together)(?: ?(\\d+) ?tog\\b|(e?s)?\\b(?: (\\d+)\\b(?! ?(?:x|times|rnds?|rounds?|rows?)\\b))?)`,
					'gi'
				),
				(
					_,
					before: string | undefined,
					post: string | undefined,
					st: string,
					tog?: string,
					s = '',
					after?: string
				) => {
					const [one, many] = STITCH_NAMES[name(st)].map((n) => (post ?? '') + n);
					if (tog) return `${before ? `${before} ` : ''}${one} ${tog} stitches together`;
					if (after && name(st) === 'ch') return `${before ? `${before} ` : ''}${one} ${after}`;
					const n = before ?? after;
					if (n) return `${n} ${+n === 1 ? one : many}`;
					return s ? many : one;
				}
			)
			.replace(
				/(?:\b(\d+) ?)?(?:\b((?:half )?(?:double|single|treble) crochet)[ -])?(?:\b(inv(?:isible)?) ?)?(?:\b|(?<=\binv)|(?<=\d))(inc|dec)(?:rease)?s?\b(?: (\d+)\b(?! ?(?:x|times)\b))?( made)?/gi,
				(
					_,
					before: string | undefined,
					stitch: string | undefined,
					inv: string | undefined,
					w: string,
					after?: string,
					made?: string
				) => {
					const what = /^inc/i.test(w) ? 'increase' : 'decrease';
					const kind = `${inv ? 'invisible ' : ''}${stitch ? `${stitch} ` : ''}${what}`;
					if (made) return `${before ? `${before} ` : ''}${kind} made`;
					const n = before ?? after;
					const tell = hint(
						what === 'decrease' ? DEC : stitch ? `(2 ${stitch.toLowerCase()}s in 1 stitch)` : INC
					);
					return `${n ? `${n} ` : ''}${kind}${n && +n > 1 ? 's' : ''}${tell}`;
				}
			)
			.replace(/(?:\b(\d+) )?(?<!slip )\bsts?\b/gi, (all, n?: string) =>
				n ? `${n} ${+n === 1 ? 'stitch' : 'stitches'}` : /s$/i.test(all) ? 'stitches' : 'stitch'
			)
			.replace(/\bbeg\b/gi, 'beginning')
			.replace(/\brem\b/gi, 'remaining')
			.replace(/\brep\b/gi, 'repeat')
			.replace(/\bcont\b/gi, 'continue')
			.replace(/\bsk\b/gi, 'skip')
			.replace(/\byo\b/gi, 'yarn over')
			.replace(/\btog\b/gi, 'together')
			.replace(/\bsp(s?)\b/gi, 'space$1')
			.replace(/\(([BF]LO)\)/gi, '(in $1)')
			.replace(/\b(?:the )?(B|F)LO\b(?: only\b)?/gi, (_, w: string) =>
				/b/i.test(w) ? 'the back loops only' : 'the front loops only'
			)
			.replace(/\bPM\b/g, 'place a marker')
			.replace(/\binv ?(?=decrease)/gi, 'invisible ')
			.replace(/\bF\.?O\b/g, 'fasten off')
			.replace(/\bin (?:an? )?(?:MR|MC|magic (?:ring|circle|loop))\b/gi, 'in a magic ring')
			.replace(/\b(?:MR)\b/g, 'magic ring')
			.replace(/\bin (ring|circle)\b/gi, 'in the $1')
			// The small words that patterns leave out to save room.
			.replace(/\b(crochets?|slip stitch(?:es)?) (?=(?:next|same)\b)/gi, '$1 in ')
			.replace(/\b(in|into) (?=(?:\d+(?:st|nd|rd|th) chain of )?chain-\d+ space)/gi, '$1 the ')
			.replace(/\bof (?=chain-\d+ space)/gi, 'of the ')
			.replace(/\b(in|to) (?=(?:top|initial)\b)/gi, '$1 the ')
			.replace(/\bof initial\b/gi, 'of the initial')
			.replace(/\bskip (?=(?:[a-z]+ ){1,3}\d+-together stitch\b)/gi, 'skip the ')
			.replace(/\breplacing (?=(?:final|last)\b)/gi, 'replacing the ')
			.replace(/\bcounts as (?=(?:single|half|double|treble|slip))/gi, 'counts as a ')
			.replace(
				/\b(in|and|over|skip|to|around) (?:the )?(next|last|first) (\d+) (stitches|chains|loops|(?:[a-z]+ ){1,2}crochets)\b/gi,
				(all, w: string, which: string, n: string, of: string, at: number, whole: string) =>
					/^(?:in|and|around)$/i.test(w) &&
					!/(?:together|decrease)[^,;[\]]*$/.test(whole.slice(0, at))
						? `${w} each of the ${which} ${n} ${of}`
						: `${w} the ${which} ${n} ${of}`
			)
			.replace(
				/\b(in|over|skip|to|into|around|of) (next|last|first|remaining|same|opposite|corner)\b/gi,
				'$1 the $2'
			)
			.replace(/\b(in|to|of|on|into) (beginning|opposite|\d+(?:st|nd|rd|th))\b/gi, '$1 the $2')
			.replace(/\baround post of\b/gi, 'around the post of')
			.replace(/\bfrom hook\b/gi, 'from the hook')
			.replace(/\bwith slip stitch\b/gi, 'with a slip stitch')
	);
}

/** Advice and finishing steps in whole words. */
export const sayNote = (text: string, terms?: Terms) => sentences(sayWords(text, terms, false));

/** A count that lists each kind of stitch, once it's in whole words. */
const LISTED = /[,;.]? ?[([]?(\d+ [a-z][\w -]*(?:(?:,| \+|,? and) \d+ [a-z][\w -]*)+)[)\]]\.?$/i;

const WORD = '(?:rnds?|rounds?|rows?|r)\\.? ?';
/** The line's own number in the one way the rest of this expects: "Rnds 4-6: ", "Rnd 1: ". */
function numbered({ source: printed, from, to, kind, numbered: bare }: Line): string {
	if (!from) return printed;
	// "Rnd 2 dc in": the number runs into the first thing to do.
	const source = printed.replace(
		/^(\s*(?:rnd|round|row)\.? ?\d+) (?=[[*]|\([^)]*\d|[a-z])(?!to\b|and\b|thr)/i,
		'$1: '
	);
	if (bare)
		return source.replace(
			/^\s*(\d+)( ?[-–—] ?\d+| to \d+)?\s*[.):]\s*/i,
			`${kind === 'round' ? 'Rnd' : 'Row'}${to > from ? 's' : ''} $1$2: `
		);
	if (to === from)
		return source.replace(new RegExp(`^(\\s*${WORD}\\d+) [-–—] (?=\\d)`, 'i'), '$1: ');
	return source.replace(
		new RegExp(
			`^\\s*(${WORD})(\\d+)( ?(?:-|–|—|to|through|thru|and|&) ?)(?:${WORD})?(\\d+)( [-–—](?= ))?`,
			'i'
		),
		(_, word: string, a: string, gap: string, b: string, dash?: string) =>
			`${/^r\W*$/i.test(word) ? 'Rnds ' : word}${a}${gap}${b}${dash ? ':' : ''}`
	);
}

/** One line of the pattern in whole words. */
export function sayLine(line: Line, terms: Terms = 'US'): string {
	if (line.section) return line.source.replace(/:$/, '');
	const from = numbered(line);
	if (line.kind === 'note' || line.kind === 'chain') return sayNote(from, terms);
	const several = line.to > line.from ? ' in each one' : '';
	const { tally } = line;
	// "R1 ch 3": the number runs into the first thing to do.
	const source = from
		.replace(/^\s*R ?(\d+)(?: ?[:.)-])? +(?=\S)/i, 'Rnd $1: ')
		.replace(/^\s*R ?(\d+ ?[-–—] ?\d+)(?: ?[:.)])? +(?=\S)/i, 'Rnds $1: ')
		// "BLO 18 sc" leaves out that it's "in" them.
		.replace(/^([^:.)]*[:.)]\s*)[([]?([BF]LO)\b[)\]]?[:,]?\s+(?=\S)/i, '$1in $2, ');
	const said = sayWords(source, terms)
		.replace(/^r (\d+)/i, 'Round $1')
		.replace(/([)\]\w*]) ?[x×] ?(\d+)(?: times)?\b/gi, '$1 $2 times')
		.replace(/([)\]*]) ?(\d+) ?x\b/gi, '$1 $2 times')
		.replace(/\b(\d+) ?[x×] ?(?=[a-z([])/gi, '$1 times ')
		.replace(/^([^*]*[)\]\w]) ?\* ?(\d+)\b(?! \w+ in)(?=[^*]*$)/, '$1 $2 times')
		.replace(tally ? LISTED : /$^/, (_, all: string) => `. That makes ${all}${several}`)
		.replace(
			tally
				? /$^/
				: /[,;.]? ?[([{<](?:has )?(\d+)(?: ([a-z ]+?))?(?: total)?[)\]}>](?=\s*(?:\.|$))/i,
			count
		)
		.replace(tally ? /$^/ : /(?<=\b(?:around|across|end))\. (\d+) ([a-z ]+?)\.?$/i, count)
		.replace(tally ? /$^/ : /[,;.]? ?(?<!chain)[-–—=]+ ?(\d+)(?: ([a-z ]+?))?\.?$/i, count)
		.replace(
			/(?<!\b(?:to|not|don't) )\bjoin(?= ?(?:[,;.]|$))/gi,
			line.kind === 'round'
				? 'join with a slip stitch to the first stitch'
				: 'join with a slip stitch'
		)
		.replace(/(^|[,;.:] )turn(?= ?(?:[,;.]|$))/gi, '$1turn your work');
	function count(_: string, n: string, of?: string) {
		return `. That makes ${n} ${of ?? (n === '1' ? 'stitch' : 'stitches')}${several}`;
	}
	const { yarn } = line;
	const named =
		yarn?.colour && yarn.colour !== yarn.code
			? said.replace(new RegExp(`\\b${escape(yarn.code)}\\b`), `${yarn.colour} yarn (${yarn.code})`)
			: said;
	const faint = line.faint
		? ' The printed count is too faint to read, but the next round agrees with this one.'
		: '';
	return sentences(named) + faint;
}

const sentences = (s: string) =>
	upper(s)
		.replace(/([.:!?] )(?!https?:)([a-z])/g, (_, gap: string, c: string) => gap + c.toUpperCase())
		.replace(/\.\.+$/, '.')
		.replace(/([^.!?:)])$/, '$1.');
