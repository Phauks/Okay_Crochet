/**
 * Puts the words a text reader found on a page back into reading order. Tesseract reads letters
 * well but often runs straight across two columns, so its own line order is ignored: lines are
 * rebuilt from where each word sits, allowing for a page photographed at an angle.
 */
export interface Word {
	text: string;
	x0: number;
	y0: number;
	x1: number;
	y1: number;
	/** The reader's own line, used only to measure how the page tilts. */
	line: number;
	/** How sure the reader is, 0 to 100. */
	sure?: number;
}

interface Placed extends Word {
	/** Middle, once the tilt is taken out. */
	y: number;
	h: number;
}

/** Two readings of one spot share at least this much of the smaller word. */
const OVER = 0.6;
/** A column gap is at least this many text heights wide. */
const GUTTER = 1.3;
/** Two words of one line are never this many text heights apart, so a row with less than this at the gap runs across. */
const SPACE = 0.7;
/** A column is at least this many text heights wide; anything narrower is the end of its neighbour's lines. */
const COLUMN = 7;
/** Rows that must show the gap before it counts as one. */
const MIN_ROWS = 3;

const median = (n: number[]) => n.toSorted((a, b) => a - b)[Math.floor(n.length / 2)] ?? 0;

/** How a page's lines slope. A page curls and folds, so the slope is known at several heights. */
export interface Tilt {
	/** From the top down. */
	knots: { y: number; slope: number }[];
	/** The x where a line's height is measured. */
	middle: number;
}

/** The slope at one height, eased between the heights where it's known. */
export function slopeAt({ knots }: Tilt, y: number): number {
	const next = knots.findIndex((k) => k.y > y);
	if (next < 0) return knots.at(-1)?.slope ?? 0;
	if (next === 0) return knots[0].slope;
	const a = knots[next - 1];
	const b = knots[next];
	return a.slope + ((b.slope - a.slope) * (y - a.y)) / (b.y - a.y);
}

/** Lines this many text heights away still have a say in the slope. */
const REACH = 6;

export function tiltOf(words: readonly Word[]): Tilt {
	const lines = Map.groupBy(words, (w) => w.line);
	const h = median(words.map((w) => w.y1 - w.y0));
	const samples: { y: number; slope: number; weight: number }[] = [];
	for (const line of lines.values()) {
		if (line.length < 3) continue;
		const xs = line.map((w) => (w.x0 + w.x1) / 2);
		const ys = line.map((w) => (w.y0 + w.y1) / 2);
		const mx = xs.reduce((a, b) => a + b) / xs.length;
		const my = ys.reduce((a, b) => a + b) / ys.length;
		const spread = xs.reduce((s, x) => s + (x - mx) ** 2, 0);
		if (spread < (h * 4) ** 2) continue;
		samples.push({
			y: my,
			slope: xs.reduce((s, x, i) => s + (x - mx) * (ys[i] - my), 0) / spread,
			weight: Math.sqrt(spread)
		});
	}
	const middle = !words.length
		? 0
		: (Math.min(...words.map((w) => w.x0)) + Math.max(...words.map((w) => w.x1))) / 2;
	const typical = median(samples.map((s) => s.slope));
	const kept = samples
		.filter((s) => Math.abs(s.slope - typical) < 0.12)
		.toSorted((a, b) => a.y - b.y);
	const knots: Tilt['knots'] = [];
	for (const { y } of kept) {
		if (knots.length && y - knots.at(-1)!.y < h * 2) continue;
		const near = kept
			.map((s) => ({ ...s, pull: s.weight * Math.exp(-(((s.y - y) / (h * REACH)) ** 2)) }))
			.filter((s) => s.pull > s.weight * 0.02);
		const local = median(near.map((s) => s.slope));
		const agree = near.filter((s) => Math.abs(s.slope - local) < 0.03);
		const total = agree.reduce((sum, s) => sum + s.pull, 0);
		knots.push({ y, slope: agree.reduce((sum, s) => sum + s.slope * s.pull, 0) / total });
	}
	return { knots, middle };
}

/**
 * Leaves out what was "read" in the cloth or table around a photographed page. Real print comes in
 * lines the reader is sure of; anything beyond where those lines reach is dropped.
 */
export function onThePage(words: readonly Word[]): Word[] {
	const sureOf = (w: Word) => (w.sure ?? 100) >= 80 && /[a-z]{2}|\d/i.test(w.text);
	const typical = median(words.filter(sureOf).map((w) => w.y1 - w.y0));
	const print = [...Map.groupBy(words, (w) => w.line).values()].flatMap((line) => {
		const good = line.filter((w) => sureOf(w) && w.y1 - w.y0 < typical * 2);
		if (good.length < 4 || good.length < line.length * 0.5) return [];
		return [
			{
				y: median(good.map((w) => (w.y0 + w.y1) / 2)),
				x0: Math.min(...good.map((w) => w.x0)),
				x1: Math.max(...good.map((w) => w.x1))
			}
		];
	});
	if (print.length < 3) return [...words];
	const h = typical;
	return words.filter((w) => {
		const height = w.y1 - w.y0;
		if (height > h * 3 || height < h * 0.2) return false;
		const y = (w.y0 + w.y1) / 2;
		const x = (w.x0 + w.x1) / 2;
		const beside = print.filter((p) => Math.abs(p.y - y) < h * 10);
		if (!beside.some((p) => Math.abs(p.y - y) < h * 6)) return false;
		// The second furthest line sets each edge, so one stray reading can't move it.
		const starts = beside.map((p) => p.x0).toSorted((a, b) => a - b);
		const ends = beside.map((p) => p.x1).toSorted((a, b) => b - a);
		return x > (starts[1] ?? starts[0]) - h * 2 && x < (ends[1] ?? ends[0]) + h * 5;
	});
}

function flatten(words: readonly Word[]): Placed[] {
	const h = median(words.map((w) => w.y1 - w.y0));
	const tilt = tiltOf(words);
	return words.map((w) => {
		const y = (w.y0 + w.y1) / 2;
		return { ...w, h, y: y - slopeAt(tilt, y) * ((w.x0 + w.x1) / 2 - tilt.middle) };
	});
}

function rowsOf(words: readonly Placed[]): Placed[][] {
	const rows: Placed[][] = [];
	for (const w of words.toSorted((p, q) => p.y - q.y)) {
		const row = rows.at(-1);
		if (row && w.y - median(row.map((r) => r.y)) < w.h * 0.6) row.push(w);
		else rows.push([w]);
	}
	return rows.map((r) => r.toSorted((p, q) => p.x0 - q.x0));
}

interface Gutter {
	at: (y: number) => number;
	score: number;
}

/** The clearest slanted gap running down the page, if there is one. */
function gutterOf(rows: readonly Placed[][]): Gutter | undefined {
	const all = rows.flat();
	if (all.length < 8) return undefined;
	const left = Math.min(...all.map((w) => w.x0));
	const right = Math.max(...all.map((w) => w.x1));
	const top = all.reduce((m, w) => Math.min(m, w.y), Infinity);
	const bottom = all.reduce((m, w) => Math.max(m, w.y), -Infinity);
	const mid = (top + bottom) / 2;
	const h = all[0].h;
	let best: Gutter | undefined;
	for (let x = left + (right - left) * 0.2; x < left + (right - left) * 0.85; x += h * 0.4) {
		for (let lean = -0.4; lean <= 0.4; lean += 0.04) {
			const at = (y: number) => x + lean * (y - mid);
			let split = 0;
			let crossed = 0;
			let room = 0;
			let lefts = 0;
			let rights = 0;
			const wide: [number[], number[]] = [[], []];
			for (const row of rows) {
				const g = at(row[0].y);
				const l = row.filter((w) => (w.x0 + w.x1) / 2 < g).at(-1);
				const r = row.find((w) => (w.x0 + w.x1) / 2 >= g);
				if (l) {
					lefts++;
					wide[0].push(l.x1 - row[0].x0);
				}
				if (r) {
					rights++;
					wide[1].push(row.at(-1)!.x1 - r.x0);
				}
				const gapL = l ? g - l.x1 : Infinity;
				const gapR = r ? r.x0 - g : Infinity;
				if (gapL < 0 || gapR < 0 || (l && r && gapL + gapR < h * GUTTER)) crossed++;
				else {
					if (l && r) split++;
					room += Math.min(gapL, gapR, h * 1.5) / h;
				}
			}
			if (split < MIN_ROWS || Math.min(lefts, rights) < MIN_ROWS) continue;
			if (wide.some((n) => median(n) < h * COLUMN)) continue;
			const score = split * 2 - crossed * 1.5 + room * 0.5;
			if (split > crossed * 0.6 && score > (best?.score ?? 0)) best = { at, score };
		}
	}
	return best;
}

/** The page in blocks, in the order a person reads them: each column, and each band across the page. */
function blocksOf(words: readonly Placed[], depth = 0): Placed[][] {
	const rows = rowsOf(words);
	const gutter = depth < 2 ? gutterOf(rows) : undefined;
	if (!gutter) return words.length ? [[...words]] : [];
	const out: Placed[][] = [];
	let across: Placed[] = [];
	let l: Placed[] = [];
	let r: Placed[] = [];
	const endColumns = () => {
		out.push(...blocksOf(l, depth + 1), ...blocksOf(r, depth + 1));
		l = [];
		r = [];
	};
	const endAcross = () => {
		if (across.length) out.push(across);
		across = [];
	};
	for (const row of rows) {
		const g = gutter.at(row[0].y);
		const a = row.filter((w) => (w.x0 + w.x1) / 2 < g);
		const b = row.filter((w) => (w.x0 + w.x1) / 2 >= g);
		const over =
			row.some((w) => w.x0 < g && w.x1 > g) ||
			(a.length && b.length && b[0].x0 - a.at(-1)!.x1 < row[0].h * SPACE);
		if (over) {
			endColumns();
			across.push(...row);
		} else {
			endAcross();
			l.push(...a);
			r.push(...b);
		}
	}
	endAcross();
	endColumns();
	return out;
}

export interface Block {
	x0: number;
	y0: number;
	x1: number;
	y1: number;
	textHeight: number;
	/** What belongs to other blocks but falls inside this one's box, to be painted out. */
	others: Word[];
}

/** Where each block of text is, so each can be read again on its own without its neighbours. */
export function blocks(words: readonly Word[]): Block[] {
	const real = onlyOnce(words);
	if (!real.length) return [];
	const all = blocksOf(flatten(real));
	return all.map((own) => {
		const pad = own[0].h * 0.6;
		const box = {
			x0: Math.min(...own.map((w) => w.x0)) - pad * 3,
			y0: Math.min(...own.map((w) => w.y0)) - pad,
			x1: Math.max(...own.map((w) => w.x1)) + pad * 3,
			y1: Math.max(...own.map((w) => w.y1)) + pad
		};
		const others = all
			.filter((b) => b !== own)
			.flat()
			.filter((w) => w.x1 > box.x0 && w.x0 < box.x1 && w.y1 > box.y0 && w.y0 < box.y1);
		return { ...box, textHeight: own[0].h, others };
	});
}

/**
 * Tesseract sometimes reads the same spot twice, as part of two lines. The surer reading is kept,
 * and stray marks it wasn't sure of are dropped.
 */
export function onlyOnce(words: readonly Word[]): Word[] {
	const kept: Word[] = [];
	for (const w of words.toSorted((a, b) => (b.sure ?? 0) - (a.sure ?? 0))) {
		if (!/[a-z0-9]/i.test(w.text) && !/[*()[\]]/.test(w.text)) continue;
		if (w.text.length < 3 && (w.sure ?? 100) < 35 && !/\d/.test(w.text)) continue;
		const area = Math.max(1, (w.x1 - w.x0) * (w.y1 - w.y0));
		const twice = kept.some((k) => {
			// Neighbours on one line may overlap a little; only another line can hold a second reading.
			if (k.line === w.line) return false;
			const over =
				Math.max(0, Math.min(k.x1, w.x1) - Math.max(k.x0, w.x0)) *
				Math.max(0, Math.min(k.y1, w.y1) - Math.max(k.y0, w.y0));
			return over > OVER * Math.min(area, (k.x1 - k.x0) * (k.y1 - k.y0));
		});
		if (!twice) kept.push(w);
	}
	return kept;
}

/** Puts right the slips a reader makes on one kind of page. */
export type Mend = (line: string) => string;

const linesOf = (words: readonly Placed[], mend: Mend) =>
	rowsOf(words)
		.map((r) => mend(r.map((w) => w.text).join(' ')))
		// One or two characters alone on a line are specks, not print.
		.filter((l) => l.length > 2);

/** A whole page's words as lines, in reading order. */
export function pageLines(words: readonly Word[], mend: Mend): string[] {
	const real = onlyOnce(words);
	return real.length ? blocksOf(flatten(real)).flatMap((b) => linesOf(b, mend)) : [];
}

/**
 * One block's words as lines. A faint "sc" or "=" with words either side of it is print; the same
 * thing at the end of a line, or on its own, is a speck.
 */
export function blockLines(words: readonly Word[], mend: Mend): string[] {
	const sure = new Set(onlyOnce(words));
	if (!sure.size) return [];
	const lines = Map.groupBy(words, (w) => w.line);
	const kept = [...lines.values()].flatMap((line) => {
		const first = line.findIndex((w) => sure.has(w));
		const last = line.findLastIndex((w) => sure.has(w));
		return line.filter(
			(w, i) =>
				sure.has(w) || (i > first && i < last && /^(?:[a-z]{1,2}|[=–—-]{1,2})$/i.test(w.text))
		);
	});
	return linesOf(flatten(kept), mend);
}
