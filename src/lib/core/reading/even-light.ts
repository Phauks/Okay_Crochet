import { slopeAt, type Block, type Tilt } from './page-lines.ts';

/**
 * Evens out the light on a photographed page: every pixel is divided by the paper's brightness
 * around it, so a shadowed corner reads as white as the rest. Works on plain RGBA pixels.
 */
export function evenLight(
	px: Uint8ClampedArray | Uint8Array,
	width: number,
	height: number
): Uint8ClampedArray {
	const size = Math.max(8, Math.round(Math.max(width, height) / 60));
	const cols = Math.ceil(width / size);
	const rows = Math.ceil(height / size);
	const grey = new Uint8Array(width * height);
	for (let i = 0; i < grey.length; i++)
		grey[i] = (px[i * 4] * 77 + px[i * 4 + 1] * 150 + px[i * 4 + 2] * 29) >> 8;

	// The paper in each tile is its bright end; letters are the dark few.
	const paper = new Float32Array(cols * rows);
	const seen = new Uint32Array(256);
	for (let r = 0; r < rows; r++)
		for (let c = 0; c < cols; c++) {
			seen.fill(0);
			let n = 0;
			for (let y = r * size; y < Math.min(height, (r + 1) * size); y++)
				for (let x = c * size; x < Math.min(width, (c + 1) * size); x++, n++)
					seen[grey[y * width + x]]++;
			let left = n * 0.2;
			let v = 255;
			while (v > 0 && (left -= seen[v]) > 0) v--;
			paper[r * cols + c] = v;
		}
	const at = (r: number, c: number) =>
		paper[Math.min(rows - 1, Math.max(0, r)) * cols + Math.min(cols - 1, Math.max(0, c))];

	const out = new Uint8ClampedArray(px.length);
	for (let y = 0; y < height; y++) {
		const fy = y / size - 0.5;
		const r = Math.floor(fy);
		const ty = fy - r;
		for (let x = 0; x < width; x++) {
			const fx = x / size - 0.5;
			const c = Math.floor(fx);
			const tx = fx - c;
			const white =
				(at(r, c) * (1 - tx) + at(r, c + 1) * tx) * (1 - ty) +
				(at(r + 1, c) * (1 - tx) + at(r + 1, c + 1) * tx) * ty;
			// Paper becomes white; ink keeps its softness, because hard edges cost the reader thin strokes.
			const v = (grey[y * width + x] / Math.max(white, 1)) * 262;
			const i = (y * width + x) * 4;
			out[i] = out[i + 1] = out[i + 2] = v;
			out[i + 3] = 255;
		}
	}
	return out;
}

export interface Picture {
	data: Uint8ClampedArray;
	width: number;
	height: number;
}

/** The page again with its lines made level, enlarged so small print reads better. Grey pixels in and out. */
export function level(from: Picture, tilt: Tilt, scale: number): Picture {
	const { data, width: w, height: h } = from;
	const width = Math.round(w * scale);
	const height = Math.round(h * scale);
	const out = new Uint8ClampedArray(width * height * 4).fill(255);
	for (let y = 0; y < height; y++) {
		const flat = (y + 0.5) / scale - 0.5;
		const slope = slopeAt(tilt, flat);
		for (let x = 0; x < width; x++) {
			const fx = Math.min(w - 1.001, Math.max(0, (x + 0.5) / scale - 0.5));
			const fy = flat + slope * (fx - tilt.middle);
			if (fy < 0 || fy >= h - 1) continue;
			const x0 = Math.floor(fx);
			const y0 = Math.floor(fy);
			const tx = fx - x0;
			const ty = fy - y0;
			const p = (y0 * w + x0) * 4;
			const q = p + w * 4;
			const v =
				(data[p] * (1 - tx) + data[p + 4] * tx) * (1 - ty) +
				(data[q] * (1 - tx) + data[q + 4] * tx) * ty;
			const i = (y * width + x) * 4;
			out[i] = out[i + 1] = out[i + 2] = v;
		}
	}
	return { data: out, width, height };
}

/** The same slopes on a copy of the page `scale` times the size. */
export const scaled = (tilt: Tilt, scale: number): Tilt => ({
	knots: tilt.knots.map((k) => ({ ...k, y: k.y * scale })),
	middle: tilt.middle * scale
});

/** The steepest slope looked for, and the step between tries. */
const STEEPEST = 0.1;
const STEP = 0.004;

/**
 * How the lines in one column slope, seen from the ink alone, so it works where the letters can't
 * be read yet. In each strip of the page, the right slope is the one that packs the ink into
 * sharp, separate lines.
 */
export function tiltSeen(from: Picture, textHeight: number): Tilt {
	const { data, width: w, height: h } = from;
	const middle = w / 2;
	const strip = Math.round(textHeight * 5);
	const reach = Math.ceil(STEEPEST * middle) + 1;
	const found: { y: number; slope: number }[] = [];
	for (let top = 0; top < h; top += Math.round(textHeight * 2)) {
		let best = 0;
		let most = 0;
		let level = 0;
		for (let k = -Math.round(STEEPEST / STEP); k <= STEEPEST / STEP; k++) {
			const slope = k * STEP;
			const ink = new Float32Array(strip + reach * 2);
			for (let x = 0; x < w; x += 3) {
				const shift = Math.round(slope * (x - middle));
				for (let y = Math.max(0, -top - shift); y < strip; y++) {
					const at = top + y + shift;
					if (at >= h) break;
					ink[y] += 255 - data[(at * w + x) * 4];
				}
			}
			let sharp = 0;
			for (let y = 1; y < strip; y++) sharp += (ink[y] - ink[y - 1]) ** 2;
			if (k === 0) level = sharp;
			if (sharp > most) {
				most = sharp;
				best = slope;
			}
		}
		// A strip with no clear answer says nothing, rather than something wrong.
		if (most > level * 1.05 || best === 0) found.push({ y: top + strip / 2, slope: best });
	}
	const knots = found.map((f, i) => {
		const near = found.slice(Math.max(0, i - 1), i + 2).map((n) => n.slope);
		return { y: f.y, slope: near.toSorted((a, b) => a - b)[Math.floor(near.length / 2)] };
	});
	return { knots, middle };
}

/**
 * Paints out solid dark shapes, such as a round "STEP 1" badge, which a reader would otherwise mix
 * into the lines beside them. Letters, even in a bold heading, never fill a square twice the height of the text.
 */
export function withoutBadges({ data, width, height }: Picture, textHeight: number): Picture {
	const box = Math.max(4, Math.round(textHeight * 2));
	const W = width + 1;
	const sum = new Uint32Array(W * (height + 1));
	for (let y = 0; y < height; y++)
		for (let x = 0, row = 0; x < width; x++) {
			row += data[(y * width + x) * 4] < 150 ? 1 : 0;
			sum[(y + 1) * W + x + 1] = sum[y * W + x + 1] + row;
		}
	const out = new Uint8ClampedArray(data);
	const step = Math.max(1, box >> 2);
	const grow = Math.round(box * 0.5);
	for (let y = 0; y + box <= height; y += step)
		for (let x = 0; x + box <= width; x += step) {
			const dark =
				sum[(y + box) * W + x + box] -
				sum[y * W + x + box] -
				sum[(y + box) * W + x] +
				sum[y * W + x];
			if (dark < box * box * 0.7) continue;
			for (let v = Math.max(0, y - grow); v < Math.min(height, y + box + grow); v++)
				out.fill(
					255,
					(v * width + Math.max(0, x - grow)) * 4,
					(v * width + Math.min(width, x + box + grow)) * 4
				);
		}
	return { data: out, width, height };
}

/** One block cut out of the page, with anything belonging to its neighbours painted out. */
export function cut(from: Picture, block: Block): Picture {
	const x0 = Math.max(0, Math.floor(block.x0));
	const y0 = Math.max(0, Math.floor(block.y0));
	const width = Math.min(from.width, Math.ceil(block.x1)) - x0;
	const height = Math.min(from.height, Math.ceil(block.y1)) - y0;
	const edge = 20;
	const W = width + edge * 2;
	const out = new Uint8ClampedArray(W * (height + edge * 2) * 4).fill(255);
	for (let y = 0; y < height; y++)
		out.set(
			from.data.subarray(
				((y + y0) * from.width + x0) * 4,
				((y + y0) * from.width + x0 + width) * 4
			),
			((y + edge) * W + edge) * 4
		);
	for (const o of block.others)
		for (let y = Math.max(0, o.y0 - y0 - 3); y < Math.min(height, o.y1 - y0 + 3); y++)
			out.fill(
				255,
				((y + edge) * W + edge + Math.max(0, o.x0 - x0 - 3)) * 4,
				((y + edge) * W + edge + Math.min(width, o.x1 - x0 + 3)) * 4
			);
	const piece = withoutBadges({ data: out, width: W, height: height + edge * 2 }, block.textHeight);
	const tilt = tiltSeen(piece, block.textHeight);
	return tilt.knots.every((k) => Math.abs(k.slope) < STEP) ? piece : level(piece, tilt, 1);
}
