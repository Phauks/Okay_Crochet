import { describe, expect, it } from 'vitest';
import { grannySquare } from './granny.ts';
import { LESSONS } from './lessons.ts';
import { parsePattern } from './parse.ts';
import { layOut, postDrop, type Vec } from './shape.ts';
import { frameOf, HOLD, strandOf, type Strand } from './strand.ts';
import { TOADSTOOL } from './samples.ts';
import { workPart } from './work.ts';

const made = (text: string, folded = true) => {
	const shape = layOut(workPart(parsePattern(text).parts[0]).rows);
	return { shape, strand: strandOf(shape, undefined, folded) };
};
const pointAt = (s: Strand, i: number): Vec => [
	s.points[3 * i],
	s.points[3 * i + 1],
	s.points[3 * i + 2]
];
const sub = (a: Vec, b: Vec): Vec => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: Vec, b: Vec): Vec => [
	a[1] * b[2] - a[2] * b[1],
	a[2] * b[0] - a[0] * b[2],
	a[0] * b[1] - a[1] * b[0]
];
const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** Which way, if at all, a short length of yarn goes through a triangle. */
function through(a: Vec, b: Vec, [p, q, r]: [Vec, Vec, Vec]): number {
	const n = cross(sub(q, p), sub(r, p));
	const da = dot(sub(a, p), n);
	const db = dot(sub(b, p), n);
	if (da > 0 === db > 0) return 0;
	const t = da / (da - db);
	const x: Vec = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
	for (const [u, v] of [
		[p, q],
		[q, r],
		[r, p]
	])
		if (dot(cross(sub(v, u), sub(x, u)), n) < 0) return 0;
	return db > da ? 1 : -1;
}

/** How often the yarn from one point to another goes in and out of the loop between two others. */
function goesThrough(s: Strand, loop: [number, number], yarn: [number, number]) {
	const ring: Vec[] = [];
	for (let i = loop[0]; i <= loop[1]; i++) ring.push(pointAt(s, i));
	const middle = [0, 1, 2].map((k) => ring.reduce((n, p) => n + p[k], 0) / ring.length) as Vec;
	const ways = { in: 0, out: 0 };
	for (let i = yarn[0]; i < yarn[1]; i++)
		ring.forEach((p, k) => {
			const w = through(pointAt(s, i), pointAt(s, i + 1), [middle, p, ring[(k + 1) % ring.length]]);
			if (w > 0) ways.in++;
			if (w < 0) ways.out++;
		});
	return ways;
}

/** The points this far along the yarn either side of another. */
function around(s: Strand, i: number, reach: number): [number, number] {
	let a = i;
	let b = i;
	while (a > 0 && s.along[i] - s.along[a] < reach) a--;
	while (b < s.along.length - 1 && s.along[b] - s.along[i] < reach) b++;
	return [a, b];
}

const flat = (stitch: string, from: string, turn: string) =>
	`Ch 8.\nRow 1: ${stitch} in ${from} ch from hook and in each ch across, turn.\nRow 2: ${turn}, ${stitch} in each st across, turn.\nRow 3: ${turn}, ${stitch} in each st across.`;
/** Made up for these tests. */
const LACE = `Coaster

Base: Ch 4, join with slst to first chain (circle made)
R1 ch 3 (counts as dc), dc in circle, *ch 2, 2dc in circle*, repeat *-* a total of 3 times, ch 2, join with slst to top of initial ch-3 (8 dcs, 4 ch-2 spaces)
R2 *3 dc in next sp, ch 5*. Repeat *-* 4 times, join. (12 dcs, 4 ch-5 spaces)
R3 *5 dc in next sp, ch 6*. Repeat *-* 4 times, join. (20 dcs, 4 ch-6 spaces)`;

/** A bump between plain stitches, in rows. */
const bumps = (bump: string, st: string) =>
	`Ch 14.\nRow 1: Sc in 2nd ch from hook and in each ch across, turn.\nRow 2: Ch 1, ${st} 2, (${bump}, 2 ${st}) x 3, ${st} 2, turn.\nRow 3: Ch 1, sc in each st across.`;

const PIECES: [name: string, text: string][] = [
	['chains', 'Ch 10.'],
	['single crochet', flat('sc', '2nd', 'Ch 1')],
	['half double crochet', flat('hdc', '3rd', 'Ch 2 (does not count as a st)')],
	['double crochet', flat('dc', '4th', 'Ch 3 (does not count as a st)')],
	['treble crochet', flat('tr', '5th', 'Ch 4 (does not count as a st)')],
	['a ball', 'Rnd 1: 6 sc in MR (6)\nRnd 2: inc x 6 (12)\nRnd 3: sc in each st around (12)'],
	...LESSONS.map((l): [string, string] => [l.name, l.practice]),
	['a toadstool', TOADSTOOL],
	['lace', LACE],
	['3-dc bobbles', bumps('3-dc bobble', 'sc')],
	['5-dc bobbles in taller rows', bumps('5-dc bobble', 'dc')],
	['3-hdc puffs', bumps('3-hdc puff', 'hdc')],
	['4-dc popcorns', bumps('4-dc popcorn', 'dc')],
	[
		'bobbles on a ball',
		'Rnd 1: 6 sc in MR\nRnd 2: inc x 6\nRnd 3: (sc, inc) x 6\nRnd 4: (sc 2, 5-dc bobble) x 6\nRnd 5: sc in each st around'
	],
	[
		'ribbing in rounds',
		'Ch 16, join with sl st to first ch.\nRnd 1: Ch 2 (does not count as a st), dc in each ch around, join.\nRnds 2-4: Ch 2 (does not count as a st), *fpdc around next st, bpdc around next st; rep from * around, join.'
	],
	[
		'ribbing in rows',
		'Ch 13.\nRow 1: Dc in 4th ch from hook and in each ch across, turn.\nRows 2-4: Ch 2 (does not count as a st), *fpdc around next st, bpdc around next st; rep from * across, turn.'
	],
	['a granny square in three colors', grannySquare(4, ['A', 'B', 'C'])]
];

describe('lace', () => {
	const { shape, strand } = made(LACE);
	const pointsOf = (i: number) =>
		Array.from(strand.stitch.keys()).filter((p) => strand.stitch[p] === i);

	it('goes around the whole of a chain space, never through one of its chains', () => {
		const spaced = shape.stitches.flatMap((s, i) => (s.made.space ? [i] : []));
		expect(spaced).toHaveLength(32);
		for (const i of spaced) {
			const [k] = shape.into[i];
			const mine = pointsOf(i);
			const chain = pointsOf(k);
			const ways = goesThrough(strand, around(strand, strand.tips[k], 0.8), [
				mine[0],
				mine.at(-1)!
			]);
			expect(ways, `stitch ${i}`).toEqual({ in: 0, out: 0 });
			// Its lowest yarn is nearer the middle than any of the chain, and on both sides of the work.
			const { v, w } = frameOf(shape.stitches[i]);
			const [a, b] = around(strand, strand.tips[k], 0.8);
			const loop = chain.filter((p) => p >= a && p <= b);
			const under = Math.min(...loop.map((p) => dot(pointAt(strand, p), v)));
			const below = mine.filter((p) => dot(pointAt(strand, p), v) < under);
			const sides = below.map((p) => dot(sub(pointAt(strand, p), shape.stitches[k].top), w));
			expect(Math.min(...sides), `stitch ${i}`).toBeLessThan(0);
			expect(Math.max(...sides), `stitch ${i}`).toBeGreaterThan(0);
		}
	});
	it('starts a round with the chains the pattern asks for, not a stitch', () => {
		const lengthOf = (i: number) => {
			const all = pointsOf(i);
			return strand.along[all.at(-1)!] - strand.along[all[0]];
		};
		const [first, second] = shape.stitches.flatMap((s, i) => (s.row === 1 ? [i] : []));
		expect(shape.stitches[first].made.chains).toBe(3);
		expect(lengthOf(first)).toBeGreaterThan(8);
		expect(shape.stitches[second].made.stitch).toBe('dc');
	});
	it('lies flat, chains and all', () => {
		for (const s of shape.stitches) expect(Math.abs(frameOf(s).w[1])).toBeGreaterThan(0.9);
	});
});

// Checked before ribbing is folded, which tilts the fabric but moves all the yarn in one place together.
describe('post stitches', () => {
	const RIBBED: [name: string, text: string][] = [
		['rounds', PIECES.find(([n]) => n === 'ribbing in rounds')![1]],
		['rows', PIECES.find(([n]) => n === 'ribbing in rows')![1]],
		['one side in rows', LESSONS.find((l) => l.id === 'front-post')!.practice],
		['the other side', LESSONS.find((l) => l.id === 'back-post')!.practice]
	];
	it.each(RIBBED)(
		'go behind the post below for a front one, and in front for a back one: %s',
		(_, text) => {
			const { shape, strand } = made(text, false);
			const own = shape.stitches.map((): number[] => []);
			strand.stitch.forEach((s, p) => own[s].push(p));
			const wrong: string[] = [];
			shape.stitches.forEach((s, i) => {
				if (!s.made.post) return;
				const [k] = shape.into[i];
				const { u, v, w } = frameOf(s);
				const below = shape.stitches[k];
				const at = (p: number) => sub(pointAt(strand, p), below.top);
				const low = -postDrop(below.made);
				const near = (p: number) => Math.abs(dot(at(p), v) - low) < 0.3;
				const out = s.made.post === 'front' ? 1 : -1;
				const across = (p: number): [x: number, z: number] => [dot(at(p), u), dot(at(p), w) * out];
				const mine = own[i].filter(near).map(across);
				const xs = mine.map(([x]) => x);
				const middle = (Math.min(...xs) + Math.max(...xs)) / 2;
				const mid = ([x]: [number, number]) => Math.abs(x - middle) < 0.25;
				const post = own[k].filter(near).map(across).filter(mid);
				const back = Math.min(...post.map(([, z]) => z));
				// Past all of the post on its far side, and out again on both sides of it.
				if (!post.length || !mine.some((p) => mid(p) && p[1] < back)) wrong.push(`${i} past`);
				if (!mine.some(([x, z]) => x < middle - 0.3 && z > back + 0.2)) wrong.push(`${i} before`);
				if (!mine.some(([x, z]) => x > middle + 0.3 && z > back + 0.2)) wrong.push(`${i} after`);
			});
			expect(wrong).toEqual([]);
		}
	);
});

describe('the strand', () => {
	it.each(PIECES)('pulls every loop through the one before it: %s', (_, text) => {
		const { shape, strand } = made(text);
		const { tips } = strand;
		const missed: number[] = [];
		for (let i = 0; i + 1 < shape.stitches.length; i++) {
			// At the end of a row there are chains in between.
			if (shape.stitches[i].row !== shape.stitches[i + 1].row) continue;
			const loop = around(strand, tips[i], 0.8);
			const ways = goesThrough(strand, loop, [loop[1] + 1, around(strand, tips[i + 1], 2.3)[1]]);
			if (ways.in !== ways.out || !ways.in) missed.push(i);
		}
		expect(missed).toEqual([]);
	});

	it.each(LESSONS.map((l) => [l.name, l.practice] as const))(
		'is one length with no gaps, however it turns: %s',
		(_, text) => {
			const { shape, strand } = made(text);
			expect(strand.ends).toHaveLength(shape.stitches.length + 1);
			expect(strand.ends).toEqual(strand.ends.toSorted((a, b) => a - b));
			expect(strand.points.every(Number.isFinite)).toBe(true);
			expect(strand.breaks).toEqual([]);
			let widest = 0;
			for (let i = 1; i < strand.along.length; i++)
				widest = Math.max(widest, strand.along[i] - strand.along[i - 1]);
			expect(widest).toBeLessThan(HOLD * 4);
		}
	);

	// A crocheter unravelled 4 inch swatches and measured the yarn: craftywithashy.com, "What
	// Crochet Stitch Uses the Least Yarn". Both 3 inch tails are taken off.
	it.each([
		['sc', '2nd', 'Ch 1', 13, 13, 479],
		['hdc', '3rd', 'Ch 2 (does not count as a st)', 14, 8, 421],
		['dc', '4th', 'Ch 3 (does not count as a st)', 15, 6, 395],
		['tr', '5th', 'Ch 4 (does not count as a st)', 16, 4, 395]
	])(
		'uses about as much yarn as a real swatch of %s',
		(stitch, from, turn, chain, rows, inches) => {
			const { strand } = made(
				`Ch ${chain}.\nRow 1: ${stitch} in ${from} ch from hook and in each ch across, turn.\n` +
					`Rows 2-${rows}: ${turn}, ${stitch} in each st across, turn.`
			);
			const ratio = (strand.along.at(-1)! * (4 / 12)) / (inches - 6);
			expect(ratio).toBeGreaterThan(0.8);
			expect(ratio).toBeLessThan(1.15);
		}
	);
});
