/**
 * Sets a line out as a list, one thing to do at a time, with repeats boxed. It starts from the
 * words `exact.ts` says and only breaks them up: every word stays, in its order. Brackets and
 * stars become the box. Anything it doesn't recognize is left as it was said.
 */
import { DEC, INC, sayLine } from './exact.ts';
import { parseLine, type Terms } from './parse.ts';
import type { Line, Stitch } from './pattern.ts';

/** What a small picture beside the words shows. */
export type Drawing =
	/** `make` stitches in every `over` below, so many times or all the way along. */
	| { of: 'stitches'; stitch: Stitch; make: number; over: number; times: number | 'each' }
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
const clauses = (text: string) => split(text.replace(/[.,;]\s*$/, ''), /^[,;]\s+/);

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
		.replace(/(?<=\bin .*)\b(?:chains?|loops?)\b/gi, 'stitch');
	const chain = /^chain (\d+)$/i.exec(text);
	if (chain) return { of: 'chain', count: +chain[1] };
	const line = parseLine(`Round 1: ${text}`);
	const [step] = line.steps;
	if (line.unread !== undefined || line.join || line.turn || line.notes.length) return undefined;
	if (line.steps.length !== 1 || !('act' in step) || step.act.same) return undefined;
	const { stitch, make, over } = step.act;
	const { times } = step;
	if (stitch === 'skip') return times === 'each' ? undefined : { of: 'skip', count: times };
	if (stitch === 'ch') return times === 'each' ? undefined : { of: 'chain', count: times };
	if (line.start === 'ring')
		return times === 'each' ? undefined : { of: 'ring', stitch, count: make * times };
	return { of: 'stitches', stitch, make, over, times };
}

function toDo(clause: string): Do {
	let words = clause;
	let means: string | undefined;
	let aside: string | undefined;
	for (const what of [INC, DEC])
		if (words.includes(what)) {
			words = words.replace(` ${what}`, '');
			means = what.slice(1, -1);
		}
	const counts = /^(.+) \(((?:counts as|does not|doesn't) [^()]+)\)$/i.exec(words);
	if (counts) [, words, aside] = counts;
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
		const again = /^(.+) (\d+ (?:more )?times|around|across|to end)$/i.exec(clause);
		const inside = again && unwrapped(again[1]);
		if (again && (inside || / times$/i.test(again[2])))
			out.push({
				kind: 'repeat',
				list: clauses(inside ?? again[1]).map(toDo),
				times: inside && !/ times$/i.test(again[2]) ? upper(again[2]) : again[2]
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

function setOutWords(text: string): Block[] {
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
			(b) => b.kind === 'repeat' || (b.kind === 'do' && b.list.some((d) => d.drawing))
		);
		// Advice such as "Fasten off, leaving a long tail" reads best as the sentence it is.
		return known ? blocks : [{ kind: 'say', words: `${upper(s)}.` }];
	});
}

/** One line of the pattern, set out. Its "Round 3" is left for the heading, unless it covers several. */
export function setOut(line: Line, terms: Terms = 'US'): Block[] {
	const said = sayLine(line, terms);
	if (line.unread !== undefined) return [{ kind: 'say', words: said }];
	const head = /^((?:Rounds?|Rows?) \d+(?: (?:to|and) \d+)?(?: \([^)]*\))?)[:.)-]?\s+/i.exec(said);
	const lead = head && line.kind !== 'note' && /\(| (?:to|and) /.test(head[1]) ? head[1] : '';
	const body = head ? said.slice(head[0].length) : said;
	const total = /(?:^|\. )(That makes \d+ [^.]*)\.(?:\s|$)/.exec(body);
	const work = total ? body.slice(0, total.index) : body;
	const after = total ? body.slice(total.index + total[0].length) : '';
	return [
		...(lead ? [{ kind: 'say', words: lead, is: 'which' } as const] : []),
		...setOutWords(work),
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
			const words = i ? d.words.replace(/^[A-Z](?=[a-z ])/, (c) => c.toLowerCase()) : d.words;
			return d.aside ? `${words} (${d.aside.charAt(0).toLowerCase()}${d.aside.slice(1)})` : words;
		})
		.join(', ');
