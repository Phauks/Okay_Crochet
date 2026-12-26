/**
 * How the parts come together, worked out from the pattern's finishing steps: which part moves in
 * each, what it's sewn to, and where. Only what the words say is used. A part they give no place
 * for stands beside the others, and the step says so.
 */
import type { Bead, Finished, Put } from './catalogue/finished.ts';
import { sayPart } from './english.ts';
import { isStuffing } from './filling.ts';
import type { MadeRow, Pattern } from './pattern.ts';
import { layOut, type Shape, type Vec } from './shape.ts';
import type { Worked } from './work.ts';

export interface JoinStep {
	/** Parts that arrive, and the way each comes from. */
	moves: {
		part: number;
		from: Vec;
		/** It's sewn on by its open edge. */
		edge: boolean;
	}[];
	/** Every part on screen once it's done. */
	shown: number[];
	/** Parts that are filled in this step. */
	stuffs: number[];
	/** The eyes or beads go on. */
	beads: boolean;
	/** What the pattern leaves out, and what's shown instead. */
	notes: string[];
}
export interface JoinPlan {
	steps: JoinStep[];
	/** Where each part ends up. */
	puts: Put[];
	/** Each with the step it goes on in, or -1 when it was put on while making `part`. */
	beads: (Bead & { step: number; part?: number })[];
}

const NUMBERS = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
const numberOf = (w: string) => (/^\d+$/.test(w) ? +w : NUMBERS.indexOf(w) + 1);

const VERB = new Set(
	'sew sewing attach attaching join joining stitch place put insert push pin position add fasten glue secure affix'.split(
		' '
	)
);
const TO = new Set('to onto on into in inside of at against'.split(' '));
const NEAR = new Set(
	'under underneath beneath below above over behind between beside around through near'.split(' ')
);
/** Small words that can stand between "sew" or "to" and a part's name. */
const SMALL = new Set(
	`the a an each both all every other your finished stuffed open closed small large big firmly
	securely carefully neatly now then first second third last remaining ${NUMBERS.join(' ')}`.split(
		/\s+/
	)
);
/** Names that are also places, so they can't be told apart in a sentence. */
const PLACES = new Set('front back side top bottom edge end middle'.split(' '));
const EYES = /\b(?:eyes?|buttons?|beads?|seeds?|baubles?)\b/i;

const single = (w: string): string =>
	w === 'feet'
		? 'foot'
		: w === 'teeth'
			? 'tooth'
			: /ves$/.test(w)
				? `${w.slice(0, -3)}f`
				: /ies$/.test(w)
					? `${w.slice(0, -3)}y`
					: /[^s]s$/.test(w)
						? w.slice(0, -1)
						: w;
const wordsOf = (text: string): string[] => text.toLowerCase().match(/[a-z]+|\d+|[.;,&–-]/g) ?? [];

interface Mention {
	/** The parts it means, every copy of them. */
	parts: number[];
	from: number;
	to: number;
}

/** Finds the parts named in some words. A last word such as "fins" stands for every part that ends in it. */
function mentions(words: readonly string[], pattern: Pattern): Mention[] {
	const names = pattern.parts.map((p) =>
		wordsOf(p.name.replace(/\([^)]*\)/g, ''))
			.filter((w) => /[a-z]/.test(w))
			.map(single)
	);
	const plain = words.map(single);
	const out: Mention[] = [];
	for (let i = 0; i < plain.length; i++) {
		let best: Mention | undefined;
		names.forEach((name, p) => {
			if (!name.length || (name.length === 1 && PLACES.has(name[0]))) return;
			const whole = name.every((w, k) => plain[i + k] === w);
			const to = whole ? i + name.length : plain[i] === name.at(-1) ? i + 1 : 0;
			// "Sew it on with the tail" is about the yarn, not a part called Tail.
			if (!to || (!whole && PLACES.has(plain[i]))) return;
			if (
				name.at(-1) === 'tail' &&
				/\b(?:yarn|long|leftover|remaining|using|with|sewing)( the| your)?$/.test(
					words.slice(Math.max(0, i - 3), i).join(' ')
				)
			)
				return;
			if (!best || to > best.to) best = { parts: [p], from: i, to };
			else if (to === best.to) best.parts.push(p);
		});
		if (!best) continue;
		out.push(best);
		i = best.to - 1;
	}
	return out;
}

/** One thing sewn on, in the words of one step. */
interface Clause {
	step: number;
	moved: number[];
	target?: number;
	/** Said to be near another part, such as "under the head". */
	near?: { how: string; part: number };
	words: string;
}

/** What a finishing step says to sew to what. */
function clausesOf(text: string, step: number, pattern: Pattern): Clause[] {
	const words = wordsOf(
		text
			.toLowerCase()
			// The open end of a part is how it's sewn on, so it means the part.
			.replace(
				/\b(sew|attach|join|stitch|push|insert|place|pin)((?: \w+ly)?) the (?:(?:open|wide|narrow|flat|top|bottom) )+(?:ends?|edges?|sides?) of /g,
				'$1$2 '
			)
	);
	const all = mentions(words, pattern);
	const out: (Clause & { from: number })[] = [];
	all.forEach((m) => {
		let i = m.from - 1;
		while (i >= 0 && (SMALL.has(words[i]) || /^\d+$/.test(words[i]))) i--;
		const before = words[i] ?? '.';
		const now = out.at(-1);
		const start = () => {
			// A sentence such as "Sew the ears and the tail to the back" moves both.
			const same = now && !words.slice(now.from, i + 1).some((w) => TO.has(w) || NEAR.has(w));
			if (same && !VERB.has(before) && !VERB.has(words[i - 1])) now.moved.push(...m.parts);
			else out.push({ step, moved: [...m.parts], words: '', from: m.from });
		};
		if (VERB.has(before) || (before === 'on' && VERB.has(words[i - 1]))) start();
		else if (/^(?:and|,|&)$/.test(before)) {
			const next = words[m.to];
			const listed = now && !words.slice(now.from, i).some((w) => TO.has(w) || NEAR.has(w));
			if (now && (listed || TO.has(next) || NEAR.has(next))) start();
		} else if (now) {
			const nextTo = before === 'to' && /^(?:next|close)$/.test(words[i - 1] ?? '');
			const onTop = before === 'of' && words[i - 1] === 'top' && words[i - 2] === 'on';
			if (NEAR.has(before) || nextTo) {
				now.near ??= { how: nextTo ? 'beside' : before, part: m.parts[0] };
				// Said about the other part, so it isn't a place on the one it's sewn to.
				words.fill('', i, m.to);
			} else if (TO.has(before)) {
				now.target ??= m.parts[0];
				if (onTop) words[i - 1] = 'top';
			}
		}
	});
	// "Underside" may be a part's name, and then it isn't a place.
	for (const m of all) words.fill('', m.from, m.to);
	out.forEach((c, i) => {
		const to = out[i + 1]?.from ?? words.length;
		c.words = words.slice(c.from, to).filter(Boolean).join(' ');
	});
	return out.map(({ from: _, ...c }) => ({ ...c, moved: [...new Set(c.moved)] }));
}

const add = (a: Vec, b: Vec, by = 1): Vec => [a[0] + b[0] * by, a[1] + b[1] * by, a[2] + b[2] * by];
const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a: Vec): Vec => {
	const l = Math.hypot(...a) || 1;
	return [a[0] / l, a[1] / l, a[2] / l];
};
const mean = (all: readonly Vec[]): Vec => {
	const sum = all.reduce((s, v) => add(s, v), [0, 0, 0] as Vec);
	return sum.map((v) => v / Math.max(all.length, 1)) as Vec;
};

/** A turn, as its three rows, and then a move. */
interface Pose {
	turn: [Vec, Vec, Vec];
	at: Vec;
}
const STAY: Pose = {
	turn: [
		[1, 0, 0],
		[0, 1, 0],
		[0, 0, 1]
	],
	at: [0, 0, 0]
};
/** Half a turn, which leaves the front at the front. */
const OVER: Pose = {
	turn: [
		[-1, 0, 0],
		[0, -1, 0],
		[0, 0, 1]
	],
	at: [0, 0, 0]
};
const turned = ({ turn }: Pose, v: Vec): Vec => turn.map((row) => dot(row, v)) as Vec;
const moved = (p: Pose, v: Vec): Vec => add(turned(p, v), p.at);
function after(outer: Pose, inner: Pose): Pose {
	const column = (k: number) => inner.turn.map((row) => row[k]) as Vec;
	return {
		turn: outer.turn.map((row) => [0, 1, 2].map((k) => dot(row, column(k)))) as Pose['turn'],
		at: moved(outer, inner.at)
	};
}
/** The shortest turn that takes one way to another. */
function turnTo(from: Vec, to: Vec): Pose['turn'] {
	const c = dot(from, to);
	if (c < -0.999) return OVER.turn;
	const [x, y, z]: Vec = [
		from[1] * to[2] - from[2] * to[1],
		from[2] * to[0] - from[0] * to[2],
		from[0] * to[1] - from[1] * to[0]
	];
	const k = 1 / (1 + c);
	return [
		[c + x * x * k, x * y * k - z, x * z * k + y],
		[x * y * k + z, c + y * y * k, y * z * k - x],
		[x * z * k - y, y * z * k + x, c + z * z * k]
	];
}
const degrees = (r: number) => (r * 180) / Math.PI;
/** As `Put` has it: turned about y, then x, then z. */
const putOf = ({ turn: [a, b, c], at }: Pose): Put => ({
	at,
	turn: [
		degrees(Math.asin(Math.max(-1, Math.min(1, -b[2])))),
		degrees(Math.atan2(a[2], c[2])),
		degrees(Math.atan2(b[0], b[1]))
	]
});

/** What matters about a part's shape for sewing it to another. */
interface Body {
	shape: Shape;
	rows: readonly MadeRow[];
	/** The middle of its last round, where it's sewn on. */
	end: Vec;
	/** How far that round is from its middle. */
	mouth: number;
	last: number;
	widest: number;
	closed: boolean;
	/** Lies flat, so there's no opening to sew into. */
	disc: boolean;
	/** From the middle to its widest. */
	wide: number;
	/** From its last round to the far end. */
	tall: number;
}
function bodyOf(rows: readonly MadeRow[]): Body {
	const shape = layOut(rows);
	const { stitches, round } = shape;
	const counts = rows.map((r) => r.made.length);
	const last = counts.at(-1) ?? 0;
	const widest = Math.max(0, ...counts);
	const edge = stitches.filter((s) => s.row === rows.length - 1).map((s) => s.top);
	const end: Vec = round ? mean(edge) : [0, 0, 0];
	const flat = (v: Vec, c: Vec = [0, 0, 0]) => Math.hypot(v[0] - c[0], v[2] - c[2]);
	const wide = stitches.reduce((m, s) => Math.max(m, flat(s.top)), 0.5);
	const tall = round ? stitches.reduce((m, s) => Math.max(m, s.top[1] - end[1]), 0.5) : 0.5;
	return {
		shape,
		rows,
		end,
		mouth: round ? edge.reduce((s, v) => s + flat(v, end), 0) / Math.max(edge.length, 1) : 0,
		last,
		widest,
		closed: round && last <= 8 && last < widest,
		disc: round && last === widest && tall < wide * 0.35,
		wide,
		tall
	};
}

/** Somewhere on a part, and the way out from it. */
interface Spot {
	at: Vec;
	out: Vec;
}
function spotOn({ shape, rows, end, closed }: Body, way: Vec, round?: number): Spot {
	const u = unit(way);
	const d: Vec = Math.abs(u[1]) > 0.95 ? [0, Math.sign(u[1]), 0] : u;
	if (round === undefined && d[1] < -0.95 && shape.round && !closed)
		return { at: end, out: [0, -1, 0] };
	if (round === undefined && Math.abs(d[1]) > 0.95 && shape.round) {
		const far = shape.stitches.reduce((m, s) => Math.max(m, s.top[1] * d[1]), -Infinity);
		return { at: [0, far * d[1], 0], out: [0, d[1], 0] };
	}
	const near = (r: number) => Math.abs(rows[r].number - (round ?? 0));
	const row = rows.reduce(
		(best, r, i) => (r.kind !== 'chain' && near(i) < near(best) ? i : best),
		rows.length - 1
	);
	const rowsIn = round === undefined ? undefined : [row];
	// Halfway between two rounds is in both.
	if (rowsIn && round! % 1)
		rowsIn.push(rows.findIndex((r) => r.number === Math.ceil(round!) && r.kind !== 'chain'));
	const level = Math.hypot(d[0], d[2]) || 1;
	const all = shape.stitches
		.filter((s) => !rowsIn || rowsIn.includes(s.row))
		.map((s) => ({
			s,
			// Around a round, only the way around counts.
			by: rowsIn
				? (s.top[0] * d[0] + s.top[2] * d[2]) / level / (Math.hypot(s.top[0], s.top[2]) || 1)
				: dot(unit(s.top), d)
		}))
		.sort((a, b) => b.by - a.by);
	const close = all.slice(0, rowsIn ? 2 * rowsIn.length : 4).map(({ s }) => s);
	return { at: mean(close.map((s) => s.top)), out: unit(mean(close.map((s) => s.out))) };
}

const ROUNDS =
	/\b(?:rounds?|rnds?|rows?|r) ?(\d+)(?: ?(?:-|–|to|and|&) ?(?:(?:rounds?|rnds?|rows?|r) ?)?(\d+))?/;
const SIDES = /\b(?:each|either|both|opposite) sides?\b|\bsides\b/;

/** The places named in a clause. */
function placeIn(words: string) {
	const text = words.replace(/\b(?:front|back) loops?\b/g, '');
	const has = (re: RegExp) => re.test(text);
	const way: Vec = [0, 0, 0];
	if (has(/\btop\b/)) way[1]++;
	if (has(/\b(?:bottom|under|underneath|underside|beneath|below)\b/)) way[1]--;
	if (has(/\b(?:front|face)\b/)) way[2]++;
	if (has(/\b(?:back|behind)\b/)) way[2]--;
	const rounds = ROUNDS.exec(text);
	const apart = /\b(\w+) (?:stitches|stitch|sts?|sc) apart\b/.exec(text);
	const between = /\b(\w+) (?:visible )?(?:stitches|sts?|sc) between\b/.exec(text);
	const n = apart ? numberOf(apart[1]) : between ? numberOf(between[1]) + 1 : 0;
	const sides = has(SIDES);
	return {
		way: way.some(Boolean) ? way : undefined,
		sides,
		side: !sides && /\bside\b/.test(text.replace(/\bside by side\b/, '')),
		edge: has(/\bedge\b/),
		middle: has(/\b(?:middle|cent(?:er|re))\b/),
		opening: has(/\b(?:opening|hole|neck)\b/),
		round: rounds ? (+rounds[1] + +(rounds[2] ?? rounds[1])) / 2 : undefined,
		apart: n || undefined
	};
}
type Place = ReturnType<typeof placeIn>;

const nowhere = placeIn('');

const around = (a: number, y = 0): Vec => [Math.sin(a), y, Math.cos(a)];

/** The way each copy goes from the middle of what it's sewn to. */
function waysOf(place: Place, copies: number, part: Body, to: Body): Vec[] {
	const { way, sides, side, round, apart } = place;
	const each = Array.from({ length: copies }, (_, i) => i);
	const middle = (copies - 1) / 2;
	if (sides || side) {
		const lean = way ?? [0, 0, 0];
		const pairs = Math.ceil(copies / 2);
		return each.map((i) => {
			const along = pairs > 1 ? (Math.floor(i / 2) - (pairs - 1) / 2) * 0.9 : 0;
			return add([i % 2 ? 1 : -1, 0, along], unit(lean), 0.6);
		});
	}
	const facing = way ? Math.atan2(way[0], way[2]) : 0;
	const level = way && !way[0] && !way[2];
	if (round !== undefined) {
		const count = to.rows.find((r) => r.number >= round && r.kind !== 'chain')?.made.length ?? 1;
		if (copies === 1) return [around(facing)];
		if (apart)
			return each.map((i) => around(facing + ((i - middle) * 2 * Math.PI * apart) / count));
		if (!way || level) return each.map((i) => around(((i + 0.5) / copies) * 2 * Math.PI + Math.PI));
	}
	const base = way ?? [0, 0, 1];
	if (copies === 1) return [base];
	const fit = (part.wide + 0.4) / to.wide;
	if (level) {
		const lean = Math.asin(Math.min(0.92, Math.max(0.35, fit / Math.sin(Math.PI / copies))));
		return each.map((i) => {
			const a =
				copies === 2 ? (i ? Math.PI / 2 : -Math.PI / 2) : ((i + 0.5) / copies) * 2 * Math.PI;
			return [Math.sin(a) * Math.sin(lean), base[1] * Math.cos(lean), Math.cos(a) * Math.sin(lean)];
		});
	}
	const step = Math.asin(Math.min(0.95, Math.max(0.3, fit)));
	return each.map((i) => around(facing + (i - middle) * 2 * step, base[1]));
}

/** Where a part goes so that its last round, or the back of a flat one, sits on a spot. */
function sewnAt(part: Body, { at, out }: Spot, curve: number): Pose {
	const axis: Vec = part.shape.round ? [0, 1, 0] : [0, 0, 1];
	// Pointing down, it's turned over first, so its front stays at the front.
	const turn =
		part.shape.round && out[1] < 0
			? after({ turn: turnTo([0, -1, 0], out), at: [0, 0, 0] }, OVER).turn
			: turnTo(axis, out);
	// Its edge reaches around the curve of what it's sewn to, but never so far that it's lost inside.
	const bend = part.mouth < curve ? curve - Math.sqrt(curve ** 2 - part.mouth ** 2) : curve;
	const sink = Math.min(bend, Math.max(0, part.tall - 0.8)) - (part.shape.round ? 0 : 0.4);
	const end = turned({ turn, at: [0, 0, 0] }, part.end);
	return { turn, at: add(add(at, out, -sink), end, -1) };
}

interface Sewn {
	clause: Clause;
	to: number;
	place: Place;
	/** Where the words give a place, or where an opening shows the only way they'd fit. */
	where: 'said' | 'opening' | 'end';
	/** The words give the rounds but not which side. */
	anySide: boolean;
}

/** `plan` is for the app's own patterns, where every part's place is already settled. */
export function joinPlan(pattern: Pattern, worked: readonly Worked[], plan?: Finished): JoinPlan {
	const { parts, finishing } = pattern;
	const real = (i: number) => worked[i].rows.length > 0;
	const openEnd = (i: number) => {
		const { rows } = worked[i];
		const last = rows.at(-1)!;
		const widest = Math.max(...rows.map((r) => r.made.length));
		return last.kind === 'round' && (last.made.length > 8 || last.made.length === widest);
	};
	const nameOf = (i: number) => sayPart({ name: parts[i].name }).toLowerCase();
	const clauses = finishing.map((text, step) => clausesOf(text, step, pattern));
	const settled = plan?.parts;
	const bodies = parts.map((_, i) => (settled || !real(i) ? undefined : bodyOf(worked[i].rows)));

	/** Parts sewn together so far, by a number they share. */
	const group = parts.map((_, i) => i);
	const mates = (i: number) =>
		parts.flatMap((_, k) => (group[k] === group[i] && real(k) ? [k] : []));
	const movers = new Set(clauses.flat().flatMap((c) => c.moved));
	const first = Math.max(
		0,
		parts.findIndex((_, i) => real(i) && !movers.has(i))
	);
	const poses: (Pose | undefined)[] = parts.map(() => undefined);
	const holder: (number | undefined)[] = parts.map(() => undefined);
	const sewn: Sewn[] = [];
	/** Turned over, so its last round is on top. */
	const over = parts.map(() => false);
	const used = new Set<number>();
	const steps: JoinStep[] = [];
	/** For each step, the part each one that moves is sewn on by, and what they're all sewn to. */
	const lifts: Map<number, number>[] = [];
	const bases: number[] = [];
	let current: number | undefined;

	/** The parts sewn straight above or below one. */
	const beyond = (part: number, up: boolean): number[] =>
		sewn.flatMap(({ clause, to, place, where }) => {
			const y =
				where === 'opening' ? 1 : where === 'end' ? -1 : place.way?.[2] ? 0 : place.way?.[1];
			if (clause.moved.length > 1 || !y) return [];
			if (to === part) return y > 0 === up ? clause.moved : [];
			return clause.moved.includes(part) && y < 0 === up ? [to] : [];
		});

	/** Which part a clause is about when it only says "each side". */
	function targetOf(c: Clause): number | undefined {
		if (c.target !== undefined) return c.target;
		const { near } = c;
		const place = placeIn(c.words);
		const under = near && /^(?:under|be(?:low|neath))/.test(near.how);
		if (near && !place.way && !place.sides && (under || /^(?:above|over)/.test(near.how)))
			return near.part;
		if (near && under) {
			const below = beyond(near.part, false);
			if (below.length === 1) return below[0];
		}
		// "The feet to the front of the body and the tail to the back" is all about the body.
		const said = clauses[c.step]
			.slice(0, clauses[c.step].indexOf(c))
			.findLast((k) => k.target !== undefined);
		if (said) return said.target;
		const here = current === undefined ? [first] : mates(current);
		if (/\bface\b/.test(c.words)) {
			const heads = here.filter((i) => /\bhead$/.test(nameOf(i)));
			if (heads.length === 1) return heads[0];
		}
		if (new Set(here.map(nameOf)).size === 1) return current ?? first;
		if (/\bon top\b/.test(c.words)) {
			// On top of all of it so far.
			let top = current!;
			for (let n = 0; n < here.length; n++) top = beyond(top, true)[0] ?? top;
			return top;
		}
		return undefined;
	}

	finishing.forEach((text, step) => {
		const notes: string[] = [];
		const moves: { part: number; to?: number }[] = [];
		for (const c of clauses[step]) {
			const goes = c.moved.filter(real);
			const to = targetOf(c);
			const onto = to ?? current ?? first;
			if (!goes.length || !real(onto)) continue;
			const fresh = goes.filter((i) => group[i] !== group[onto]);
			if (!fresh.length) continue;
			const many = fresh.length > 1;
			const it = many ? "they're" : "it's";
			// A part already sewn onto something else brings the whole of it along.
			const free = fresh.every((i) => holder[i] === undefined);
			if (!settled) {
				const place = placeIn(c.words);
				if (c.near && c.target === undefined && to === c.near.part)
					place.way = [0, /^(?:above|over)/.test(c.near.how) ? 1 : -1, 0];
				const target = bodies[onto]!;
				if (target.disc && (place.middle || (!place.way && !place.edge))) place.way = [0, 1, 0];
				const said = !!place.way || place.sides || place.side || place.round !== undefined;
				const [a, b] = [bodies[fresh[0]]!, bodies[onto]!];
				const alike = (n: number, m: number) => n > m * 0.6 && n < m * 1.7;
				const covers =
					!many &&
					b.shape.round &&
					a.shape.round &&
					!b.closed &&
					!b.disc &&
					!used.has(onto) &&
					(a.closed ? a.widest >= b.last && b.last >= 10 : b.last >= 10 && alike(a.last, b.last));
				const meets =
					!many &&
					a.shape.round &&
					!a.closed &&
					b.closed &&
					a.last >= 10 &&
					a.widest > b.widest / 2;
				const up = place.way?.[1] === 1 && !place.way[2] && place.round === undefined;
				const where: Sewn['where'] | undefined =
					to === undefined || !free
						? undefined
						: covers && place.edge && !place.way
							? 'end'
							: covers && (up || !said || (place.opening && !place.way))
								? 'opening'
								: said
									? 'said'
									: meets && !c.near
										? 'end'
										: undefined;
				if (where) {
					sewn.push({
						clause: { ...c, moved: fresh },
						to: to!,
						place,
						where,
						anySide: place.round !== undefined && !place.way && !place.sides && !place.apart
					});
					if (where === 'opening') {
						over[to!] = true;
						used.add(to!);
					}
					if (where === 'end' || (place.way?.[1] === -1 && !place.way[2]))
						for (const i of fresh) over[i] = true;
					for (const i of fresh) holder[i] = to;
				}
				const [part, other] = [nameOf(fresh[0]), nameOf(onto)];
				if (to === undefined)
					notes.push(
						`The pattern doesn't say what to sew the ${part} to, so ${it} shown to one side.`
					);
				else if (!where)
					notes.push(
						`The pattern doesn't say where on the ${other} the ${part} ${many ? 'go' : 'goes'}, so ${it} shown to one side.`
					);
				else if (where === 'opening' && !said)
					notes.push(
						`The pattern doesn't say where, so ${it} shown over the opening in the ${other}.`
					);
				else if (where === 'end' && !place.edge)
					notes.push(
						`The pattern doesn't say where, so ${it} shown at the end where the ${other} was closed.`
					);
				else if (sewn.at(-1)!.anySide)
					notes.push("The pattern says which rounds but not which side, so the side isn't exact.");
			}
			current = onto;
			for (const i of fresh) {
				for (const k of mates(i)) moves.push({ part: k, to: i });
				const was = group[i];
				group.forEach((g, k) => {
					if (g === was) group[k] = group[onto];
				});
			}
		}
		// Words such as "Sew the arms on" after everything's joined still show the whole of it.
		const named = mentions(wordsOf(text), pattern)
			.flatMap((m) => m.parts)
			.find(real);
		if (!moves.length && named !== undefined && current === undefined) current = named;
		steps.push({
			moves: moves.map(({ part, to }) => ({
				part,
				from: [0, 1, 0],
				edge: part === to && openEnd(part)
			})),
			shown: mates(current ?? first),
			stuffs: stuffedIn(text, pattern).filter(real),
			beads: false,
			notes
		});
		lifts.push(new Map(moves.map(({ part, to }) => [part, to!])));
		bases.push(current ?? first);
	});
	return finish();

	function finish(): JoinPlan {
		const puts = settled ? [...settled] : place();
		const at = (i: number): Vec => puts[i]?.at ?? [0, 0, 0];
		// Each comes in along the line from the part it's sewn to.
		steps.forEach((s, k) => {
			for (const m of s.moves) {
				const lead = lifts[k].get(m.part)!;
				const way = add(at(lead), at(bases[k]), -1);
				m.from = Math.hypot(...way) > 0.1 ? unit(way) : [0, 1, 0];
			}
		});
		const left = parts.flatMap((_, i) => (real(i) && !steps.at(-1)?.shown.includes(i) ? [i] : []));
		const end = steps.at(-1);
		if (end && left.length) {
			const names = [...new Set(left.map(nameOf))];
			end.shown.push(...left);
			end.moves.push(...left.map((part) => ({ part, from: [0, 1, 0] as Vec, edge: false })));
			end.notes.push(
				`The pattern doesn't say where the ${new Intl.ListFormat('en-US').format(names)} ${left.length > 1 ? 'go' : 'goes'}, so ${left.length > 1 ? "they're" : "it's"} shown to one side.`
			);
		}
		const beads = beadsOn();
		for (const b of beads) if (b.step >= 0) steps[b.step].beads = true;
		return { steps, puts, beads };
	}

	function place(): Put[] {
		const trees: number[] = [];
		const children = parts.map((): { part: number; pose: Pose }[] => []);
		for (const { clause, to, place, where } of sewn) {
			const target = bodies[to]!;
			const flip = (v: Vec): Vec => (over[to] ? [v[0], -v[1], v[2]] : v);
			const ways =
				where !== 'said'
					? [flip([0, where === 'opening' ? 1 : -1, 0])]
					: waysOf(place, clause.moved.length, bodies[clause.moved[0]]!, target).map(flip);
			clause.moved.forEach((i, n) => {
				const spot = spotOn(target, ways[n], where === 'said' ? place.round : undefined);
				const part = bodies[i]!;
				// A round part resting on an opening dips into it, as far as the opening lets it.
				const curve = where === 'opening' && part.closed ? part.wide : target.wide;
				const seat =
					where === 'opening' && part.closed
						? { ...part, mouth: Math.min(target.mouth, part.wide * 0.95) }
						: where === 'opening'
							? { ...part, mouth: 0 }
							: part;
				children[to].push({ part: i, pose: sewnAt(seat, spot, curve) });
			});
		}
		const settle = (i: number, pose: Pose) => {
			poses[i] = pose;
			for (const c of children[i]) settle(c.part, after(pose, c.pose));
		};
		parts.forEach((_, i) => {
			if (!real(i) || holder[i] !== undefined) return;
			trees.push(i);
			settle(i, { ...(over[i] ? OVER : STAY) });
		});
		// Whatever isn't sewn to the biggest piece stands beside it.
		const under = (i: number): number[] => [i, ...children[i].flatMap((c) => under(c.part))];
		const size = (i: number) => under(i).reduce((n, k) => n + bodies[k]!.shape.stitches.length, 0);
		trees.sort((a, b) => under(b).length - under(a).length || size(b) - size(a));
		let edge = 0;
		trees.forEach((tree, n) => {
			const all = under(tree);
			const xs = all.flatMap((k) =>
				bodies[k]!.shape.stitches.map((s) => moved(poses[k]!, s.top)[0])
			);
			const low = xs.reduce((a, b) => Math.min(a, b), Infinity);
			const high = xs.reduce((a, b) => Math.max(a, b), -Infinity);
			const by = n ? edge - low + 2 : 0;
			for (const k of all) poses[k]!.at = add(poses[k]!.at, [by, 0, 0]);
			edge = high + by;
		});
		return poses.map((p) => (p ? putOf(p) : {}));
	}

	function beadsOn(): JoinPlan['beads'] {
		if (plan) {
			const step = finishing.findIndex((f) => EYES.test(f));
			return (plan.beads ?? []).map((b) => ({
				...b,
				step: step < 0 ? finishing.length - 1 : step
			}));
		}
		// Eyes made of yarn are parts of their own.
		if (parts.some((p) => EYES.test(p.name))) return [];
		const out: JoinPlan['beads'] = [];
		const look = (text: string, step: number, on?: number) => {
			if (!/\beyes\b/i.test(text)) return;
			const words = wordsOf(text);
			const part = on ?? mentions(words, pattern).find((m) => real(m.parts[0]))?.parts[0];
			const { round, apart, way } = placeIn(words.join(' '));
			if (part === undefined || !real(part) || round === undefined || !apart) return;
			if (!worked[part].rows.some((r) => r.kind === 'round')) return;
			const body = bodies[part]!;
			for (const v of waysOf({ ...nowhere, way, round, apart }, 2, body, body)) {
				const at = moved(poses[part]!, spotOn(body, v, round).at);
				out.push({ at, size: 0.6, colour: '#2a2430', step, part });
			}
		};
		parts.forEach((p, i) => {
			if (p.copy && p.copy.at > 1) return;
			for (const l of p.lines)
				if (!out.length) look(l.kind === 'note' ? l.source : l.notes.join(' '), -1, i);
		});
		finishing.forEach((f, i) => {
			if (!out.length) look(f, i);
		});
		return out;
	}
}

/** The parts a step says to fill. "Stuffing it" is the part named just before. */
function stuffedIn(text: string, pattern: Pattern): number[] {
	if (!isStuffing(text)) return [];
	const words = wordsOf(text);
	const at = words.findIndex((w) => /^(?:stuff|fill)/.test(w));
	const all = mentions(words, pattern);
	const it = /^(?:it|them)$/.test(words[at + 1] ?? '');
	const named = it ? undefined : all.find((m) => m.from > at && m.from <= at + 4);
	return (named ?? all.findLast((m) => m.from < at) ?? all[0])?.parts ?? [];
}

/** What has to be done to a part before it's closed, from the finishing steps that say so. */
export const beforeClosing = (pattern: Pattern, part: number): string[] =>
	pattern.finishing.filter(
		(f) =>
			/\bbefore (?:you |it['’]?s |the (?:hole|opening) (?:is )?)?(?:clos|stuff|sewing .* clos)/i.test(
				f
			) &&
			EYES.test(f) &&
			mentions(wordsOf(f), pattern).some((m) => m.parts.includes(part))
	);
