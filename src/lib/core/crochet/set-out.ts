/**
 * Sets a line out as a list, one thing to do at a time, with repeats boxed. It starts from the
 * words `exact.ts` says and only breaks them up: every word stays, in its order. Brackets and
 * stars become the box. Anything it doesn't recognize is left as it was said.
 */
import { MEANS, sayLine } from './exact.ts';
import { ASIDE, parseLine, type Terms } from './parse.ts';
import type { Bunch, Line, Post, Step, Stitch } from './pattern.ts';
import { STITCH_NAMES } from './stitch-names.ts';

/** What a small picture beside the words shows. */
export type Drawing =
	/** `make` stitches in every `over` below, so many times or all the way along. */
	| {
			of: 'stitches';
			stitch: Stitch;
			bunch?: Bunch;
			post?: Post;
			make: number;
			over: number;
			times: number | 'each';
	  }
	/** So many around a chain space. */
	| { of: 'space'; stitch: Stitch; bunch?: Bunch; count: number }
	| { of: 'ring'; stitch: Stitch; count: number }
	| { of: 'chain' | 'skip'; count: number }
	| { of: 'turn' | 'join' };

export interface Do {
	words: string;
	/** What the words mean, in ours. */
	means?: string;
	/** The designer's own aside, such as what a chain counts as. */
	aside?: string;
	drawing?: Drawing;
	/** A repeat inside a repeat, so many times over. `words` is then how many. */
	inside?: Do[];
}
export type Block =
	| { kind: 'do'; list: Do[] }
	/** `times` is "6 times", or "Repeat to end". */
	| { kind: 'repeat'; list: Do[]; times: string }
	/** Advice, unless `is` says it's which rounds the line is for, or how many stitches it makes. */
	| { kind: 'say'; words: string; is?: 'which' | 'total' };

const upper = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const TURN = /^(?:and )?turn your work$/i;

/** Splits where `at` matches, but never inside brackets. */
function split(text: string, at: RegExp): string[] {
	const out: string[] = [];
	let depth = 0;
	let from = 0;
	for (let i = 0; i < text.length; i++) {
		if ('(['.includes(text[i])) depth++;
		else if (')]'.includes(text[i])) depth--;
		else if (depth === 0) {
			const gap = at.exec(text.slice(i));
			if (!gap) continue;
			out.push(text.slice(from, i));
			from = i + gap[0].length;
			i = from - 1;
		}
	}
	out.push(text.slice(from));
	return out.map((s) => s.trim()).filter(Boolean);
}
const sentences = (text: string) => split(text, /^\.(?:\s+(?=[A-Z\d([*])|$)/);
const clauses = (text: string) =>
	split(text.replace(/[.,;]\s*$/, ''), /^[,;]\s+/).flatMap((c) => {
		// "Skip 1 and single crochet in the next stitch" is two things to do.
		const two = /^(skip .+?) (and (?:single|half double|double|treble) crochet in .+)$/i.exec(c);
		return two ? [two[1], two[2]] : [c];
	});

/** Stitches that share one place are drawn coming out of it, not one in each. */
function together(d: Do, place: string): Do {
	if (d.drawing?.of !== 'stitches' || d.drawing.times === 'each') return d;
	const { stitch, bunch, post, make, times } = d.drawing;
	const what = { stitch, ...(bunch && { bunch }) };
	return {
		...d,
		drawing: /space|corner/i.test(place)
			? { of: 'space', ...what, count: make * times }
			: { of: 'stitches', ...what, ...(post && { post }), make: make * times, over: 1, times: 1 }
	};
}

/** The words inside one pair of brackets, when that pair holds all of them. */
function unwrapped(text: string): string | undefined {
	if (!/^[([].*[)\]]$/.test(text)) return undefined;
	let depth = 0;
	for (let i = 0; i < text.length; i++) {
		if ('(['.includes(text[i])) depth++;
		if (')]'.includes(text[i])) depth--;
		if (depth === 0) return i === text.length - 1 ? text.slice(1, -1) : undefined;
	}
	return undefined;
}

/** Read back by the same parser as the pattern, so a picture is never a guess. */
function drawingOf(words: string): Drawing | undefined {
	if (TURN.test(words)) return { of: 'turn' };
	if (/^(?:and )?join\b/i.test(words)) return { of: 'join' };
	const text = words
		.replace(/^(?:and|then) /i, '')
		.replace(/\b(crochet|chain|slip stitch|increase|decrease)(?:e?s)\b/gi, '$1')
		.replace(/^skip the /i, 'skip ')
		.replace(/\bin the 2nd chain from the hook and in each chain across$/i, 'in each stitch')
		.replace(/\bin the 2nd chain from the hook$/i, 'in the next stitch')
		.replace(/\b(\d+) stitches together\b/i, '$1 tog')
		.replace(/(?<=\bin .*)(?<!\b(?:back|front) )\b(?:chains?|loops?)\b/gi, 'stitch');
	const chain = /^chain (\d+)$/i.exec(text);
	if (chain) return { of: 'chain', count: +chain[1] };
	const line = parseLine(`Round 1: ${text}`);
	const [step] = line.steps;
	if (line.unread !== undefined || line.join || line.turn || line.notes.length) return undefined;
	if (line.steps.length !== 1 || !('act' in step) || step.act.same) return undefined;
	const { stitch, bunch, post, make, over, into, by } = step.act;
	if (by) return undefined;
	const { times } = step;
	if (into && 'gap' in into) return undefined;
	if (into && 'space' in into)
		return stitch === 'skip' || into.chain || times !== 1
			? undefined
			: { of: 'space', stitch, ...(bunch && { bunch }), count: make };
	if (stitch === 'skip') return times === 'each' ? undefined : { of: 'skip', count: times };
	if (stitch === 'ch') return times === 'each' ? undefined : { of: 'chain', count: times };
	if (line.start === 'ring')
		return times === 'each' ? undefined : { of: 'ring', stitch, count: make * times };
	return {
		of: 'stitches',
		stitch,
		...(bunch && { bunch }),
		...(post && { post }),
		make,
		over,
		times
	};
}

function toDo(clause: string): Do {
	const again = /^(.+) (\d+ (?:more )?times)$/i.exec(clause);
	const list = again && unwrapped(again[1]);
	if (list) return { words: again[2], inside: clauses(list).map(toDo) };
	// "(3 double crochets, chain 2, 3 double crochets) in the next chain-2 space"
	const place = /^((?:and )?[([].+[)\]]) ((?:all )?in(?:to)? .+)$/i.exec(clause);
	const shared = place && unwrapped(place[1].replace(/^and /i, ''));
	if (shared)
		return {
			words: upper(place[2]),
			inside: clauses(shared).map((c) => together(toDo(c), place[2]))
		};
	let words = clause;
	let means: string | undefined;
	let aside: string | undefined;
	const meant = MEANS.exec(words);
	if (meant) {
		words = words.replace(meant[0], '');
		means = meant[1];
	}
	const counts = /^(.+) \(((?:counts as|does not|doesn't) [^()]+)\)$/i.exec(words);
	if (counts) [, words, aside] = counts;
	const remark = !aside && ASIDE.exec(words);
	if (remark) [, words, aside] = remark;
	const drawing = drawingOf(words);
	return {
		words: upper(words),
		...(means && { means }),
		...(aside && { aside: upper(aside) }),
		...(drawing && { drawing })
	};
}

/** The things to do in some words, with "(a, b) 6 times" as a repeat. */
function blocksIn(text: string): Block[] {
	const out: Block[] = [];
	for (const clause of clauses(text)) {
		const again =
			/^(.+?),? ((?:repeat )?(?:\d+ (?:more )?times|twice|(?:(?:around|across) )?to (?:the )?(?:end|last)\b.*|around|across))$/i.exec(
				clause
			);
		const inside = again && unwrapped(again[1]);
		if (again && (inside || / times$/i.test(again[2])))
			out.push({
				kind: 'repeat',
				list: clauses(inside ?? again[1]).map(toDo),
				times: upper(again[2])
			});
		else {
			const last = out.at(-1);
			if (last?.kind === 'do') last.list.push(toDo(clause));
			else out.push({ kind: 'do', list: [toDo(clause)] });
		}
	}
	return out;
}

/** "*a, b; repeat from * to end, turn" */
const STAR =
	/^([^*]*)\*\s*([^*]+?)\*?[;,.]?\s+repeat (?:from )?\*(?: to \*)?,? ((?:around|across|to|until|\d+)\b[^,;.]*)[,;.]?\s*([^*]*)$/i;

/** "**a, b**. Repeat from ** to ** 2 times" */
const INNER =
	/\*\*\s*([^*]+?)[\s,.;]*\*\*[\s,.;]*repeat (?:from )?\*\* to \*\* (?:a total of )?(\d+ (?:more )?times)/gi;
/** The same with single stars, whose closing one is often left out. */
const OUTER =
	/^([^*]*)\*\s*([^*]+?)[\s,.;]*\*?[\s,.;]*repeat (?:from )?\* to \* ((?:a total of )?\d+ (?:more )?times)[,;.]?\s*([^*]*)$/i;

/** "*a, b* 6 times" is only another way to write "(a, b) 6 times". */
const PAIR =
	/(?<!\*)\*(?!\s*to \*)\s*((?:(?!\brepeat from)[^*])+?)[,;]?\s*\*,? ((?:repeat )?(?:\d+ times|(?:(?:around|across) )?to (?:the )?(?:end|last)|around|across))\b/gi;
/** "a, b, repeat 6 times" with nothing to mark where the repeat starts. */
const WHOLE =
	/^(chain \d+(?: \([^()]*\))?(?:, turn your work)?[,.] )?((?:[^*()[\].]|\((?=2 )[^()]*\))+?)[,;]? (repeat (?:\d+ times|around|across|to (?:the )?end)[^,;.]*)(?:[,;.] (.+)|[.])?$/i;

function setOutWords(whole: string): Block[] {
	const text = whole.replace(INNER, '($1) $2').replace(PAIR, '($1) $2');
	const plain = WHOLE.exec(text);
	if (plain) {
		const [, before, body, times, rest] = plain;
		return [
			...(before ? setOutWords(before) : []),
			{ kind: 'repeat', list: clauses(body).map(toDo), times: upper(times) },
			...(rest ? setOutWords(rest) : [])
		];
	}
	const outer = OUTER.exec(text);
	if (outer) {
		const [, before, body, times, rest] = outer;
		return [
			...setOutWords(before),
			{
				kind: 'repeat',
				list: clauses(body).map(toDo),
				times: / more /.test(times) ? `Repeat ${times}` : upper(times)
			},
			...setOutWords(rest)
		];
	}
	const star = STAR.exec(text);
	if (star) {
		const [, before, body, end, rest] = star;
		return [
			...setOutWords(before),
			{ kind: 'repeat', list: clauses(body).map(toDo), times: `Repeat ${end}` },
			...setOutWords(rest)
		];
	}
	return sentences(text).flatMap((s): Block[] => {
		const blocks = blocksIn(s);
		const known = blocks.some(
			(b) => b.kind === 'repeat' || (b.kind === 'do' && b.list.some((d) => d.drawing || d.inside))
		);
		// Advice such as "Fasten off, leaving a long tail" reads best as the sentence it is.
		return known ? blocks : [{ kind: 'say', words: /[.!?]$/.test(s) ? upper(s) : `${upper(s)}.` }];
	});
}

/** Each bobble or the like in a line, and what its parts are. */
function bunchesIn(steps: readonly Step[], found = new Map<Bunch['kind'], Required<BunchOf>>()) {
	for (const s of steps)
		if ('group' in s) bunchesIn(s.group, found);
		else if (s.act.bunch && s.act.stitch !== 'skip')
			found.set(s.act.bunch.kind, { bunch: s.act.bunch, stitch: s.act.stitch });
	return found;
}
interface BunchOf {
	bunch: Bunch;
	stitch: Stitch;
}
/** Says what goes into a bobble or the like, once in each line, in the size this pattern means. */
function explain(list: readonly Do[], of: ReturnType<typeof bunchesIn>, said: Set<string>): Do[] {
	return list.map((d): Do => {
		if (d.inside) return { ...d, inside: explain(d.inside, of, said) };
		const { drawing } = d;
		if (!drawing || !('bunch' in drawing) || !drawing.bunch) return d;
		const { kind } = drawing.bunch;
		// One with its size in its name is that size, whatever the others are.
		const { bunch, stitch } = (!/\d-/.test(d.words) && of.get(kind)) || (drawing as BunchOf);
		const means = `${bunch.of} ${STITCH_NAMES[stitch][1]} in one place, ${kind === 'popcorn' ? 'folded' : 'drawn together'} into 1 stitch`;
		const known = said.has(means);
		said.add(means);
		return { ...d, ...(!known && { means }), drawing: { ...drawing, bunch, stitch } };
	});
}

const LOOP = {
	back: 'Push the hook under only the half of the V that is farther from you',
	front: 'Push the hook under only the half of the V that is nearer to you'
};
/** Says which loop is which, once in each line that asks for only one of them. */
function showLoops(list: readonly Do[], said: Set<string>): Do[] {
	return list.map((d): Do => {
		if (d.inside) return { ...d, inside: showLoops(d.inside, said) };
		const which = /\b(back|front) loops?\b/i.exec(d.words)?.[1].toLowerCase();
		const means = which && LOOP[which as keyof typeof LOOP];
		if (!means || d.means || said.has(means)) return d;
		said.add(means);
		return { ...d, means };
	});
}

const POSTS = {
	front: 'Go behind the upright part of the stitch below, so it sits in front of your hook',
	back: 'Go in front of the upright part of the stitch below, so it sits behind your hook'
};
/** Says where the hook goes for a post stitch, once in each line for each side. */
function showPosts(list: readonly Do[], said: Set<string>): Do[] {
	return list.map((d): Do => {
		if (d.inside) return { ...d, inside: showPosts(d.inside, said) };
		const which = /\b(front|back) post\b/i.exec(d.words)?.[1].toLowerCase();
		const means = which && POSTS[which as Post];
		if (!means || d.means || said.has(means)) return d;
		said.add(means);
		return { ...d, means };
	});
}

/** One line of the pattern, set out. Its "Round 3" is left for the heading, unless it covers several. */
export function setOut(line: Line, terms: Terms = 'US'): Block[] {
	const whole = sayLine(line, terms);
	if (line.unread !== undefined || line.section || line.again)
		return [{ kind: 'say', words: whole }];
	const head = /^((?:Rounds?|Rows?) \d+(?: (?:to|and) \d+)?(?: \([^)]*\))?)[:.)-]?\s+/i.exec(whole);
	const lead = head && line.kind !== 'note' && /\(| (?:to|and) /.test(head[1]) ? head[1] : '';
	const body = head ? whole.slice(head[0].length) : whole;
	const bunches = bunchesIn(line.steps);
	const said = new Set<string>();
	const total = /(?:^|\. )(That makes \d+ [^.]*)\.(?:\s|$)/.exec(body);
	const work = total ? body.slice(0, total.index) : body;
	const after = total ? body.slice(total.index + total[0].length) : '';
	return [
		...(lead ? [{ kind: 'say', words: lead, is: 'which' } as const] : []),
		...setOutWords(work).map((b) =>
			b.kind === 'say'
				? b
				: { ...b, list: showPosts(showLoops(explain(b.list, bunches, said), said), said) }
		),
		...(total ? [{ kind: 'say', words: total[1], is: 'total' } as const] : []),
		...sentences(after).map((words) => ({ kind: 'say', words: `${words}.` }) as const)
	];
}

/** Whether the words already give the number of stitches. */
export const saysTotal = (blocks: readonly Block[]) =>
	blocks.some((b) => b.kind === 'say' && b.is === 'total');

/** Several things to do as one run of words, for a list where each line has to stay short. */
export const inOneRun = (list: readonly Do[]): string =>
	list
		.map((d, i) => {
			if (d.inside) return `(${inOneRun(d.inside)}) ${d.words}`;
			const words = i ? d.words.replace(/^[A-Z](?=[a-z ])/, (c) => c.toLowerCase()) : d.words;
			return d.aside ? `${words} (${d.aside.charAt(0).toLowerCase()}${d.aside.slice(1)})` : words;
		})
		.join(', ');
