/**
 * Where every stitch sits in space. Each stitch is a point, held one stitch-width from its
 * neighbours and one stitch-height from what it's worked into. Those lengths decide the shape:
 * more stitches than the round below push it flat or wide, fewer pull it in. A closed piece is
 * puffed out a little, as stuffing would.
 */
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
}

const WIDTH = 1;
const HEIGHT: Record<Stitch, number> = { ch: 0.7, slst: 0.4, sc: 0.95, hdc: 1.3, dc: 1.8, tr: 2.5 };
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

export function layOut(rows: readonly MadeRow[]): Shape {
	const rowStart: number[] = [];
	let total = 0;
	for (const r of rows) {
		rowStart.push(total);
		total += r.made.length;
	}
	if (total === 0) return { stitches: [], rowStart, radius: 1, into: [], round: true };
	const round = rows.some((r) => r.kind === 'round');
	/** A chain joined into a loop, with every round worked on from it, which makes a tube. */
	const hoop = round && rows[0].kind === 'chain' && rows[1]?.start === 'previous';
	/** Half the length of the chain an oval grows around. */
	const spine =
		round && !hoop && rows[0].kind === 'chain' ? Math.max(rows[0].made.length - 2, 0) / 2 : 0;
	/** Lengths that each start with a chain of their own fan out from one point. */
	const strands = round ? [] : rows.flatMap((r, i) => (r.kind === 'chain' ? [i] : []));
	const P: Vec[] = [];
	const parents: number[][] = [];
	const links: [a: number, b: number, length: number, give: number][] = [];

	// The first guess: rings of the right size, or straight rows.
	let y = 0;
	let radius = 0;
	rows.forEach((row, r) => {
		const n = row.made.length;
		const tall = Math.max(...row.made.map((m) => HEIGHT[m.stitch]), 0.4);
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
		row.made.forEach((m, i) => {
			const me = P.length;
			// A turned row starts where the last one ended, so its first stitch goes into the last one made.
			const into =
				r === 0 || row.start === 'ring' || row.kind === 'chain'
					? []
					: m.into
							.filter((k) => k < row.below)
							.map((k) => belowStart + (flip ? row.below - 1 - k : k));
			parents.push(into);
			if (strand >= 0) {
				const lean = (strand - (strands.length - 1) / 2) * 0.8 + Math.PI / 2;
				const start = strands[strand];
				const reach = (r === start ? i : rows[start].made.length - 2 - i) * WIDTH;
				const beside = r === start ? 0 : HEIGHT[m.stitch];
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
			if (i > 0) links.push([me - 1, me, WIDTH, 0.5]);
			for (const k of into) links.push([k, me, HEIGHT[m.stitch], into.length > 1 ? 0.35 : 0.5]);
		});
		if ((row.kind === 'round' || (hoop && r === 0)) && n > 2)
			links.push([P.length - 1, P.length - n, WIDTH, 0.5]);
	});

	const counts = rows.map((r) => r.made.length);
	const widest = Math.max(...counts);
	const stuffed = round && counts.at(-1)! < widest * 0.7;
	const neighbours = (i: number, r: number): [number, number] => {
		const s = rowStart[r];
		const n = counts[r];
		const k = i - s;
		return rows[r].kind === 'round' || (hoop && r === 0)
			? [s + ((k - 1 + n) % n), s + ((k + 1) % n)]
			: [s + Math.max(0, k - 1), s + Math.min(n - 1, k + 1)];
	};
	const rowOf: number[] = rows.flatMap((r, i) => r.made.map(() => i));
	const childOf: number[] = Array(total).fill(-1);
	parents.forEach((ps, i) => ps.forEach((k) => (childOf[k] = i)));

	const outward = (i: number): Vec => {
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
		round
	};
}
