/** What the patterns screen shows and searches: saved patterns, and the app's own list. */
import { CATALOGUE, entryOf } from '#lib/core/crochet/catalogue/catalogue.ts';
import { difficultyOf } from '#lib/core/crochet/effort.ts';
import { LESSONS } from '#lib/core/crochet/lessons.ts';
import { lessonsFor } from '#lib/core/crochet/stitches-in.ts';
import type { Entry } from '#lib/core/library/entry.ts';
import type { SavedPattern } from '#lib/core/library/saved.ts';
import type { Findable } from '#lib/core/library/search.ts';
import { isFinished, progress, readPattern, sewnOf } from './read-pattern.ts';

export interface Card extends Findable {
	key: string;
	saved?: SavedPattern;
	entry?: Entry;
	href: string;
	/** A line under the name. */
	note: string;
	/** How much is made, from 0 to 1, once it's started. */
	share: number;
}

export const lessonsOf = (text: string, terms: SavedPattern['terms']) =>
	lessonsFor(text, terms).flatMap((id) => LESSONS.find((l) => l.id === id) ?? []);

/** Its stitches and its difficulty, for searching by. */
const madeWords = (words: Pick<SavedPattern, 'text' | 'terms'>) => {
	const { pattern, worked } = readPattern(words);
	const { level } = difficultyOf(pattern, worked);
	return [
		...lessonsOf(words.text, words.terms).map((l) => `${l.name} ${l.short?.us ?? ''}`),
		level,
		level === 'Basic' ? 'beginner' : ''
	].join(' ');
};

const aboutEntry = (e: Entry) => [e.what, e.words, ...(e.needs ?? []), madeWords(e)].join(' ');

let offered: Card[] | undefined;
/** The app's own list, worked out the first time it's asked for. */
export const offeredCards = (): Card[] =>
	(offered ??= CATALOGUE.map((entry) => ({
		key: entry.id,
		entry,
		name: entry.name,
		groups: entry.groups,
		about: aboutEntry(entry),
		href: `/library/${entry.id}`,
		note: entry.what,
		share: 0
	})));

/** The library once listed links to other sites. Any that were saved are still kept. */
export const onlyLink = (saved: SavedPattern): saved is SavedPattern & { link: string } =>
	!saved.text && !!saved.link;
export const siteOf = (link: string) => new URL(link).hostname.replace(/^www\./, '');

export function savedCard(saved: SavedPattern): Card {
	const entry = entryOf(saved.from);
	const base = { key: saved.id, saved, entry, name: saved.name, groups: saved.groups ?? [] };
	if (onlyLink(saved))
		return {
			...base,
			about: siteOf(saved.link),
			href: `/pattern/${saved.id}`,
			note: `On ${siteOf(saved.link)}`,
			share: 0
		};
	const read = readPattern(saved);
	const { made, of } = progress(saved, read);
	const over = isFinished(saved, read);
	return {
		...base,
		about: [entry ? aboutEntry(entry) : madeWords(saved), saved.text].join(' '),
		href: made > 0 && !over ? `/pattern/${saved.id}/make` : `/pattern/${saved.id}`,
		note: over ? 'Finished' : where(made, of, sewnOf(saved, read)),
		// The bar is only full once it's sewn together too.
		share: over ? 1 : of ? Math.min(0.97, made / of) : 0
	};
}

const where = (made: number, of: number, sewn: number) =>
	of === 0
		? 'Needs a look'
		: made === 0
			? 'Not started'
			: made >= of
				? sewn
					? 'Being put together'
					: 'Ready to put together'
				: `${Math.min(99, Math.max(1, Math.round((made / of) * 100)))}% made`;
