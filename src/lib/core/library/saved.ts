/**
 * A pattern as it is kept on the device: the words, with any corrections, and the place reached.
 * The plain English and the 3D piece are worked out from the words each time, so they always
 * match them. `craft` says which reader the words need; crochet is the only one so far.
 */
import { tidyColors, type Colors } from './colors.ts';
import { tidySwatch, type Swatch } from './swatch.ts';

export const FORMAT = 1;
export type Craft = 'crochet';

/** What someone picked where a pattern gives a choice. Nothing here means it hasn't been picked. */
export interface Choices {
	/** The size being made, by the pattern's name for it. */
	size?: string;
	/** The name of the option picked, by which choice it is. */
	options?: Record<string, string>;
}

export interface SavedPattern extends Choices {
	format: typeof FORMAT;
	id: string;
	craft: Craft;
	name: string;
	text: string;
	/** The words as they first arrived, before any corrections. */
	original: string;
	terms: 'US' | 'UK';
	/** The terms were picked by hand, so they're never worked out again. */
	termsChosen?: boolean;
	/** The web page it came from. */
	link?: string;
	/** How sure the reader was of a photo, 0 to 100. */
	sure: number;
	/** The part being made. */
	part: number;
	/** Stitches made so far in each part. */
	places: number[];
	/** Finishing steps done, once the parts are being put together. */
	sewn?: number;
	/** When the last of it was done. */
	finished?: number;
	created: number;
	opened: number;
	favorite?: boolean;
	/** The categories it's kept under, in the person's own words or the app's. */
	groups?: string[];
	/** Which of the app's own list it was saved from. */
	from?: string;
	/** Yarn colors chosen instead of the pattern's. */
	colors?: Colors;
	/** The swatch measured for it, with the yarn and hook it's being made in. */
	swatch?: Swatch;
}

/** A category as typed, tidied, or an empty string. */
export const groupName = (typed: unknown): string =>
	typeof typed === 'string' ? typed.replace(/\s+/g, ' ').trim().slice(0, 30) : '';

export function newSaved(
	from: Pick<SavedPattern, 'text' | 'terms'> & Partial<SavedPattern>,
	id: string,
	now: number
): SavedPattern {
	return {
		craft: 'crochet',
		name: nameOf(from.text),
		original: from.text,
		sure: 100,
		part: 0,
		places: [],
		created: now,
		opened: now,
		...from,
		format: FORMAT,
		id
	};
}

/** The title a page most likely starts with. */
export function nameOf(text: string): string {
	const first =
		text
			.split(/\r?\n/)
			.find((l) => l.trim())
			?.trim() ?? '';
	const title = first.length <= 40 && !/^\W*(rnds?|rounds?|rows?|r|ch|chain)\b\s*\d/i.test(first);
	return (title && first.replace(/[:.]$/, '')) || 'My pattern';
}

const count = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n) && n >= 0;

function readChoices({ size, options }: Record<string, unknown>): Choices {
	const picked =
		typeof options === 'object' && options !== null
			? Object.entries(options).filter((o): o is [string, string] => typeof o[1] === 'string')
			: [];
	return {
		...(typeof size === 'string' && size && { size }),
		...(picked.length && { options: Object.fromEntries(picked) })
	};
}

/** The pattern in stored or shared data, or undefined when this build can't read it. */
export function readSaved(json: unknown): SavedPattern | undefined {
	if (typeof json !== 'object' || json === null) return undefined;
	const p = json as Record<string, unknown>;
	const { id, name, text, terms } = p;
	if (p.format !== FORMAT || p.craft !== 'crochet') return undefined;
	if (typeof id !== 'string' || !id || typeof name !== 'string' || typeof text !== 'string')
		return undefined;
	if (terms !== 'US' && terms !== 'UK') return undefined;
	const colors = tidyColors(p.colors);
	const swatch = tidySwatch(p.swatch);
	return {
		format: FORMAT,
		id,
		craft: 'crochet',
		name,
		text,
		original: typeof p.original === 'string' ? p.original : text,
		terms,
		...(p.termsChosen === true && { termsChosen: true }),
		...(typeof p.link === 'string' && /^https?:\/\//i.test(p.link) && { link: p.link }),
		sure: count(p.sure) ? p.sure : 100,
		part: count(p.part) ? Math.floor(p.part) : 0,
		places: Array.isArray(p.places) ? p.places.map((n) => (count(n) ? Math.floor(n) : 0)) : [],
		...(count(p.sewn) && p.sewn > 0 && { sewn: Math.floor(p.sewn) }),
		...(count(p.finished) && p.finished > 0 && { finished: p.finished }),
		created: count(p.created) ? p.created : 0,
		opened: count(p.opened) ? p.opened : 0,
		...(p.favorite === true && { favorite: true }),
		...(Array.isArray(p.groups) && {
			groups: [...new Set(p.groups.map(groupName).filter(Boolean))]
		}),
		...(typeof p.from === 'string' && p.from && { from: p.from }),
		...readChoices(p),
		...(colors && { colors }),
		...(swatch && { swatch })
	};
}
