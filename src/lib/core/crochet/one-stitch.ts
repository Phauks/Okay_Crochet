/**
 * One stitch being made, as a run of moments. In each, the hook is somewhere and the one length of
 * yarn has a shape, given by the same number of points every time, so a drawing can move smoothly
 * from one moment to the next. The yarn is always a single line: from the last stitch, through
 * every loop in the order it's made, to the ball.
 *
 * One unit is a stitch wide. The work faces +z, and grows to the left (-x), as it does in the
 * right hand.
 */
export type Point = readonly [x: number, y: number, z: number];

export interface Moment {
	/** Which of the lesson's written steps this belongs to. */
	step: number;
	/** The end of the hook. It always points along `AIM`. */
	tip: Point;
	yarn: Point[];
	/** How wide the magic ring is open, when there is one. */
	ring?: number;
}

export interface OneStitch {
	moments: Moment[];
	/** How tall the finished stitch is. */
	height: number;
	/** What's already there: rows of stitches, a chain, or nothing but a ring. */
	on: 'rows' | 'chain' | 'ring';
}

/** Which way the hook points: to the left, and away through the work. */
export const AIM: Point = [-0.8, 0, -0.6];
/** Across the hook, to its back. */
const BACK: Point = [0.6, 0, -0.8];
/** How far a loop on the hook stands from the middle of it. */
const ROUND = 0.31;
/** Where the hook goes through the stitch below. */
const holeAt = (x: number): Point => [x, -0.2, 0];
const BALL: Point = [-2.6, 0.9, -1.7];

const add = (a: Point, b: Point, by = 1): Point => [
	a[0] + b[0] * by,
	a[1] + b[1] * by,
	a[2] + b[2] * by
];
const mix = (a: Point, b: Point, t: number): Point => [
	a[0] + (b[0] - a[0]) * t,
	a[1] + (b[1] - a[1]) * t,
	a[2] + (b[2] - a[2]) * t
];

type Loop =
	/** Still part of the yarn from the ball. */
	| { is: 'loose' }
	/** Laid over the hook, not pulled through anything. */
	| { is: 'over'; at: number }
	/** Round the hook, rising from `from`. */
	| { is: 'held'; at: number; from: Point; hole?: Point }
	/** Off the hook and part of the work, just as it lies. */
	| { is: 'set'; shape: Point[]; hole?: Point };

/** Points in each loop, and in the way to it from the one before. */
const EACH = 7;

function draw(start: Point[], loops: readonly Loop[], tip: Point): Point[] {
	const out: Point[] = [...start];
	/** Where the last loop went back through the work, if it did. */
	let left: Point | undefined;
	const loose = loops.filter((l) => l.is === 'loose').length;
	for (const loop of loops) {
		if (loop.is === 'loose') break;
		let shape: Point[];
		if (loop.is === 'set') shape = loop.shape;
		else {
			const mid = add(tip, AIM, -loop.at);
			const back = add(mid, BACK, ROUND);
			const front = add(mid, BACK, -ROUND);
			const top = add(mid, [0, 1, 0], ROUND);
			if (loop.is === 'over')
				shape = [
					add(back, [0, -0.12, 0]),
					add(mix(back, top, 0.6), [0, 0.1, 0]),
					add(mix(front, top, 0.6), [0, 0.1, 0]),
					add(front, [0, -0.12, 0]),
					add(mid, [0, -1, 0], ROUND)
				];
			else
				shape = [
					mix(add(loop.from, BACK, 0.1), back, 0.55),
					add(back, [0, 0.05, 0]),
					top,
					add(front, [0, 0.05, 0]),
					mix(add(loop.from, BACK, -0.1), front, 0.45)
				];
		}
		const last = out.at(-1)!;
		const hole = 'hole' in loop ? loop.hole : undefined;
		if (hole) out.push(add(hole, [0.12, 0.1, -0.36]), add(hole, [0.05, 0, -0.02]));
		else if (left) out.push(add(left, [-0.05, 0, -0.02]), add(left, [-0.12, 0.2, -0.36]));
		else out.push(mix(last, shape[0], 0.33), mix(last, shape[0], 0.67));
		out.push(...shape);
		left = hole;
	}
	const rest = loose * EACH + 4;
	const from = out.at(-1)!;
	const via: Point = left ? add(left, [-0.25, 0.15, -0.6]) : add(from, [-0.45, 0.02, -0.45]);
	for (let i = 1; i <= rest; i++) {
		const t = i / rest;
		out.push(mix(mix(from, via, t), mix(via, BALL, t), t));
	}
	return out;
}

/** The hook, the loops on it and the yarn, moved on one action at a time. */
class Work {
	readonly moments: Moment[] = [];
	readonly #loops: Loop[] = [];
	/** Loops on the hook, the newest first. */
	#on: number[] = [];
	#tip: Point;
	#made = 0;
	#start: Point[];
	readonly #height: number;
	/** The middle of the stitch being made, and the hole it's going in. */
	x = 0;
	hole: Point = holeAt(0);
	ring?: number;

	constructor(height: number, loops: number, live: boolean) {
		this.#height = height;
		for (let i = 0; i < loops; i++) this.#loops.push({ is: 'loose' });
		this.#start = live
			? [
					[1.1, height - 0.45, -0.12],
					[0.75, height - 0.12, -0.1]
				]
			: [
					[0.5, -0.28, 0.02],
					[0.3, -0.06, 0.02]
				];
		this.#tip = this.#resting();
		if (live) this.#hold({ from: [0.5, height, 0] });
	}

	/** Above the work, with the newest loop just over the end of the last stitch. */
	#resting(y = this.#height + 0.42): Point {
		return add([this.x + 0.2, y, 0.32], AIM, 0.55);
	}
	#hold(how: { from: Point; hole?: Point }) {
		this.#on.unshift(this.#made);
		this.#loops[this.#made++] = { is: 'held', at: 0, ...how };
	}
	/** Spaces the loops along the hook, the newest nearest its end. */
	#space(first: number) {
		this.#on.forEach((n, i) => {
			const l = this.#loops[n];
			if (l.is === 'held' || l.is === 'over') this.#loops[n] = { ...l, at: first + i * 0.4 };
		});
	}
	moment(step: number) {
		this.moments.push({
			step,
			tip: this.#tip,
			yarn: draw(this.#start, this.#loops, this.#tip),
			...(this.ring !== undefined && { ring: this.ring })
		});
	}

	rest(step: number) {
		this.#space(0.5);
		this.moment(step);
	}
	/** Lays the yarn over the hook and keeps it there, for a taller stitch. */
	wrap(step: number) {
		this.#over(step);
		this.#on.unshift(this.#made - 1);
		this.rest(step);
	}
	#over(step: number) {
		this.#loops[this.#made++] = { is: 'over', at: 0.2 };
		this.moment(step);
	}
	into(step: number, hole: Point) {
		this.hole = hole;
		this.#tip = add(add(hole, [0.3, 0.05, 0.5]), AIM, 0.25);
		this.#space(0.75);
		this.moment(step);
		this.#tip = add(hole, AIM, 0.75);
		this.#space(1.25);
		this.moment(step);
	}
	/** Catches the yarn behind the work and brings it back to the front. */
	pullUp(step: number) {
		this.#over(step);
		this.#made--;
		this.#hold({ from: add(this.hole, [0, 0.05, 0.1]), hole: this.hole });
		this.#tip = this.#resting(Math.max(0.5, this.#height * 0.45));
		this.rest(step);
	}
	/** Catches the yarn and draws it through loops on the hook, which come off as part of the work. */
	through(step: number, count: number, low: number, high: number, link = false) {
		this.#over(step);
		const n = this.#made - 1;
		const { x, hole } = this;
		const lean = (y: number) => hole[0] + (x - hole[0]) * Math.min(1, y / this.#height);
		this.#on.splice(0, count).forEach((k) => {
			const l = this.#loops[k];
			const own = l.is === 'held' ? l.hole : undefined;
			const foot = own ? own[0] : lean(low);
			const shape: Point[] =
				link && k === this.#before
					? this.#link(high)
					: l.is === 'over'
						? this.#bar(lean((low + high) / 2), (low + high) / 2)
						: [
								[foot + 0.09, low + 0.12, 0.13],
								[lean(high) + 0.32, high - 0.28, 0.17],
								[lean(high), high - 0.08, -0.05],
								[lean(high) - 0.32, high - 0.28, 0.17],
								[foot - 0.09, low + 0.12, 0.13]
							];
			this.#loops[k] = { is: 'set', shape, ...(own && { hole: own }) };
		});
		const end = link ? this.#end : lean(high);
		this.#on.unshift(n);
		this.#loops[n] = { is: 'held', at: 0, from: [end, high, 0.02] };
		this.#tip = this.#resting(high + 0.42);
		this.rest(step);
		if (link) this.#before = n;
	}
	/** Draws the yarn through the work and the loop on the hook in one go. */
	slip(step: number) {
		const [live] = this.#on;
		this.#made--;
		this.#on = [];
		this.#loops[live] = { is: 'set', shape: this.#link(this.#height) };
		this.#hold({ from: [-0.5, this.#height, 0.02], hole: this.hole });
		this.#tip = this.#resting();
		this.rest(step);
	}
	catch(step: number) {
		this.#over(step);
	}
	/** Starts a new stitch from the loop that's on the hook now. */
	fresh() {
		this.#before = this.#on[0];
	}
	/** The loop that was on the hook when this stitch began, which ends up lying along its top. */
	#before = 0;
	#from = 0.5;
	#end = -0.5;
	/** Says where the top of the next stitch lies. */
	top(from: number, to: number) {
		this.#from = from;
		this.#end = to;
		this.x = (from + to) / 2;
	}
	#link(y: number): Point[] {
		const [a, b] = [this.#from, this.#end];
		const mid = (a + b) / 2;
		return [
			[a - 0.05, y, 0.12],
			[mid, y + 0.03, 0.18],
			[b - 0.02, y, 0.02],
			[mid, y + 0.03, -0.17],
			[a - 0.1, y - 0.06, -0.17]
		];
	}
	#bar(x: number, y: number): Point[] {
		return [
			[x + 0.24, y - 0.12, -0.12],
			[x + 0.27, y - 0.05, 0.12],
			[x, y + 0.04, 0.27],
			[x - 0.25, y + 0.1, 0.12],
			[x - 0.2, y + 0.08, -0.14]
		];
	}
}

/** Single crochet and its taller cousins: `wraps` before going in, then `counts` loops at a time. */
function tall(height: number, wraps: number, all = false): OneStitch {
	const w = new Work(height, wraps + (all ? 0 : wraps) + 3, true);
	w.rest(0);
	for (let i = 0; i < wraps; i++) w.wrap(0);
	w.into(0, holeAt(0));
	w.pullUp(1);
	const pulls = all ? 1 : wraps + 1;
	for (let i = 0; i < pulls; i++) {
		// The how-to for the tallest stitch says its three pulls in one step.
		const step = wraps === 2 ? 2 : 2 + i;
		const last = i === pulls - 1;
		const [low, high] = [(height * i) / pulls, (height * (i + 1)) / pulls];
		w.through(step, all ? wraps + 2 : 2, low, high, last);
	}
	return { moments: w.moments, height, on: 'rows' };
}

function increase(): OneStitch {
	const w = new Work(1, 5, true);
	w.rest(0);
	w.into(0, holeAt(0));
	w.pullUp(0);
	w.through(0, 2, 0, 1, true);
	w.top(-0.5, -1.5);
	w.into(1, holeAt(0));
	w.pullUp(1);
	w.through(1, 2, 0, 1, true);
	w.moment(2);
	return { moments: w.moments, height: 1, on: 'rows' };
}

function decrease(): OneStitch {
	const w = new Work(1, 4, true);
	w.top(0.5, -1.2);
	w.x = 0;
	w.rest(0);
	w.into(0, holeAt(0));
	w.pullUp(0);
	w.into(1, holeAt(-1));
	w.pullUp(1);
	w.top(0.5, -1.2);
	w.through(2, 3, 0, 1, true);
	return { moments: w.moments, height: 1, on: 'rows' };
}

function chain(): OneStitch {
	const w = new Work(0, 2, true);
	w.rest(0);
	w.through(2, 1, 0, 0, true);
	w.moments.at(-2)!.step = 1;
	w.moment(3);
	return { moments: w.moments, height: 0, on: 'chain' };
}

function slip(): OneStitch {
	const w = new Work(0.16, 2, true);
	w.rest(0);
	w.into(0, holeAt(0));
	w.catch(1);
	w.slip(2);
	return { moments: w.moments, height: 0.16, on: 'rows' };
}

function magicRing(): OneStitch {
	const w = new Work(1, 4, false);
	w.ring = 1;
	w.rest(0);
	w.into(1, holeAt(0));
	w.pullUp(1);
	w.top(0.5, 0);
	w.x = 0.35;
	w.through(2, 1, 0, 0.9, false);
	w.top(0.35, -0.6);
	w.fresh();
	w.into(3, holeAt(-0.1));
	w.pullUp(3);
	w.through(3, 2, 0, 1, true);
	w.ring = 0.3;
	w.moment(4);
	return { moments: w.moments, height: 1, on: 'ring' };
}

const MAKERS: Record<string, () => OneStitch> = {
	chain,
	'magic-ring': magicRing,
	'slip-stitch': slip,
	'single-crochet': () => tall(1, 0),
	'half-double-crochet': () => tall(1.45, 1, true),
	'double-crochet': () => tall(2, 1),
	'treble-crochet': () => tall(2.8, 2),
	increase,
	decrease
};

/** The making of one stitch, for a lesson that teaches a stitch. */
export const oneStitch = (lesson: string): OneStitch | undefined => MAKERS[lesson]?.();
