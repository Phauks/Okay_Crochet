/** A pattern the app can offer before anyone has saved it. Any craft can fill a list of these. */
import type { SavedPattern } from './saved.ts';

export const GROUPS = ['Toys', 'To wear', 'Home', 'Food and plants', 'Holidays', 'Baby'] as const;
export type Group = (typeof GROUPS)[number];
export type Level = 'Beginner' | 'Easy' | 'Medium';

export interface Entry {
	id: string;
	name: string;
	/** What it is, in one sentence. */
	what: string;
	groups: Group[];
	level?: Level;
	/** Other words people might look for it by. */
	words?: string;
	size?: string;
	/** Yarn, hook and anything else to have ready. */
	needs?: string[];
	/** Where the pattern comes from, and what lets the app show it. */
	source: string;
	/** The pattern itself, when its license lets the app hold it. */
	text?: string;
	terms: SavedPattern['terms'];
	/** Its own page on another site. */
	link?: { href: string; by: string; unread?: boolean };
}
