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
/** Rows that must show the gap before it counts as one. */
const MIN_ROWS = 3;

const median = (n: number[]) => n.toSorted((a, b) => a - b)[Math.floor(n.length / 2)] ?? 0;

/** How a page's lines slope: a + b·y, since tilt changes down a photographed page. */
export interface Tilt {
	a: number;
	b: number;
	/** The x where a line's height is measured. */
	middle: number;
}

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
		samples.push({ y: my, slope: xs.reduce((s, x, i) => s + (x - mx) * (ys[i] - my), 0) / spread, weight: Math.sqrt(spread) });
	}
	let a = 0;
	let b = 0;
	if (samples.length) {
		const typical = median(samples.map((s) => s.slope));
		const kept = samples.filter((s) => Math.abs(s.slope - typical) < 0.06);
		const W = kept.reduce((s, k) => s + k.weight, 0) || 1;
		const my = kept.reduce((s, k) => s + k.y * k.weight, 0) / W;
		const ms = kept.reduce((s, k) => s + k.slope * k.weight, 0) / W;
		const vy = kept.reduce((s, k) => s + k.weight * (k.y - my) ** 2, 0);
		b = kept.length > 3 && vy ? kept.reduce((s, k) => s + k.weight * (k.y - my) * (k.slope - ms), 0) / vy : 0;
		a = ms - b * my;
	}
	const middle = !words.length ? 0 : (Math.min(...words.map((w) => w.x0)) + Math.max(...words.map((w) => w.x1))) / 2;
	return { a, b, middle };
}

function flatten(words: readonly Word[]): Placed[] {
	const h = median(words.map((w) => w.y1 - w.y0));
	const { a, b, middle } = tiltOf(words);
	return words.map((w) => {
		const y = (w.y0 + w.y1) / 2;
		return { ...w, h, y: y - (a + b * y) * ((w.x0 + w.x1) / 2 - middle) };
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
			for (const row of rows) {
				const g = at(row[0].y);
				const l = row.filter((w) => (w.x0 + w.x1) / 2 < g).at(-1);
				const r = row.find((w) => (w.x0 + w.x1) / 2 >= g);
				if (l) lefts++;
				if (r) rights++;
				const gapL = l ? g - l.x1 : Infinity;
				const gapR = r ? r.x0 - g : Infinity;
				if (gapL < 0 || gapR < 0 || (l && r && gapL + gapR < h * GUTTER)) crossed++;
				else {
					if (l && r) split++;
					room += Math.min(gapL, gapR, h * 1.5) / h;
				}
			}
			if (split < MIN_ROWS || Math.min(lefts, rights) < MIN_ROWS) continue;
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
		const over = row.some((w) => w.x0 < g && w.x1 > g) || (a.length && b.length && b[0].x0 - a.at(-1)!.x1 < row[0].h * GUTTER);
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
			x0: Math.min(...own.map((w) => w.x0)) - pad,
			y0: Math.min(...own.map((w) => w.y0)) - pad,
			x1: Math.max(...own.map((w) => w.x1)) + pad,
			y1: Math.max(...own.map((w) => w.y1)) + pad
		};
		const others = all.filter((b) => b !== own).flat().filter((w) => w.x1 > box.x0 && w.x0 < box.x1 && w.y1 > box.y0 && w.y0 < box.y1);
		return { ...box, others };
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
			const over = Math.max(0, Math.min(k.x1, w.x1) - Math.max(k.x0, w.x0)) * Math.max(0, Math.min(k.y1, w.y1) - Math.max(k.y0, w.y0));
			return over > OVER * Math.min(area, (k.x1 - k.x0) * (k.y1 - k.y0));
		});
		if (!twice) kept.push(w);
	}
	return kept;
}

/** Slips a text reader makes that can only mean one thing in a crochet pattern. */
export function mend(line: string): string {
	return line
		.replace(/[“”]|''/g, '"')
		.replace(/[‘’]/g, "'")
		.replace(/\bR(?:[a-z]d|nc)(s?)(?= ?\d)/g, 'Rnd$1')
		.replace(/\b(?:tum|tun|umn|wrn|tur|hum|turm)\b/gi, 'turn')
		.replace(/(^|[\s([*\d])(?:s¢|[sS85930o][c¢]|SC|sC)(?=[\s,);\]]|$)/g, '$1sc')
		.replace(/, (?:wn|um|urn|mn|tm)\b/g, ', turn')
		.replace(/\{(?=\s*(?:sc|\d+ sc)\b)/g, '[')
		.replace(/(\(\d+ )(?:do|de|d¢)\)/g, '$1dc)')
		.replace(/\bScin\b/g, 'Sc in')
		.replace(/^[^\w([*]+(?=(?:rnd|row|round)s?\b)/i, '')
		.replace(/\b(rnds?|rows?|rounds?)\s*([\dlIO]+)(\s*-\s*[\dlIO]+)?\s*[:;.]/i, (_, w: string, a: string, b = '') => `${w} ${digits(a)}${digits(b)}:`)
		.replace(/^[([{]?\s*(\d+)(\s*(?:sts?|sc|hdc|dc|tr))?\s*[)\]}]\.?$/i, '($1$2)')
		.replace(/\{(\s*\d+[^(){}]*)[)}]/g, '($1)')
		.replace(/\[([^[\]()]*)\)/g, '[$1]')
		.replace(/\(([^[\]()]*)\]/g, '($1)')
		.replace(/\(\s+/g, '(')
		.replace(/\s+/g, ' ')
		.trim();
}
const digits = (s: string) => s.replace(/[lI]/g, '1').replace(/O/g, '0');

const linesOf = (words: readonly Placed[]) => rowsOf(words).map((r) => mend(r.map((w) => w.text).join(' '))).filter(Boolean);

/** A whole page's words as lines, in reading order. */
export function pageLines(words: readonly Word[]): string[] {
	const real = onlyOnce(words);
	return real.length ? blocksOf(flatten(real)).flatMap(linesOf) : [];
}

/** One block's words as lines. */
export function blockLines(words: readonly Word[]): string[] {
	const real = onlyOnce(words);
	return real.length ? linesOf(flatten(real)) : [];
}
