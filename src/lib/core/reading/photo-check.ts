/**
 * Looks at a page through the camera and says what would stop it being read: too dark, too far
 * away, glare, blur or a moving hand. Works on plain RGBA pixels, fast enough to run as you aim.
 */
import type { Picture } from './even-light.ts';

export interface Look {
	/** How bright the paper is, 0 to 255, or 0 when no print is seen. */
	light: number;
	/** How much of the picture the page fills, 0 to 1. */
	filled: number;
	/** How much of the page is washed out by a reflection, 0 to 1. */
	glare: number;
	/** How crisp the edges of the letters are, 0 to 1. */
	sharp: number;
}

const TILES = 40;
/** The least a tile's ink must differ from its paper to count as printed on. */
const INK = 0.25;

function greyOf({ data, width, height }: Picture): Uint8Array {
	const grey = new Uint8Array(width * height);
	for (let i = 0; i < grey.length; i++)
		grey[i] = (data[i * 4] * 77 + data[i * 4 + 1] * 150 + data[i * 4 + 2] * 29) >> 8;
	return grey;
}

const middle = (list: number[], at = 0.5) =>
	list.length ? list.toSorted((a, b) => a - b)[Math.floor((list.length - 1) * at)] : 0;

export function look(p: Picture): Look {
	const { width, height } = p;
	const grey = greyOf(p);
	const size = Math.max(8, Math.round(Math.max(width, height) / TILES));
	const cols = Math.floor(width / size);
	const rows = Math.floor(height / size);
	const tiles: { high: number; low: number; step: number; spread: number }[] = [];
	const seen = new Uint32Array(256);
	for (let r = 0; r < rows; r++)
		for (let c = 0; c < cols; c++) {
			seen.fill(0);
			const steps: number[] = [];
			for (let y = r * size; y < (r + 1) * size; y++) {
				let step = 0;
				for (let x = c * size; x < (c + 1) * size; x++) {
					const v = grey[y * width + x];
					seen[v]++;
					if (x > c * size) step = Math.max(step, Math.abs(v - grey[y * width + x - 1]));
				}
				steps.push(step);
			}
			const at = (share: number) => {
				let left = size * size * share;
				let v = 0;
				while (v < 255 && (left -= seen[v]) > 0) v++;
				return v;
			};
			const high = at(0.9);
			const low = at(0.03);
			tiles.push({ high, low, step: middle(steps, 0.8), spread: high - at(0.4) });
		}
	// Mostly blank, with a little ink. A bare table has no ink, and cloth is rarely so blank.
	const blank = (t: (typeof tiles)[number]) => t.spread < t.high * 0.22;
	const inked = (t: (typeof tiles)[number]) => t.high - t.low > t.high * INK;
	const light = middle(
		tiles.filter((t) => blank(t) && inked(t)).map((t) => t.high),
		0.6
	);
	const paper = tiles.map((t) => light > 0 && t.high > light * 0.72 && blank(t));
	const printed = tiles.filter((t, i) => paper[i] && inked(t));
	const pages = tiles.filter((_, i) => paper[i]);
	const plain = middle(
		pages.map((t) => t.high),
		0.15
	);
	// A reflection is pure white with no print left in it, on paper that isn't pure white elsewhere.
	const washed =
		plain > 243 ? 0 : pages.filter((t) => t.low >= 250).length / Math.max(1, pages.length);
	return {
		light,
		filled: pages.length / Math.max(1, tiles.length),
		glare: washed,
		sharp: middle(
			printed.map((t) => t.step / (t.high - t.low)),
			0.5
		)
	};
}

/** Below these, pages in tests came out with mistakes: a whole photo, and a frame while aiming. */
const CRISP = { photo: 0.35, aiming: 0.35 };
/** The longest side a photo needs for a full page of small print. */
const ENOUGH_PIXELS = 1800;

export interface Advice {
	good: boolean;
	text: string;
}

/** The one thing most worth fixing, or that it's good to go. `longest` is the photo's longest side. */
export function advise(l: Look, on: 'photo' | 'aiming', longest = Infinity): Advice {
	const fix = (text: string) => ({ good: false, text });
	if (l.light === 0) return fix('Point the camera at the page.');
	if (l.light < 80) return fix("It's too dark. Turn on a light or move near a window.");
	if (l.filled < 0.3) return fix('Move closer, so the page fills the picture.');
	if (l.glare > 0.03) return fix('A shiny patch is hiding words. Tilt the page or move the light.');
	if (l.sharp < CRISP[on])
		return fix(
			on === 'photo'
				? 'This came out blurry. Hold still and take it again.'
				: "It's blurry. Hold still, or move back a little."
		);
	if (on === 'photo' && longest < ENOUGH_PIXELS)
		return fix("This camera's pictures are small. Take one column at a time, close up.");
	return {
		good: true,
		text: on === 'photo' ? 'That looks clear enough to read.' : 'That looks good. Take it.'
	};
}
