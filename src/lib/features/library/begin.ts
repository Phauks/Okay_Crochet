import { goto } from '$app/navigation';
import type { SavedPattern } from '#lib/core/library/saved.ts';
import { toChoose } from '../sizes/choosing.ts';
import { library } from './library.svelte.ts';
import { progress, readPattern } from './read-pattern.ts';

/** Goes straight to making it, or to its page when a size has to be chosen first. It starts at the part you were on or the first with anything to make. */
export function begin(saved: SavedPattern): Promise<void> {
	const { pattern, worked } = readPattern(saved);
	if (toChoose(pattern)) return goto(`/pattern/${saved.id}`);
	const part = worked[saved.part]?.rows.length
		? saved.part
		: Math.max(
				0,
				worked.findIndex((w) => w.rows.length)
			);
	library.change(saved.id, { part, opened: Date.now() });
	return goto(`/pattern/${saved.id}/make`);
}

/** The same words for the same press, wherever it is. */
export const beginning = (saved: SavedPattern | undefined): string =>
	saved && progress(saved, readPattern(saved)).made ? 'Carry on' : 'Create';
