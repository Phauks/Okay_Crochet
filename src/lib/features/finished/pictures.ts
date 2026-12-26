/** Pictures of finished pieces, drawn one at a time so the screen stays quick. */
import { FINISHED } from '#lib/core/crochet/catalogue/own.ts';
import type { Finished } from '#lib/core/crochet/catalogue/finished.ts';
import type { SavedPattern } from '#lib/core/library/saved.ts';
import type { Words } from './draw.ts';
import { library } from '../library/library.svelte.ts';

/** Goes up when the drawing changes, so older pictures are drawn again. */
const DRAWING = 2;
let last: Promise<unknown> = Promise.resolve();

/** How the app's own pattern goes together. Where its parts sit is worked out for its first size only. */
export const planFor = (plan: string | undefined, picked: boolean): Finished | undefined => {
	const all = plan ? FINISHED[plan] : undefined;
	return all && picked ? { from: all.from } : all;
};

/** The finished piece of a saved pattern, from the store or drawn now. */
export function pictureOf(
	{ id, text, terms, size, options, colors }: Pick<SavedPattern, 'id'> & Words,
	/** Which of the app's own patterns it is, unchanged but for its colors, to put together the same way. */
	plan: string | undefined,
	wanted: () => boolean
): Promise<Blob | undefined> {
	const next = last.then(async () => {
		if (!wanted()) return undefined;
		const of = `${DRAWING}|${terms}|${text}${colors ? `|${plan ?? ''}|${JSON.stringify(colors)}` : ''}`;
		const picked = size || options ? `|${JSON.stringify([size, options])}` : '';
		const kept = await library.drawn(id, of + picked);
		if (kept) return kept;
		// Lets the screen draw between pieces.
		await new Promise((r) => setTimeout(r, 30));
		if (!wanted()) return undefined;
		const { drawFinished } = await import('./draw.ts');
		const blob = await drawFinished(
			{ text, terms, size, options, colors },
			planFor(plan, picked !== '')
		);
		if (blob) await library.keepDrawn(id, of + picked, blob);
		return blob;
	});
	last = next.catch(() => {});
	return next;
}
