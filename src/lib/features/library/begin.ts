import { goto } from '$app/navigation';
import type { SavedPattern } from '#lib/core/library/saved.ts';
import { toChoose } from '../sizes/choosing.ts';
import { library } from './library.svelte.ts';
import { afresh, isFinished, progress, readPattern } from './read-pattern.ts';

/** Goes straight to making it, from the start again when it's finished, or to its page when a size has to be chosen first. It starts at the part you were on or the first with anything to make. */
export function begin(saved: SavedPattern): Promise<void> {
	const read = readPattern(saved);
	const { pattern, worked } = read;
	if (toChoose(pattern)) return goto(`/pattern/${saved.id}`);
	if (isFinished(saved, read)) {
		library.change(saved.id, afresh(read));
		return goto(`/pattern/${saved.id}/make`);
	}
	const part = worked[saved.part]?.rows.length
		? saved.part
		: Math.max(
				0,
				worked.findIndex((w) => w.rows.length)
			);
	library.change(saved.id, {
		part,
		// Even before the first round is done, this is what's being made.
		places: saved.places.length ? saved.places : [0],
		opened: Date.now()
	});
	return goto(`/pattern/${saved.id}/make`);
}

/** The same words for the same press, wherever it is. */
export function beginning(saved: SavedPattern | undefined): string {
	const read = saved && readPattern(saved);
	if (!read || !progress(saved, read).made) return 'Create';
	return isFinished(saved, read) ? 'Make another' : 'Carry on';
}
