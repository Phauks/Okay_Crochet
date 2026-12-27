/**
 * The yarn itself: one line through space, from the first yarn used to the last, looped the way a
 * hook loops it. Each stitch pulls its loop through the ones before it, so nothing here is a
 * separate piece. Worked out from how each stitch is made; `strand.test.ts` checks that every loop
 * really does go through the loop it should.
 */
import type { Made, Stitch } from './pattern.ts';
import { HEIGHT, postDrop, type Placed, type Shape, type Vec } from './shape.ts';

export interface Strand {
	/** Points along the yarn, three numbers each. */
	points: Float32Array;
	/** The stitch each point belongs to. */
	stitch: Uint32Array;
	/** How many points are laid down once this many stitches are made, from 0 to all of them. */
	ends: number[];
	/** Where each open loop goes round the hook: the far end of the loop, for each entry in `ends`. */
	tips: number[];
	/** How far along the yarn each point is, in stitch widths. */
	along: Float32Array;
	/** Points where a new length of yarn starts, because nothing joins it to the one before. */
	breaks: number[];
}

/** How far apart the middles of two touching yarns sit, halved. Yarn is soft, so it's drawn thicker. */
export const HOLD = 0.115;
export const THICK = 0.15;
/** Points along each stitch width of yarn. */
const FINE = 6;
/** How far under a chain the yarn goes to clear it, when a stitch is worked around the space. */
const UNDER = 0.45;
/** And how far in front of the chain, and behind it. */
const WIDE = 0.52;
/** Where along a stitch its loops are pulled up: towards the next stitch. */
const COLUMN = 0.4;

/** How far a post stitch stands out where it passes the top of the one below, clear of its loops. */
const RIB = 0.45;
/** Beside a post, where the yarn goes past it, and how far behind the post it goes. */
const BESIDE = 0.48;
const BEHIND = 0.65;
/** How far a post stitch stands out this high up, coming back in line by its top. */
function ribAt(m: Made, y: number, tall: number, drop: number): number {
	if (!m.post) return 0;
	const clear = drop + 0.2;
	const t = y <= clear ? 1 : Math.max(0, 1 - (y - clear) / Math.max(0.1, tall - clear));
	return (m.post === 'front' ? 1 : -1) * RIB * t;
}

const add = (a: Vec, b: Vec, k = 1): Vec => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const mix = (a: Vec, b: Vec, t: number): Vec => add(a, add(b, a, -1), t);
const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Vec, b: Vec): Vec => [
	a[1] * b[2] - a[2] * b[1],
	a[2] * b[0] - a[0] * b[2],
	a[0] * b[1] - a[1] * b[0]
];
const far = (a: Vec, b: Vec) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const unit = (a: Vec, or: Vec = [0, 1, 0]): Vec => {
	const l = Math.hypot(...a);
	return l < 1e-6 ? or : [a[0] / l, a[1] / l, a[2] / l];
};
const square = (a: Vec, to: Vec): Vec => add(a, to, -dot(a, to));

/** A leaning stitch does most of its leaning low down. */
const straighten = (t: number) => (t > 0 && t < 1 ? t * (2 - t) : t);

/** How many times the hook pulls through before a stitch is done, and how often the yarn goes round it first. */
const PULLS: Record<Stitch, number> = { ch: 0, slst: 0, sc: 1, hdc: 1, dc: 2, tr: 3 };
const WRAPS: Record<Stitch, number> = { ch: 0, slst: 0, sc: 0, hdc: 1, dc: 1, tr: 2 };

/** How far a bobble and the like stand out at the least, and how much of their width they spread. */
const PROUD = { bobble: 0.35, cluster: 0.25, puff: 0.3, popcorn: 0.55 };
const FAN = 0.5;

/** Which way is along, up and towards the person making it. */
export interface Frame {
	u: Vec;
	v: Vec;
	w: Vec;
}
export function frameOf(s: Placed): Frame {
	const flat = s.made.stitch === 'ch' && far(s.top, s.foot) < 1e-3;
	const u0 = unit(s.along, [1, 0, 0]);
	let v = unit(square(flat ? [0, 1, 0] : add(s.top, s.foot, -1), u0), [0, 0, 0]);
	if (!Math.hypot(...v)) v = unit(cross(s.out, u0));
	// In lace that lies flat, a chain lies flat too, rather than standing on its edge.
	if (s.made.stitch === 'ch' && Math.abs(dot(v, s.out)) > 0.9) v = unit(cross(u0, s.out), v);
	return { u: u0, v, w: cross(v, u0) };
}

/** `most` is how long it's given to settle. Seen from far off, less will do. Ribbing is folded last of all. */
export function strandOf(shape: Shape, most = 20, folded = true): Strand {
	const { stitches } = shape;
	const n = stitches.length;
	const guide: Vec[] = [];
	const owner: number[] = [];
	const marks: number[] = [];
	const bends: number[] = [];
	const cuts: number[] = [];
	const put = (i: number, ...ps: Vec[]) => {
		for (const p of ps) {
			guide.push(p);
			owner.push(i);
		}
	};
	if (!n)
		return {
			points: new Float32Array(),
			stitch: new Uint32Array(),
			ends: [0],
			tips: [0],
			along: new Float32Array(),
			breaks: []
		};

	const frames = stitches.map(frameOf);
	/** How tall each stitch is from where the hook went in, and how far that is below the top of the last row. */
	const sizes = stitches.map((s) => ({ tall: Math.max(far(s.top, s.foot), 0.5), drop: 0 }));
	/** Going back the other way, as a new row does. A ring of a few chains only has sharp corners. */
	const turns = (a: Vec, b: Vec) => dot(a, b) < -0.5;
	/** Where each stitch's last loop comes up, halfway to the next stitch. */
	const near = (i: number) => i + 1 < n && far(stitches[i].top, stitches[i + 1].top) < 1.6;
	const joinAfter = (i: number): Vec => {
		const { u } = frames[i];
		const turned = i + 1 < n && turns(u, frames[i + 1].u);
		return near(i) && !turned
			? mix(add(stitches[i].top, u, 0.5), add(stitches[i + 1].top, frames[i + 1].u, -0.5), 0.5)
			: add(stitches[i].top, u, 0.5);
	};
	const joinBefore = (i: number): Vec => {
		const { u } = frames[i];
		if (i > 0 && near(i - 1) && !turns(frames[i - 1].u, u)) return joinAfter(i - 1);
		// The first of a row starts as far back as it reaches forward.
		const reach = add(joinAfter(i), stitches[i].top, -1);
		return add(add(stitches[i].top, reach), u, -2 * dot(reach, u));
	};

	/** How a loop gets from the back of the work to where it comes up, one side of it. */
	type Way = (side: 1 | -1) => Vec[];
	/** A loop lying along the top, from where it comes up to where the next one holds it. */
	const link = (i: number, from: Vec, to: Vec, f: Frame, way: Way, onto = f) => {
		const u = unit(add(to, from, -1), f.u);
		const v = unit(square(f.v, u), f.v);
		const w = cross(v, u);
		const at = (s: number, y: number, z: number) => add(add(mix(from, to, s), v, y), w, z);
		put(i, ...way(1));
		put(i, at(0, -0.06, 0.1), at(0.2, 0.13, 0.17), at(0.6, 0.1, 0.27));
		put(
			i,
			at(1, -0.05, 0.27),
			dot(u, onto.u) < 0.3
				? // Round a sharp corner it has to lie the next loop's way, or that loop would miss it.
					add(add(to, onto.v, -0.05), onto.u, 0.42)
				: add(
						add(to, unit(add(v, onto.v)), -0.13),
						unit(add(u, onto.u)),
						0.32 + 0.35 * (1 - dot(u, onto.u))
					),
			at(1, -0.05, -0.27)
		);
		marks.push(guide.length);
		bends.push(guide.length - 2);
		put(i, at(0.6, 0.1, -0.27), at(0.2, 0.13, -0.17), at(0, -0.06, -0.1));
		put(i, ...way(-1).reverse());
	};

	// It starts with a tail, round in a ring for a magic ring.
	let way: Way;
	{
		const { u, v, w } = frames[0];
		const from = joinBefore(0);
		if (stitches[0].made.stitch !== 'ch' && shape.round) {
			const centre = stitches[0].foot.map(
				(_, k) =>
					stitches.filter((s) => s.row === 0).reduce((t, s) => t + s.foot[k], 0) /
					shape.into.filter((_, i) => stitches[i].row === 0).length
			) as Vec;
			for (let k = -1; k <= 9; k++) {
				const a = (-k / 8) * 2 * Math.PI;
				put(
					0,
					add(add(add(centre, u, 0.42 * Math.sin(a)), v, 0.42 * Math.cos(a)), w, k * 0.03 - 0.12)
				);
			}
		} else put(0, add(add(from, u, -1.6), v, -0.5), add(add(from, u, -0.8), v, -0.35));
		way = (side) => [add(add(from, v, -0.3), w, side * 0.1)];
	}

	for (let i = 0; i < n; i++) {
		const s = stitches[i];
		const f = frames[i];
		const from = joinBefore(i);
		const to = joinAfter(i);
		if (i > 0) {
			// The end of a row, or up to a taller round: a few chains to get there.
			const start = joinAfter(i - 1);
			const gap = far(start, from);
			if (gap > 4 || s.made.fresh) {
				cuts.push(guide.length);
				way = (side) => [add(add(from, f.v, -0.3), f.w, side * 0.1)];
			} else if (gap > 0.35 || s.made.chains) {
				const count = s.made.chains ?? Math.max(1, Math.round(gap / 0.8));
				const dir = unit(add(from, start, -1));
				const v = unit(square(frames[i - 1].u, dir), f.v);
				const turn: Frame = { u: dir, v, w: cross(v, dir) };
				for (let c = 0; c < count; c++) {
					const a = mix(start, from, c / count);
					const b = mix(start, from, (c + 1) / count);
					link(i, a, b, turn, way);
					marks.pop();
					bends.pop();
					way = (side) => [
						add(add(b, v, -0.26), turn.w, side * 0.1),
						add(add(b, v, -0.12), turn.w, side * 0.1)
					];
				}
			}
		}
		// Its end bends the way the next loop goes, so it stays under it on a tight round.
		const same = near(i) && !turns(f.u, frames[i + 1].u);
		link(i, from, to, f, way, same ? frames[i + 1] : f);
		const { stitch } = s.made;
		// Chains that stand in for a stitch are all there is of it.
		if (stitch === 'ch' || (s.made.chains && i > 0)) {
			// Round a sharp corner it comes up from inside the bend, so it's still under the loop.
			const next = same ? frames[i + 1] : f;
			const sharp = dot(f.u, next.u) < 0.3;
			const down = sharp ? unit(add(f.v, next.v)) : f.v;
			way = (side) => [
				add(add(add(to, down, sharp ? -0.36 : -0.3), f.w, side * 0.1), f.u, sharp ? 0 : -0.1)
			];
			continue;
		}

		const ring = !shape.into[i].length;
		const { bunch } = s.made;
		const post = ring ? undefined : s.made.post;
		const under = post ? stitches[shape.into[i][0]] : undefined;
		/** How far down the post below it goes around. */
		const drop0 = under ? postDrop(under.made) : 0;
		const tall = Math.max(far(s.top, s.foot) + drop0, 0.5);
		sizes[i] = { tall, drop: drop0 };
		let holes: { at: Vec; u: Vec }[] = ring
			? [{ at: add(s.foot, f.v, -0.1), u: f.u }]
			: shape.into[i].map((k) => {
					const b = stitches[k];
					if (post) {
						// A post leans towards the end of its stitch. Chains that stand for one are at its start.
						const aside = b.made.chains ? -0.5 : 0.35;
						const at = add(add(b.top, frames[k].u, aside), frames[k].v, -postDrop(b.made));
						return { at, u: f.u };
					}
					const under = b.made.stitch === 'ch' ? 0 : -0.26;
					return { at: add(b.top, frames[k].v, under), u: f.u };
				});
		// Between two groups it goes in the gap, under the tops of the stitches either side.
		if (s.made.gap && holes.length > 1)
			holes = [{ at: add(mix(holes[0].at, holes[1].at, 0.5), f.v, -0.3), u: f.u }];
		if (bunch) holes = Array.from({ length: bunch.of }, () => holes[0]);
		// Held down to the height of its neighbours, a bobble has to bow outwards. Toys are made with
		// the outside facing you. In rows it goes out the back, which is why bobbles are made on the
		// wrong side, except for a popcorn, which folds towards you.
		const bow = bunch
			? Math.max(PROUD[bunch.kind], Math.sqrt(tall * Math.max(0, HEIGHT[stitch] - tall))) *
				(shape.round || bunch.kind === 'popcorn' ? 1 : -1)
			: 0;
		// A puff's long loops that go out the back are laid from that side, so they don't cross the last.
		const front = bunch && bow < 0 && stitch === 'hdc' ? -1 : 1;
		// Stitches sharing a hole sit side by side in it.
		const share = s.made.share ? (s.made.share.at - (s.made.share.of + 1) / 2) * 0.3 : 0;
		/** A point in this stitch: along from its middle, how far up, and out towards the maker. */
		const inside =
			(foot: Vec, top: Vec, fan?: number) =>
			(x: number, y: number, z: number): Vec => {
				const all = add(top, foot, -1);
				const rise = dot(all, f.v);
				const t = y / tall;
				const lean = add(all, f.v, -rise);
				const at = add(add(foot, f.v, rise * t), lean, straighten(t));
				const out = fan !== undefined ? Math.sin(Math.PI * Math.min(1, Math.max(0, t))) : 0;
				return add(
					add(at, f.u, x + out * (fan ?? 0) * FAN),
					f.w,
					z * front + out * bow * (1 - 0.35 * (fan ?? 0) ** 2) + ribAt(s.made, y, tall, drop0)
				);
			};
		/** Under where its last loop comes up, so that loop is caught however far the stitch leans. */
		const top = add(to, f.u, -COLUMN);

		if (stitch === 'slst') {
			const at = inside(holes[0].at, top);
			put(i, at(-0.3, tall * 0.4, -0.34));
			way = (side) => [
				...(s.made.space
					? [
							at(share + side * 0.11, 0, -WIDE),
							at(share + side * 0.11, -UNDER, 0),
							at(share + side * 0.11, 0, WIDE)
						]
					: [at(share + side * 0.11, 0, -0.3), at(share + side * 0.11, 0, 0.26)]),
				at(0.42, tall * 0.7, side * 0.1)
			];
			continue;
		}
		const pulls = PULLS[stitch];
		const many = holes.length;
		/** Each loop of a bunch is a little higher than the last, but all end just under the top. */
		const drop = bunch ? 0.3 / many : 0.24;
		/** How high each pull happens. The last is just under the top. */
		const level = (p: number) => (tall - 0.12) * (p / pulls);
		holes.forEach((hole, h) => {
			const aside = many > 1 ? (h / (many - 1) - 0.5) * 0.3 : 0;
			const at = inside(hole.at, top, bunch ? (h / (many - 1)) * 2 - 1 : undefined);
			const lift = many > 1 ? -drop * (many - 1 - h) : 0;
			// Round the hook first, for the taller stitches: once for each pull that needs it.
			for (let k = 0; k < WRAPS[stitch]; k++) {
				const y = level(WRAPS[stitch] - k) + lift - 0.05;
				put(
					i,
					at(COLUMN - 0.42, y - 0.02, -0.3),
					at(COLUMN - 0.3, y, 0.02),
					at(COLUMN, y, 0.3),
					at(COLUMN + 0.3, y - 0.02, 0.02),
					at(COLUMN + 0.12, y - 0.1, -0.36)
				);
			}
			// A bobble's many loops keep to one side, clear of where the next stitch goes in.
			const x = share + aside - (bunch && bunch.kind !== 'popcorn' ? 0.15 : 0);
			// Through the hole and up as a loop, over, and back out the way it came.
			const y1 = level(1) + lift - (WRAPS[stitch] ? 0.32 : 0.16);
			// Around a space, it keeps clear of the chains in front and behind until it's past them.
			const { space } = s.made;
			const past = Math.min(0.45, y1 - 0.1);
			/** Once around the post, one way or the other, a little higher or lower than the last time. */
			const wrapPost = (side: 1 | -1): Vec[] => {
				const k = shape.into[i][h];
				const b = stitches[k];
				// The one below stands out too, when it was made this way, and leans back in line.
				const { tall: high, drop } = sizes[k];
				const own = ribAt(b.made, high - postDrop(b.made), high, drop);
				const out = post === 'front' ? 1 : -1;
				const z0 = own * Math.sign(dot(frames[k].w, f.w));
				const at = (x: number, z: number) =>
					add(add(add(hole.at, f.u, x), f.v, share * 0.7 + side * 0.11), f.w, z0 + z * out);
				const all = [
					at(BESIDE, 0.35),
					at(BESIDE, -0.15),
					at(0, -BEHIND),
					at(-BESIDE, -0.15),
					at(-BESIDE, 0.35)
				];
				return side > 0 ? all : all.reverse();
			};
			const loop = (y0: number, y: number, deep: boolean) => {
				const base = deep ? x : COLUMN;
				const low = deep ? 0.11 : 0.1;
				const clear = deep && space;
				/** Where it starts to narrow towards the top. */
				const narrow = mix([clear ? past : y0, 0, 0], [y, 0, 0], 0.6)[0];
				if (deep && post) put(i, ...wrapPost(1));
				else if (clear)
					put(
						i,
						at(base - low, past, -WIDE),
						at(base - low, -UNDER, -WIDE * 0.6),
						at(base - low, -UNDER, WIDE * 0.6),
						at(base - low, past, WIDE)
					);
				else
					put(
						i,
						at(base - low, y0, deep ? -0.32 : 0),
						at(base - low, y0 + (deep ? 0 : 0.2), deep ? 0.24 : 0.2)
					);
				put(i, at(COLUMN - 0.28, narrow, 0.3), at(COLUMN - 0.3, y, 0.08));
				put(i, at(COLUMN, y - 0.02, -0.28));
				put(i, at(COLUMN + 0.3, y, 0.08), at(COLUMN + 0.28, narrow, 0.3));
				if (deep && post) put(i, ...wrapPost(-1));
				else if (clear)
					put(
						i,
						at(base + low, past, WIDE),
						at(base + low, -UNDER, WIDE * 0.6),
						at(base + low, -UNDER, -WIDE * 0.6),
						at(base + low, past, -WIDE)
					);
				else
					put(
						i,
						at(base + low, y0 + (deep ? 0 : 0.2), deep ? 0.24 : 0.2),
						at(base + low, y0, deep ? -0.32 : 0)
					);
			};
			loop(0, y1, true);
			for (let p = 1; p < pulls; p++) {
				// Up the back, and through what's on the hook.
				const y0 = level(p) - 0.3;
				put(i, at(COLUMN - 0.1, y0 - 0.2, -0.36));
				loop(y0 + 0.1, level(p + 1) + lift - (WRAPS[stitch] > p ? 0.32 : 0.16), false);
				put(i, at(COLUMN + 0.1, y0 - 0.2, -0.36));
			}
			// The parts of a popcorn are whole stitches, so each has a top of its own, folded forwards.
			if (bunch?.kind === 'popcorn' && h < many - 1)
				put(
					i,
					at(COLUMN - 0.12, tall - 0.1, 0.1),
					at(COLUMN - 0.2, tall - 0.05, 0.95),
					at(COLUMN + 0.2, tall - 0.05, 0.95),
					at(COLUMN + 0.12, tall - 0.1, 0.1)
				);
		});
		const at = inside(holes.at(-1)!.at, top);
		const y = tall - (bunch ? 0.3 : 0.5 + (many - 1) * drop) - (stitch === 'hdc' ? 0.18 : 0);
		way = (side) => [at(COLUMN, y, -0.36 + side * 0.02), at(0.2, y + 0.1, side * 0.1)];
	}
	// The last loop, and the end pulled through it.
	{
		const f = frames[n - 1];
		const from = joinAfter(n - 1);
		put(
			n - 1,
			...way(1),
			add(from, f.v, 0.05),
			add(add(from, f.v, 0.35), f.u, 0.25),
			add(add(from, f.v, 0.45), f.u, 0.9)
		);
		marks.push(guide.length);
		bends.push(guide.length - 1);
	}
	const strand = smooth(guide, owner, marks, bends, cuts);
	settle(strand, most);
	if (folded && stitches.some((t) => t.made.post)) fold(strand, stitches, frames);
	return strand;
}

/** How far post stitches move out to the side they stand on once the yarn lies still. */
const FOLD = 0.5;
/**
 * Folds the fabric in and out where front and back post stitches stand side by side, as ribbing
 * does. The whole of one place moves together, whichever stitch its yarn belongs to, so nothing
 * that's looped comes undone.
 */
function fold(
	{ points: p, stitch }: Strand,
	stitches: readonly Placed[],
	frames: readonly Frame[]
) {
	const size = 1.6;
	const cell = (x: number, y: number, z: number) =>
		`${Math.floor(x / size)},${Math.floor(y / size)},${Math.floor(z / size)}`;
	const near = new Map<string, number[]>();
	const middles = stitches.map((s) => mix(s.foot, s.top, 0.6));
	middles.forEach((m, i) => {
		for (let a = -1; a <= 1; a++)
			for (let b = -1; b <= 1; b++)
				for (let c = -1; c <= 1; c++) {
					const key = cell(m[0] + a * size, m[1] + b * size, m[2] + c * size);
					const there = near.get(key);
					if (there) there.push(i);
					else near.set(key, [i]);
				}
	});
	for (let k = 0; k < stitch.length; k++) {
		const at: Vec = [p[3 * k], p[3 * k + 1], p[3 * k + 2]];
		let [x, y, z, all] = [0, 0, 0, 1e-6];
		for (const i of near.get(cell(...at)) ?? []) {
			const { u, v, w } = frames[i];
			const d = add(at, middles[i], -1);
			const g = Math.exp(-((dot(d, u) / 0.38) ** 2) - (dot(d, v) / 0.7) ** 2);
			const { post } = stitches[i].made;
			const by = !post ? 0 : post === 'front' ? g : -g;
			all += g;
			x += w[0] * by;
			y += w[1] * by;
			z += w[2] * by;
		}
		p[3 * k] += (x / all) * FOLD;
		p[3 * k + 1] += (y / all) * FOLD;
		p[3 * k + 2] += (z / all) * FOLD;
	}
}

/** A smooth line through the guide points, with points along it at an even spacing. */
function smooth(
	guide: Vec[],
	owner: number[],
	marks: number[],
	bends: number[],
	cuts: number[]
): Strand {
	const points: number[] = [];
	const stitch: number[] = [];
	const along: number[] = [];
	const breaks: number[] = [];
	const startOf: number[] = [];
	const cut = new Set(cuts);
	let length = 0;
	const lay = (p: Vec, o: number) => {
		points.push(...p);
		stitch.push(o);
		along.push(length);
	};
	for (let i = 0; i < guide.length; i++) {
		startOf.push(stitch.length);
		if (cut.has(i)) breaks.push(stitch.length);
		const b = guide[i];
		const last = i === guide.length - 1 || cut.has(i + 1);
		if (last) {
			lay(b, owner[i]);
			continue;
		}
		const c = guide[i + 1];
		const a = i === 0 || cut.has(i) ? add(b, add(c, b, -1), -1) : guide[i - 1];
		const d = i + 2 >= guide.length || cut.has(i + 2) ? add(c, add(c, b, -1)) : guide[i + 2];
		const span = far(b, c);
		const steps = Math.max(1, Math.round(span * FINE));
		// Centripetal, so tight bends don't overshoot into a kink.
		const ab = Math.sqrt(far(a, b)) || 1e-3;
		const bc = Math.sqrt(span) || 1e-3;
		const cd = Math.sqrt(far(c, d)) || 1e-3;
		const m1 = [0, 1, 2].map(
			(k) => ((b[k] - a[k]) / ab - (c[k] - a[k]) / (ab + bc) + (c[k] - b[k]) / bc) * bc
		);
		const m2 = [0, 1, 2].map(
			(k) => ((c[k] - b[k]) / bc - (d[k] - b[k]) / (bc + cd) + (d[k] - c[k]) / cd) * bc
		);
		let before = b;
		for (let t = 0; t < steps; t++) {
			const x = t / steps;
			const p = [0, 1, 2].map((k) => {
				const e = 2 * b[k] - 2 * c[k] + m1[k] + m2[k];
				const g = -3 * b[k] + 3 * c[k] - 2 * m1[k] - m2[k];
				return ((e * x + g) * x + m1[k]) * x + b[k];
			}) as Vec;
			length += far(before, p);
			lay(p, owner[i]);
			before = p;
		}
		length += far(before, c);
	}
	return {
		points: Float32Array.from(points),
		stitch: Uint32Array.from(stitch),
		ends: marks.map((m) => startOf[m] ?? stitch.length - 1),
		tips: bends.map((b) => startOf[b]),
		along: Float32Array.from(along),
		breaks
	};
}

/**
 * Lets the yarn settle, so it lies against itself instead of passing through. Every point is pushed
 * off the yarn it overlaps and held by the yarn either side of it. No push is longer than half the
 * yarn, so a strand can never jump over another and undo a loop.
 */
export function settle({ points: p, along, breaks }: Strand, most: number) {
	const n = along.length;
	// A big piece is seen from further off, so it settles for less and a phone isn't kept waiting.
	const turns = Math.max(4, Math.min(most, Math.round(240000 / n)));
	const wide = HOLD * 2;
	const rest = p.slice();
	const push = new Float32Array(n * 3);
	const hits = new Uint8Array(n);
	/** Points close enough to touch before they're looked for again, two at a time. */
	let pairs = new Int32Array(n * 8);
	let found = 0;
	const reach = wide * 1.35;
	const next = new Int32Array(n);
	const size = 1 << Math.ceil(Math.log2(Math.max(n * 2, 16)));
	const first = new Int32Array(size);
	const look = () => {
		found = 0;
		first.fill(-1);
		for (let i = 0; i < n; i++) {
			const px = p[3 * i];
			const py = p[3 * i + 1];
			const pz = p[3 * i + 2];
			const x = Math.floor(px / reach);
			const y = Math.floor(py / reach);
			const z = Math.floor(pz / reach);
			let here = 0;
			// Only what's already been put in the grid, so each pair is met once.
			for (let a = x - 1; a <= x + 1; a++)
				for (let b = y - 1; b <= y + 1; b++)
					for (let c = z - 1; c <= z + 1; c++) {
						const h =
							(Math.imul(a, 73856093) ^ Math.imul(b, 19349663) ^ Math.imul(c, 83492791)) &
							(size - 1);
						if (a === x && b === y && c === z) here = h;
						for (let j = first[h]; j >= 0; j = next[j]) {
							const dx = px - p[3 * j];
							const dy = py - p[3 * j + 1];
							const dz = pz - p[3 * j + 2];
							if (dx * dx + dy * dy + dz * dz >= reach * reach || along[i] - along[j] < 0.5)
								continue;
							if (found + 2 > pairs.length) {
								const more = new Int32Array(pairs.length * 2);
								more.set(pairs);
								pairs = more;
							}
							pairs[found++] = i;
							pairs[found++] = j;
						}
					}
			next[i] = first[here];
			first[here] = i;
		}
	};
	const loose = new Set(breaks);
	for (let t = 0; t < turns; t++) {
		if (t % 4 === 0) look();
		push.fill(0);
		hits.fill(0);
		for (let k = 0; k < found; k += 2) {
			const i = pairs[k];
			const j = pairs[k + 1];
			const dx = p[3 * i] - p[3 * j];
			const dy = p[3 * i + 1] - p[3 * j + 1];
			const dz = p[3 * i + 2] - p[3 * j + 2];
			const d2 = dx * dx + dy * dy + dz * dz;
			if (d2 >= wide * wide || d2 < 1e-10) continue;
			const f = (wide / Math.sqrt(d2) - 1) * 0.5;
			push[3 * i] += dx * f;
			push[3 * i + 1] += dy * f;
			push[3 * i + 2] += dz * f;
			push[3 * j] -= dx * f;
			push[3 * j + 1] -= dy * f;
			push[3 * j + 2] -= dz * f;
			hits[i]++;
			hits[j]++;
		}
		for (let i = 0; i < n; i++) {
			const f = hits[i] ? Math.min(1, 1.5 / hits[i]) : 0;
			let x = push[3 * i] * f;
			let y = push[3 * i + 1] * f;
			let z = push[3 * i + 2] * f;
			const l = Math.hypot(x, y, z);
			const most = HOLD * 0.5;
			if (l > most) {
				x *= most / l;
				y *= most / l;
				z *= most / l;
			}
			p[3 * i] += x + (rest[3 * i] - p[3 * i]) * 0.02;
			p[3 * i + 1] += y + (rest[3 * i + 1] - p[3 * i + 1]) * 0.02;
			p[3 * i + 2] += z + (rest[3 * i + 2] - p[3 * i + 2]) * 0.02;
		}
		// Yarn bends gently, so each point eases towards the middle of its neighbours.
		for (let k = 0; k < 3; k++) {
			let before = p[k];
			for (let i = 1; i < n - 1; i++) {
				const here = p[3 * i + k];
				if (!loose.size || (!loose.has(i) && !loose.has(i + 1)))
					p[3 * i + k] = here * 0.7 + (before + p[3 * i + 3 + k]) * 0.15;
				before = here;
			}
		}
	}
	for (let i = 1; i < n; i++)
		along[i] =
			along[i - 1] +
			(loose.has(i)
				? 0
				: Math.hypot(
						p[3 * i] - p[3 * i - 3],
						p[3 * i + 1] - p[3 * i - 2],
						p[3 * i + 2] - p[3 * i - 1]
					));
}
