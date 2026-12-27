/**
 * Where every stitch sits in space. Each stitch is a point, held one stitch-width from its
 * neighbours and one stitch-height from what it's worked into. Those lengths decide the shape:
 * more stitches than the round below push it flat or wide, fewer pull it in. A closed piece is
 * puffed out a little, as stuffing would.
 */
import { cornerSpaces } from './corners.ts';
import type { Made, MadeRow, Stitch } from './pattern.ts';

export type Vec = [number, number, number];

export interface Placed {
	row: number;
	/** Place in its row, from 0. */
	at: number;
	made: Made;
	top: Vec;
	foot: Vec;
	/** Along the row. */
	along: Vec;
	/** Away from the fabric, towards the outside. */
	out: Vec;
}

export interface Shape {
	stitches: Placed[];
	/** Index of each row's first stitch. */
	rowStart: number[];
	radius: number;
	/** The stitches each one is worked into, by index in `stitches`. */
	into: number[][];
	round: boolean;
	/** Flat, open work, whose holes should be seen through. */
	open: boolean;
}

const WIDTH = 1;
export const HEIGHT: Record<Stitch, number> = {
	ch: 0.7,
	slst: 0.4,
	sc: 0.95,
	hdc: 1.3,
	dc: 1.8,
	tr: 2.5
};
const TURNS = 260;

const sub = (a: Vec, b: Vec): Vec => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: Vec, b: Vec): Vec => [
	a[1] * b[2] - a[2] * b[1],
	a[2] * b[0] - a[0] * b[2],
	a[0] * b[1] - a[1] * b[0]
];
const unit = (a: Vec): Vec => {
	const l = Math.hypot(...a) || 1;
	return [a[0] / l, a[1] / l, a[2] / l];
};

/** How far below the top of a stitch the hook goes around its post. */
export const postDrop = ({ stitch }: Made) => HEIGHT[stitch] * 0.35;

/**
 * How tall each stitch of a row stands. A bobble beside shorter stitches is held down to their
 * height, which is what makes it stand out.
 */
function heights(row: MadeRow, below?: MadeRow): number[] {
	const plain = row.made.filter((m) => !m.bunch && m.kind !== 'chain' && !m.travel);
	const beside = plain.length ? Math.max(...plain.map((m) => HEIGHT[m.stitch])) : Infinity;
	const around = (m: Made) => {
		const under = m.post && below?.made[m.into[0]];
		return HEIGHT[m.stitch] - (under ? postDrop(under) : 0);
	};
	/** Post stitches start lower down, and pull the taller stitches beside them down with them. */
	const posts = Math.max(0, ...row.made.filter((m) => m.post).map(around)) || Infinity;
	return row.made.map((m) =>
		m.bunch ? Math.min(HEIGHT[m.stitch], beside) : Math.min(around(m), posts)
	);
}

/** A chain is shorter along the row than a stitch is wide. */
const CHAIN = 0.75;
/** Several stitches around one chain space sit closer together. */
const CLOSE = 0.6;
const wide = (m: Made) =>
	m.stitch === 'ch' ? CHAIN : m.bunch ? WIDTH : m.space || m.gap ? CLOSE : WIDTH;

/** Whether it's open work in the round that lies flat: chain spaces, and enough stitches to reach all the way around. */
function isLace(rows: readonly MadeRow[]): boolean {
	const rounds = rows.filter((r) => r.kind === 'round');
	if (!rounds.length || rounds.length < rows.length - 1 || rounds[0].start !== 'ring') return false;
	if (!rounds.some((r) => r.made.some((m) => m.chain))) return false;
	const out = rounds.reduce((sum, r) => sum + tallest(r), 0);
	const around = rounds.at(-1)!.made.reduce((sum, m) => sum + (m.travel ? 0 : wide(m)), 0);
	return around > 0.7 * 2 * Math.PI * out;
}
const tallest = (r: MadeRow) =>
	Math.max(0.4, ...heights(r).filter((_, i) => r.made[i].kind !== 'chain' && !r.made[i].travel));

/** What a stitch hangs from, where several around one chain space are shared out along it. */
function placesOf(row: MadeRow, i: number): number[] {
	const m = row.made[i];
	if (row.start === 'ring') return [];
	const into = m.into.filter((k) => k < row.below);
	if (!m.space || !into.length) return into;
	const beside = (j: number) => row.made[j]?.space === m.space && row.made[j].into[0] === into[0];
	const all: number[] = [];
	// Chains between them, as in a picot, don't end the group.
	const near = m.space * 6;
	for (let j = Math.max(0, i - near); j <= i + near; j++) if (beside(j)) all.push(j);
	const start = into[0] - Math.floor((m.space - 1) / 2);
	return [start + Math.floor(((all.indexOf(i) + 0.5) / all.length) * m.space)];
}

/**
 * The first guess for a flat, open round: spaced out by how wide each stitch is, and turned to sit
 * over what it's worked into.
 */
function laceRound(
	row: MadeRow,
	into: readonly number[][],
	P: readonly Vec[],
	reach: number
): Vec[] {
	let along = 0;
	const at = row.made.map((m) => {
		if (m.travel) return along;
		const w = wide(m);
		along += w;
		return along - w / 2;
	});
	let x = 0;
	let z = 0;
	const angle = at.map((a) => (a / Math.max(along, 1)) * 2 * Math.PI);
	const below = into.map((all) => {
		const [px, pz] = [0, 2].map((k) => all.reduce((sum, i) => sum + P[i][k], 0) / all.length);
		return all.length ? Math.atan2(pz, px) : undefined;
	});
	below.forEach((b, i) => {
		if (b === undefined) return;
		x += Math.cos(b - angle[i]);
		z += Math.sin(b - angle[i]);
	});
	const turn = Math.atan2(z, x);
	return row.made.map((m, i) => {
		if (m.travel) return polar(below[i] ?? turn, reach - 0.8);
		// Chains between stitches bow outwards a little.
		const { at: nth, of } = m.chain ?? { at: 1, of: 1 };
		const t = nth / (of + 1);
		return polar(
			angle[i] + turn,
			reach + (m.chain ? Math.min(of * 0.12, 1.2) * 4 * t * (1 - t) : 0)
		);
	});
}
/** What the first real stitch from here on is worked into, round past the start if need be. */
function intoAfter(made: readonly Made[], i: number): number[] {
	for (let k = 0; k < made.length; k++) {
		const m = made[(i + k) % made.length];
		if (!m.travel && m.into.length) return m.into;
	}
	return [];
}

/**
 * How many sides a flat piece has, when its corners sit on top of each other round after round, as
 * a granny square's do.
 */
function sidesOf(rows: readonly MadeRow[]): number {
	const rounds = rows.filter((r) => r.kind === 'round');
	if (rounds[0]?.start !== 'ring' || rounds.length < rows.length - 1) return 0;
	const corners = rounds.map((r) => cornerSpaces(r.made));
	// A last round without chains, such as an edging, keeps the shape it's worked into.
	const last = corners.findLastIndex((c) => c.length > 0);
	const k = corners[last]?.length ?? 0;
	if (k < 3 || k > 8 || last < rounds.length - 2) return 0;
	if (last === 0) return k === 4 ? k : 0;
	const stacked = corners.slice(1, last + 1).filter((c, i) => {
		const below = corners[i];
		return (
			c.length === k &&
			(below.length !== k ||
				c.every(({ start, of }) => {
					const { made } = rounds[i + 1];
					const [into] = intoAfter(made, start + of);
					return below.some((b) => into >= b.start && into < b.start + b.of);
				}))
		);
	}).length;
	return stacked >= last / 2 && corners[last].length === k ? k : 0;
}

/** How far outside the round below a slip stitch that travels along it sits. */
const ALONG = 0.6;
/** How much of a corner's point is rounded off. */
const TIP = 0.3;

/** A round with corners, pinned out with straight sides. `turn` is where its first corner points. */
function sidedRound(
	row: MadeRow,
	corners: readonly number[],
	turn: number,
	apothem: number
): Vec[] {
	const n = row.made.length;
	const k = corners.length;
	/** How far along the round the middle of each stitch is, travelling stitches aside. */
	let along = 0;
	const at = row.made.map((m) => {
		if (m.travel) return along;
		const w = wide(m);
		along += w;
		return along - w / 2;
	});
	const placeOf = (i: number) => {
		const low = Math.floor(i);
		return low + 1 < n ? at[low] + (at[low + 1] - at[low]) * (i - low) : at[low];
	};
	const marks = corners.map(placeOf);
	const point = (c: number) => polar(turn + (c / k) * 2 * Math.PI, apothem / Math.cos(Math.PI / k));
	return at.map((a) => {
		let c = marks.findLastIndex((m) => m <= a);
		if (c < 0) c = k - 1;
		const from = marks[c];
		const to = c + 1 < k ? marks[c + 1] : marks[0] + along;
		const t = ((a < from ? a + along : a) - from) / (to - from);
		const [p, q] = [point(c), point(c + 1)];
		const x = p[0] + (q[0] - p[0]) * t;
		const z = p[2] + (q[2] - p[2]) * t;
		// Yarn can't turn a square corner in one chain, so the very tip is rounded off.
		const l = Math.hypot(x, z);
		const most = apothem / Math.cos(Math.PI / k) - TIP;
		return l > most ? [(x / l) * most, 0, (z / l) * most] : [x, 0, z];
	});
}

const polar = (a: number, r: number): Vec => [r * Math.cos(a), 0, r * Math.sin(a)];

export function layOut(rows: readonly MadeRow[]): Shape {
	const rowStart: number[] = [];
	let total = 0;
	for (const r of rows) {
		rowStart.push(total);
		total += r.made.length;
	}
	if (total === 0) return { stitches: [], rowStart, radius: 1, into: [], round: true, open: false };
	const round = rows.some((r) => r.kind === 'round');
	/** A chain joined into a loop, with every round worked on from it, which makes a tube. */
	const hoop = round && rows[0].kind === 'chain' && rows[1]?.start === 'previous';
	const sides = sidesOf(rows);
	const lace = sides > 0 || isLace(rows);
	/** Which way the corners of the round below point, by the stitches each one covers. */
	let pointing: { from: number; to: number; angle: number }[] = [];
	/** Where a round with corners is held, once it's laid out. */
	const pins: (Vec | undefined)[] = [];
	/** A chain joined into a small ring, with the first round worked into the middle of it. */
	const loop = round && !hoop && rows[0].kind === 'chain' && rows[1]?.start === 'ring';
	/** Half the length of the chain an oval grows around. */
	const spine =
		round && !hoop && !loop && rows[0].kind === 'chain'
			? Math.max(rows[0].made.length - 2, 0) / 2
			: 0;
	/** Lengths that each start with a chain of their own fan out from one point. */
	const strands = round ? [] : rows.flatMap((r, i) => (r.kind === 'chain' ? [i] : []));
	const P: Vec[] = [];
	const parents: number[][] = [];
	/** How far from the middle each round of lace reaches, when it's pinned out to dry. */
	const reach: number[] = [];
	const links: [a: number, b: number, length: number, give: number][] = [];

	// The first guess: rings of the right size, or straight rows.
	let y = 0;
	let radius = 0;
	rows.forEach((row, r) => {
		const n = row.made.length;
		const high = heights(row, rows[r - 1]);
		const tall = Math.max(...high, 0.4);
		const next = Math.max((n * WIDTH - spine * 4) / (2 * Math.PI), 0.5);
		if (round)
			y -=
				r === 0 || row.start !== 'previous'
					? 0
					: Math.sqrt(Math.max(tall ** 2 - (next - radius) ** 2, 0.02));
		else y += r === 0 ? 0 : tall;
		if (row.kind !== 'chain' || hoop) radius = next;
		const belowStart = rowStart[r - 1];
		// The chain nearest the hook is the last one made, so work into a chain also runs back along it.
		const flip = (row.turned || row.start === 'chain') && r > 0;
		const strand = strands.length > 1 ? strands.findLastIndex((s) => s <= r) : -1;
		reach.push((reach.at(-1) ?? 0) + (row.kind === 'chain' ? 0.5 : tallest(row)));
		let guess: Vec[] | undefined;
		if (sides) guess = cornered(row, r);
		if (guess)
			guess.forEach((p, i) => (pins[rowStart[r] + i] = row.made[i].travel ? undefined : [...p]));
		row.made.forEach((m, i) => {
			const me = P.length;
			// A turned row starts where the last one ended, so its first stitch goes into the last one made.
			const into =
				r === 0 || row.start === 'ring' || row.kind === 'chain'
					? []
					: lace
						? placesOf(row, i).map((k) => belowStart + k)
						: m.into
								.filter((k) => k < row.below)
								.map((k) => belowStart + (flip ? row.below - 1 - k : k));
			parents.push(into);
			if (loop && r === 0) P.push(polar((i / n) * 2 * Math.PI, (n * CHAIN) / (2 * Math.PI)));
			else if (lace) {
				guess ??= laceRound(
					row,
					row.made.map((_, k) => placesOf(row, k).map((b) => belowStart + b)),
					P,
					reach[r]
				);
				P.push(guess[i]);
			} else if (strand >= 0) {
				const lean = (strand - (strands.length - 1) / 2) * 0.8 + Math.PI / 2;
				const start = strands[strand];
				const reach = (r === start ? i : rows[start].made.length - 2 - i) * WIDTH;
				const beside = r === start ? 0 : high[i];
				P.push([
					reach * Math.cos(lean) - beside * Math.sin(lean),
					reach * Math.sin(lean) + beside * Math.cos(lean),
					0
				]);
			} else if (round && !hoop && row.kind === 'chain') P.push([((n - 1) / 2 - i) * WIDTH, y, 0]);
			else if (spine && row.start === 'chain') {
				// Down one side of the chain, round its end, and back along the other.
				const a = Math.PI + ((i + 0.5) / n) * 2 * Math.PI;
				P.push([(spine + 1) * Math.cos(a), y, Math.sin(a)]);
			} else if (spine) {
				// Straight out from the chain, so the oval keeps its shape as it grows.
				const x = into.reduce((s, k) => s + P[k][0], 0) / Math.max(into.length, 1);
				const z = into.reduce((s, k) => s + P[k][2], 0) / Math.max(into.length, 1);
				const near = Math.max(-spine, Math.min(spine, x));
				const l = Math.hypot(x - near, z) || 1;
				const o = [(x - near) / l, z / l];
				const side = m.share ? (m.share.at - (m.share.of + 1) / 2) * 0.6 : 0;
				P.push([x + o[0] * tall * 0.9 - o[1] * side, y, z + o[1] * tall * 0.9 + o[0] * side]);
			} else if (round) {
				const angles = into.map((k) => Math.atan2(P[k][2], P[k][0]));
				let a = (i / n) * 2 * Math.PI;
				if (angles.length) {
					const x = angles.reduce((s, v) => s + Math.cos(v), 0);
					const z = angles.reduce((s, v) => s + Math.sin(v), 0);
					a =
						Math.atan2(z, x) +
						(m.share ? ((m.share.at - (m.share.of + 1) / 2) * 0.6) / Math.max(radius, 1) : 0);
				}
				P.push([radius * Math.cos(a), y, radius * Math.sin(a)]);
			} else {
				const backwards = r % 2 === 1;
				P.push([
					((backwards ? n - 1 - i : i) - (n - 1) / 2) * WIDTH,
					y,
					Math.sin(i * 1.7 + r) * 0.02
				]);
			}
			if (i > 0)
				links.push([me - 1, me, lace || loop ? (wide(row.made[i - 1]) + wide(m)) / 2 : WIDTH, 0.5]);
			for (const k of into) links.push([k, me, high[i], into.length > 1 ? 0.35 : 0.5]);
		});
		if ((row.kind === 'round' || ((hoop || loop) && r === 0)) && n > 2) {
			// The round closes at its first real stitch, past any that only led there.
			const start = Math.max(
				0,
				row.made.findIndex((m) => !m.travel)
			);
			links.push([P.length - 1, P.length - n + start, loop && r === 0 ? CHAIN : WIDTH, 0.5]);
		}
	});

	/** Lays out a round with corners, over the ones below. */
	function cornered(row: MadeRow, r: number): Vec[] | undefined {
		if (row.kind !== 'round') return undefined;
		const n = row.made.length;
		const spaces = cornerSpaces(row.made).map(({ start, of }) => ({
			from: start,
			to: start + of - 1,
			angle: 0
		}));
		// An edging goes round a corner with the stitches that go into it.
		const found =
			spaces.length === sides
				? spaces
				: pointing.flatMap(({ from, to, angle }) => {
						const some = row.made.flatMap((m, i) =>
							m.into[0] >= from && m.into[0] <= to ? [i] : []
						);
						// Shared between the start and the end of the round, it's at the end.
						const split = some.length > 0 && some.at(-1)! - some[0] > n / 2;
						const all = split ? some.filter((i) => i > n / 2) : some;
						return all.length ? [{ from: all[0], to: all.at(-1)!, angle }] : [];
					});
		if (found.length !== sides) return undefined;
		found.sort((a, b) => a.from - b.from);
		const [first] = found;
		const [foot] = intoAfter(row.made, first.to + 1);
		const over = pointing.find((c) => foot >= c.from && foot <= c.to);
		const below = P[(rowStart[r - 1] ?? 0) + foot];
		const turn =
			first.angle ||
			(over?.angle ??
				(row.start !== 'ring' && below
					? Math.atan2(below[2], below[0])
					: Math.PI / 2 + Math.PI / sides));
		pointing = found.map((c, i) => ({ ...c, angle: turn + (i / sides) * 2 * Math.PI }));
		return sidedRound(
			row,
			found.map((c) => (c.from + c.to) / 2),
			turn,
			reach[r]
		);
	}

	const counts = rows.map((r) => r.made.length);
	const widest = Math.max(...counts);
	const stuffed = round && counts.at(-1)! < widest * 0.7;
	const neighbours = (i: number, r: number): [number, number] => {
		const s = rowStart[r];
		const n = counts[r];
		const k = i - s;
		const { made } = rows[r];
		if (lace && made[k].travel) {
			// Slip stitches that only lead to the start of a round aren't part of its circle.
			const led = made[k - 1]?.travel;
			return [led ? i - 1 : i, made[k + 1]?.travel || (!led && k + 1 < n) ? i + 1 : i];
		}
		const first = lace
			? Math.max(
					0,
					made.findIndex((m) => !m.travel)
				)
			: 0;
		return rows[r].kind === 'round' || ((hoop || loop) && r === 0)
			? [k <= first ? s + n - 1 : i - 1, k === n - 1 ? s + first : i + 1]
			: [s + Math.max(0, k - 1), s + Math.min(n - 1, k + 1)];
	};
	const rowOf: number[] = rows.flatMap((r, i) => r.made.map(() => i));
	const childOf: number[] = Array(total).fill(-1);
	parents.forEach((ps, i) => ps.forEach((k) => (childOf[k] = i)));

	const outward = (i: number): Vec => {
		if (lace) return [0, 1, 0];
		const [a, b] = neighbours(i, rowOf[i]);
		const along = sub(P[b], P[a]);
		const down = parents[i][0] ?? i;
		const up = childOf[i] >= 0 ? childOf[i] : i;
		const n = unit(cross(along, sub(P[up], P[down])));
		if (!round) return rowOf[i] % 2 ? [-n[0], -n[1], -n[2]] : n;
		return n;
	};

	for (let t = 0; t < TURNS; t++) {
		if (stuffed && t < TURNS * 0.85) {
			const push = P.map((_, i): Vec => (rows[rowOf[i]].kind === 'round' ? outward(i) : [0, 0, 0]));
			push.forEach((o, i) => {
				for (let k = 0; k < 3; k++) P[i][k] += o[k] * 0.055;
			});
		}
		for (const [a, b, length, give] of links) {
			const d = sub(P[b], P[a]);
			const l = Math.hypot(...d) || 1e-6;
			const f = ((l - length) / l) * give * 0.5;
			for (let k = 0; k < 3; k++) {
				P[a][k] += d[k] * f;
				P[b][k] -= d[k] * f;
			}
		}
		// Lace is pinned out in a circle, so each round is held to its own.
		if (lace)
			P.forEach((p, i) => {
				const { stitch, travel } = rows[rowOf[i]].made[i - rowStart[rowOf[i]]];
				const l = Math.hypot(p[0], p[2]);
				// A slip stitch along the round below sits just outside what it goes into.
				const [on] = travel ? parents[i] : [];
				if (on !== undefined) {
					const from = Math.hypot(P[on][0], P[on][2]) || 1;
					p[0] = P[on][0] * (1 + ALONG / from);
					p[2] = P[on][2] * (1 + ALONG / from);
					return;
				}
				const pin = pins[i];
				if (pin) {
					p[0] = pin[0];
					p[2] = pin[2];
					return;
				}
				if (stitch === 'ch' || travel || stitch === 'slst' || l < 1e-6) return;
				const to = 1 + (reach[rowOf[i]] / l - 1) * 0.5;
				p[0] *= to;
				p[2] *= to;
			});
	}

	const middle: Vec = [0, 0, 0];
	for (const p of P) for (let k = 0; k < 3; k++) middle[k] += p[k] / total;
	for (const p of P) for (let k = 0; k < 3; k++) p[k] -= middle[k];

	const stitches = P.map((top, i): Placed => {
		const r = rowOf[i];
		const [a, b] = neighbours(i, r);
		const along = unit(sub(P[b], P[a]));
		const ps = parents[i];
		const made = rows[r].made[i - rowStart[r]];
		let foot: Vec;
		if (ps.length)
			foot = [0, 1, 2].map((k) => ps.reduce((s, p) => s + P[p][k], 0) / ps.length) as Vec;
		else if (rows[r].start === 'ring')
			foot = [
				-middle[0] + (top[0] + middle[0]) * 0.12,
				top[1],
				-middle[2] + (top[2] + middle[2]) * 0.12
			];
		else foot = [top[0], top[1] - HEIGHT[made.stitch] * 0.6, top[2]];
		return { row: r, at: i - rowStart[r], made, top, foot, along, out: outward(i) };
	});
	// Rounds were laid out clockwise. A right-handed maker works them the other way, right side out.
	if (round) for (const s of stitches) for (const v of [s.top, s.foot, s.along, s.out]) v[2] *= -1;
	return {
		stitches,
		rowStart,
		radius: Math.max(...P.map((p) => Math.hypot(...p))) + 1,
		into: parents,
		round,
		open: lace
	};
}
